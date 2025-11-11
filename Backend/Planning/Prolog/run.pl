:- set_prolog_flag(encoding, utf8).
:- encoding(utf8).

:- use_module(library(http/json)).
:- use_module(config).
:- use_module(algorithms).
:- use_module('controllers/vesselcontroller.pl').
:- use_module('controllers/vesselvisitcontroller.pl').
:- use_module('controllers/storageareacontroller.pl').
:- use_module('controllers/dockcontroller.pl').
:- use_module('controllers/operationalstaffcontroller.pl').
:- use_module('controllers/resourcecontroller.pl').

/*
 * Print all vessels with minimal data: IMO and Name.
 */
show_vessels :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselcontroller:get_all_vessels(Base, Auth, Raw),
    vesselcontroller:project_vessels_min(Raw, Min),
    print_pretty_json(Min).

/*
 * Print vessel visits from the backend with the desire information.
 */
show_vessel_visits :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits_raw(Base, Auth, VisitsJson),
    json_write(current_output, VisitsJson, [width(100)]), nl.

/*
 * Print normalized vessel visits with vessel names applied.
 */
show_vessel_visits_norm :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(RawVisits, NameIdx, Norm),
    print_pretty_json(Norm).

/*
 * Print storage areas from the backend (no transformation).
 */
show_storage_areas :-
    config:base_url(Base),
    config:default_auth(Auth),
    storageareacontroller:get_all_storage_areas(Base, Auth, Areas),
    json_write(current_output, Areas, [width(100)]), nl.

/*
 * Print docks from the backend (no transformation).
 */
show_docks :-
    config:base_url(Base),
    config:default_auth(Auth),
    dockcontroller:get_all_docks(Base, Auth, Docks),
    json_write(current_output, Docks, [width(100)]), nl.

/*
 * Print resources from the backend (no transformation).
 */
show_resources :-
    config:base_url(Base),
    config:default_auth(Auth),
    resourcecontroller:get_all_resources(Base, Auth, Resources),
    json_write(current_output, Resources, [width(100)]), nl.

/*
 * Print operational staffs from the backend (no transformation).
 */
show_staffs :-
    config:base_url(Base),
    config:default_auth(Auth),
    operationalstaffcontroller:get_all_staffs(Base, Auth, Staff),
    json_write(current_output, Staff, [width(100)]), nl.
    
/* ------------------------------------------------------------------
   JSON Printing Helpers
   ------------------------------------------------------------------ */

/*
 * True if a dict matches the normalized visit structure.
 */
is_vis_dict(D) :-
    is_dict(D),
    get_dict(name,    D, _),
    get_dict(eta,     D, _),
    get_dict(tdep,    D, _),
    get_dict(tload,   D, _),
    get_dict(tunload, D, _).

/*
 * Convert a normalized visit dict to a fixed-key JSON structure.
 */
vis_dict_to_json(D, json([
    name=Name,
    eta=Eta,
    tdep=Tdep,
    tload=Tload,
    tunload=Tunload
])) :-
    get_dict(name,    D, Name),
    get_dict(eta,     D, Eta),
    get_dict(tdep,    D, Tdep),
    get_dict(tload,   D, Tload),
    get_dict(tunload, D, Tunload).

/*
 * Pretty JSON printing that enforces key order for visit lists.
 */
print_pretty_json(Data) :-
    (   is_list(Data),
        Data \= [],
        forall(member(E, Data), is_vis_dict(E))
    ->  maplist(vis_dict_to_json, Data, Pretty),
        json_write(current_output, Pretty, [width(100)])
    ;   json_write_dict(current_output, Data, [width(100)])
    ),
    nl.

/* ------------------------------------------------------------------
   Main Scheduling Entry Point
   ------------------------------------------------------------------ */
/*
 * schedule_algorithm(+DateAtom)
 * Filters visits only on the exact given date.
 */
schedule_algorithm(DateAtom) :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),

    % Filter visits on the given date or after
    include({DateAtom}/[Visit]>>visit_on_or_after_date(DateAtom, Visit), RawVisits, FilteredVisits),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(FilteredVisits, NameIdx, Norm),

    % Ensure JSON is always valid
    ( Norm == [] ->
        PrettyResult = json([count=0, sequence=[], totalDelay=0])
    ;
        algorithms:compute_best_schedule(Norm, Sequence, TotalDelay),
        length(Norm, Count),
        maplist(seq_item_pretty, Sequence, PrettySeq),
        PrettyResult = json([count=Count, sequence=PrettySeq, totalDelay=TotalDelay])
    ),

    json_write(current_output, PrettyResult, [width(100)]), nl.


% --- Helper: convert DateAtom 'YYYY-MM-DD' into Y, M, D ---
date_atom_to_ymd(DateAtom, Y, M, D) :-
    atomic_list_concat([YStr,MStr,DStr], '-', DateAtom),
    atom_number(YStr, Y),
    atom_number(MStr, M),
    atom_number(DStr, D).

% --- Helper: checks if the visit is on or after the given date ---
visit_on_or_after_date(DateAtom, Visit) :-
    date_atom_to_ymd(DateAtom, Y, M, D),
    get_dict(eta, Visit, EtaStr),
    parse_time(EtaStr, EtaStamp),
    stamp_date_time(EtaStamp, date(EtaY,EtaM,EtaD,_,_,_,_,_,_), 'UTC'),
    % check if ETA is on the same day or later
    (EtaY > Y ;
     (EtaY =:= Y, EtaM > M) ;
     (EtaY =:= Y, EtaM =:= M, EtaD >= D)
    ).
    
/*
 * Pretty formatting for sequence items in the result.
 * Reads desiredDeparture directly from the algorithm’s dict.
 */
seq_item_pretty(D, json([
    name=Name,
    startUnload=StartUnload,
    endLoad=EndLoad,
    desiredDeparture=Desired
])) :-
    get_dict(name,             D, Name),
    get_dict(startUnload,      D, StartUnload),
    get_dict(endLoad,          D, EndLoad),
    get_dict(desiredDeparture, D, Desired).
