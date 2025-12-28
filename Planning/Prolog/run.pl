:- set_prolog_flag(encoding, utf8).
:- encoding(utf8).

:- use_module(library(http/http_ssl_plugin)).
:- use_module(library(http/json)).

:- use_module(config).
:- use_module(algorithms).
:- use_module(algorithms_heuristics).
:- use_module(algorithms_ga).

:- use_module('Controllers/vesselcontroller.pl').
:- use_module('Controllers/vesselvisitcontroller.pl').
:- use_module('Controllers/storageareacontroller.pl').
:- use_module('Controllers/dockcontroller.pl').
:- use_module('Controllers/operationalstaffcontroller.pl').
:- use_module('Controllers/resourcecontroller.pl').

/* ------------------------------------------------------------------
   Logging helpers
   ------------------------------------------------------------------ */

% Send debug output to STDERR so it never pollutes JSON on STDOUT
logf(Fmt, Args) :- format(user_error, Fmt, Args).

/* ------------------------------------------------------------------
   Read helpers from controllers
   ------------------------------------------------------------------ */

get_resources_for_dock(Base, Auth, DockId, Resources) :-
    (   current_predicate(dockcontroller:get_resources_for_dock/4)
    ->  dockcontroller:get_resources_for_dock(Base, Auth, DockId, Resources)
    ;   current_predicate(resourcecontroller:get_resources_by_dock/4)
    ->  resourcecontroller:get_resources_by_dock(Base, Auth, DockId, Resources)
    ;   current_predicate(resourcecontroller:get_resources_for_dock/4)
    ->  resourcecontroller:get_resources_for_dock(Base, Auth, DockId, Resources)
    ;   Resources = []
    ).

get_qualifications_for_resource(Base, Auth, ResId, Quals) :-
    (   current_predicate(resourcecontroller:get_qualifications_for_resource/4)
    ->  resourcecontroller:get_qualifications_for_resource(Base, Auth, ResId, Quals)
    ;   current_predicate(resourcecontroller:get_resource_qualifications/4)
    ->  resourcecontroller:get_resource_qualifications(Base, Auth, ResId, Quals)
    ;   Quals = []
    ).

/* ------------------------------------------------------------------
   Simple inspection commands
   ------------------------------------------------------------------ */

show_vessels :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselcontroller:get_all_vessels(Base, Auth, Raw),
    vesselcontroller:project_vessels_min(Raw, Min),
    print_pretty_json(Min).

show_vessel_visits :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits_raw(Base, Auth, VisitsJson),
    json_write(current_output, VisitsJson, [width(100)]), nl.

show_vessel_visits_norm :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(RawVisits, NameIdx, Norm),
    print_pretty_json(Norm).

show_storage_areas :-
    config:base_url(Base),
    config:default_auth(Auth),
    storageareacontroller:get_all_storage_areas(Base, Auth, Areas),
    json_write(current_output, Areas, [width(100)]), nl.

show_docks :-
    config:base_url(Base),
    config:default_auth(Auth),
    dockcontroller:get_all_docks(Base, Auth, Docks),
    json_write(current_output, Docks, [width(100)]), nl.

show_resources :-
    config:base_url(Base),
    config:default_auth(Auth),
    resourcecontroller:get_all_resources(Base, Auth, Resources),
    json_write(current_output, Resources, [width(100)]), nl.

show_staffs :-
    config:base_url(Base),
    config:default_auth(Auth),
    operationalstaffcontroller:get_all_staffs(Base, Auth, Staff),
    json_write(current_output, Staff, [width(100)]), nl.

/* ------------------------------------------------------------------
   JSON Printing Helpers
   ------------------------------------------------------------------ */

is_vis_dict(D) :-
    is_dict(D),
    get_dict(name,    D, _),
    get_dict(eta,     D, _),
    get_dict(tdep,    D, _),
    get_dict(tload,   D, _),
    get_dict(tunload, D, _).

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

print_pretty_json(Data) :-
    (   is_list(Data),
        Data \= [],
        forall(member(E, Data), is_vis_dict(E))
    ->  maplist(vis_dict_to_json, Data, Pretty),
        json_write(current_output, Pretty, [width(100)])
    ;   json_write(current_output, Data, [width(100)])
    ),
    nl.

/* ------------------------------------------------------------------
   Helpers
   ------------------------------------------------------------------ */

date_atom_midnight_utc(DateAtom, Stamp) :-
    atomic_list_concat([YS, MS, DS], '-', DateAtom),
    atom_number(YS, Y),
    atom_number(MS, M),
    atom_number(DS, D),
    date_time_stamp(date(Y, M, D, 0, 0, 0, 0, -, -), Stamp).

visit_on_or_after_date(DateAtom, Visit) :-
    date_atom_midnight_utc(DateAtom, StampMidnight),
    get_dict(eta, Visit, EtaIso),
    vesselvisitcontroller:iso_8601_epoch_safe(EtaIso, EtaSec),
    EtaSec >= StampMidnight.

seq_item_pretty(D, json([
    name=Name,
    startUnload=StartUnload,
    endLoad=EndLoad,
    arrivalHour=Eta,
    desiredDeparture=Desired
])) :-
    get_dict(name,             D, Name),
    get_dict(startUnload,      D, StartUnload),
    get_dict(endLoad,          D, EndLoad),
    get_dict(eta,              D, Eta),
    get_dict(desiredDeparture, D, Desired).

/* ------------------------------------------------------------------
   Main Scheduling Entry Point
   ------------------------------------------------------------------ */

schedule_algorithm(DateAtom) :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),

    include({DateAtom}/[Visit]>>visit_on_or_after_date(DateAtom, Visit),
            RawVisits, FilteredVisits),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(FilteredVisits, NameIdx, Norm),

    ( Norm == [] ->
        PrettyResult = json([count=0, sequence=[], totalDelay=0])
    ;
        algorithms:compute_best_schedule(Norm, Sequence, TotalDelay),
        length(Norm, Count),
        maplist(seq_item_pretty, Sequence, PrettySeq),
        PrettyResult = json([count=Count, sequence=PrettySeq, totalDelay=TotalDelay])
    ),
    json_write(current_output, PrettyResult, [width(100)]), nl.

/* ------------------------------------------------------------------
   Heuristics entry points
   ------------------------------------------------------------------ */

schedule_eat_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_eat, Norm).

schedule_etd_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_edt, Norm).


schedule_spt_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_spt, Norm).

schedule_mst_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_mst, Norm).

schedule_combo_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule_combo_default(Norm).

schedule_atc_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_atc, Norm).

/* ------------------------------------------------------------------
   Build resource_state list while printing docks/resources/staff
   ------------------------------------------------------------------ */

print_docks_and_collect_resource_states(Base, Auth, AllStaff, DockIds, ResourceStates) :-
    findall(
        resource_state(ResId, StaffIdsSorted, 0),
        (
            member(DockId, DockIds),

            get_resources_for_dock(Base, Auth, DockId, Resources),
            logf("Dock ~w has resources:~n", [DockId]),

            member(R, Resources),
            get_dict(id, R, ResId),
            (get_dict(name, R, ResName) -> true ; ResName = "unknown"),
            logf("  Resource ~w (~w)~n", [ResId, ResName]),

            get_qualifications_for_resource(Base, Auth, ResId, Quals),

            ( Quals == [] ->
                logf("    Qualifications: none~n", [])
            ;   logf("    Qualifications:~n", []),
                forall(
                    member(Q, Quals),
                    (
                        get_dict(id, Q, Qid),
                        get_dict(description, Q, Qdesc),
                        logf("      - ~w (~w)~n", [Qdesc, Qid])
                    )
                )
            ),

            findall(
                StaffId,
                (
                    member(S, AllStaff),
                    operationalstaffcontroller:staff_is_active_and_available(S),
                    operationalstaffcontroller:staff_has_any_qualification(S, Quals),
                    get_dict(id, S, IdDict),
                    get_dict(entityID, IdDict, StaffId)
                ),
                StaffIds0
            ),
            sort(StaffIds0, StaffIdsSorted),

            ( StaffIdsSorted == [] ->
                logf("    Qualified Staff: none~n", [])
            ;   logf("    Qualified Staff:~n", []),
                forall(
                    member(SId, StaffIdsSorted),
                    (
                        member(S, AllStaff),
                        get_dict(id, S, IdDict2),
                        get_dict(entityID, IdDict2, SId),
                        get_dict(firstName, S, FN),
                        get_dict(lastName,  S, LN),
                        logf("      - ~w ~w (~w)~n", [FN, LN, SId])
                    )
                )
            ),

            logf("~n", [])
        ),
        ResourceStates
    ),
    logf("~n", []).

/* ------------------------------------------------------------------
   Index helpers for final JSON
   ------------------------------------------------------------------ */

build_name_to_dock_pairs(FilteredVisits, NormVisits, NameDockPairs) :-
    maplist(visit_name_dock_pair, NormVisits, FilteredVisits, NameDockPairs).

visit_name_dock_pair(NormVisit, RawVisit, Name-DockId) :-
    get_dict(name, NormVisit, Name),
    get_dict(assignedDockId, RawVisit, DockId).

build_staffid_to_name_index(AllStaff, StaffNameDict) :-
    findall(
        StaffIdAtom-FullName,
        (
            member(S, AllStaff),
            get_dict(id, S, IdDict),
            get_dict(entityID, IdDict, StaffIdStr),
            atom_string(StaffIdAtom, StaffIdStr),
            get_dict(firstName, S, FN),
            get_dict(lastName,  S, LN),
            format(string(FullName), "~w ~w", [FN, LN])
        ),
        Pairs
    ),
    dict_pairs(StaffNameDict, _, Pairs).

% Robust dock to resources index, avoids relying on docks JSON shape
build_dock_to_resources_index(DockIds, Results) :-
    config:base_url(Base),
    config:default_auth(Auth),
    findall(
        json([dockId=DockId, dockName=DockName, resources=CleanResources]),
        (
            member(DockId, DockIds),
            dock_name_safe(Base, Auth, DockId, DockName),
            get_resources_for_dock(Base, Auth, DockId, Resources),
            maplist(project_resource_min_dict, Resources, CleanResources)
        ),
        Results
    ).

dock_name_safe(Base, Auth, DockId, DockName) :-
    (   dockcontroller:get_dock_by_id(Base, Auth, DockId, Dock)
    ->  ( get_dict(name, Dock, DockName) -> true ; DockName = "unknown" )
    ;   DockName = "unknown"
    ).

project_resource_min_dict(R, json([id=RId, name=RName])) :-
    (get_dict(id, R, RId) -> true ; RId = "unknown"),
    (get_dict(name, R, RName) -> true ; RName = "unknown").

/* ------------------------------------------------------------------
   Transform assignments from algorithm into JSON-style dicts
   ------------------------------------------------------------------ */

assignments_to_json([], _, _, _, []).
assignments_to_json([A | As], NameDockPairs, StaffNameIdx, RawStorageAreas, [J | Rest]) :-
    get_dict(name,       A, NameStr),
    get_dict(eta,        A, Eta),
    get_dict(tdep,       A, TDep),
    get_dict(resourceId, A, ResId),
    get_dict(staffId,    A, StaffIdStr),
    get_dict(start,      A, Start),
    get_dict(finish,     A, Finish),
    get_dict(delay,      A, Delay),

    ( memberchk(NameStr-DockId, NameDockPairs)
    -> true
    ;  DockId = "UNKNOWN_DOCK"
    ),

    (   DockId \= "UNKNOWN_DOCK",
        storageareacontroller:find_storage_area_id_by_dock_id(
            RawStorageAreas, DockId, StorageIdFound
        )
    ->  StorageId = StorageIdFound
    ;   StorageId = "UNKNOWN_STORAGE"
    ),

    atom_string(StaffIdAtom, StaffIdStr),
    ( get_dict(StaffIdAtom, StaffNameIdx, StaffName)
    -> StaffNames = [StaffName]
    ;  StaffNames = []
    ),

    J = _{
        vesselId: NameStr,
        dockId: DockId,
        craneId: ResId,
        storageId: StorageId,
        staffIds: StaffNames,
        startHour: Start,
        endHour: Finish,
        desiredDepartureHour: TDep,
        delayMinutes: Delay,
        etaHour: Eta
    },

    assignments_to_json(As, NameDockPairs, StaffNameIdx, RawStorageAreas, Rest).

/* ------------------------------------------------------------------------
   Main scheduling predicate with 2 or more resources + staff + JSON output
   ------------------------------------------------------------------------ */

schedule_on(DateAtom) :-
    config:base_url(Base),
    config:default_auth(Auth),

    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V),
            RawVisits, Filtered),

    logf("Visits on/after ~w:~n", [DateAtom]),
    forall(
        member(V, Filtered),
        (
            get_dict(id, V, Id),
            get_dict(assignedDockId, V, DockId),
            get_dict(eta, V, Eta),
            logf("  - ~w at dock ~w (ETA: ~w)~n", [Id, DockId, Eta])
        )
    ),
    logf("~n", []),

    operationalstaffcontroller:get_all_staffs(Base, Auth, RawStaffRaw),
    operationalstaffcontroller:json_term_to_dict(RawStaffRaw, AllStaff),

    findall(DockId,
            ( member(V, Filtered),
              get_dict(assignedDockId, V, DockId)
            ),
            DockIdsAll),
    sort(DockIdsAll, UniqueDockIds),

    print_docks_and_collect_resource_states(
        Base, Auth, AllStaff, UniqueDockIds, ResourceStates
    ),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    build_name_to_dock_pairs(Filtered, Norm, NameDockPairs),
    logf("~n--- Vessel to Dock Mapping (NameDockPairs) ---~n", []),
    forall(member(Name-DockId, NameDockPairs),
          logf("  Vessel: ~w  ->  Assigned Dock: ~w~n", [Name, DockId])
    ),

    build_staffid_to_name_index(AllStaff, StaffNameIdx),

    build_dock_to_resources_index(UniqueDockIds, DocksMapping),
    logf("~n--- Dock to Resources Mapping (DocksMapping) ---~n", []),
    forall(member(json(Fields), DocksMapping),
           (
            member(dockId=DId, Fields),
            member(resources=RList, Fields),
            logf("  Dock: ~w~n", [DId]),
            forall(member(json(RFields), RList),
                   (
                    member(id=RID, RFields),
                    logf("    - Resource: ~w~n", [RID])
                   )
            )
           )
    ),

    (   current_predicate(algorithms_resources:compute_schedule_with_resources/6)
    ->  algorithms_resources:compute_schedule_with_resources(
            Norm, ResourceStates, DocksMapping, NameDockPairs, Schedule, TotalDelay
        )
    ;   algorithms:compute_schedule_with_resources(
            Norm, ResourceStates, DocksMapping, NameDockPairs, Schedule, TotalDelay
        )
    ),

    storageareacontroller:get_all_storage_areas(Base, Auth, RawStorageAreas),
    assignments_to_json(
        Schedule,
        NameDockPairs,
        StaffNameIdx,
        RawStorageAreas,
        AssignmentsJson
    ),

    length(Schedule, Count),

    Result = _{
        date: DateAtom,
        totalDelayMinutes: TotalDelay,
        scheduledVessels: Count,
        assignments: AssignmentsJson,
        warnings: []
    },

    json_write(current_output, Result, [width(100)]),
    nl.

/* ------------------------------------------------------------------
   Genetic Algorithm entry point
   ------------------------------------------------------------------ */

schedule_ga_on(DateAtom) :-
    config:base_url(Base),
    config:default_auth(Auth),

    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V),
            RawVisits, Filtered),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule(algorithms_ga:compute_schedule_ga, Norm).

/* ------------------------------------------------------------------
   Dock rebalance proposal
   ------------------------------------------------------------------ */

rebalance_docks_on(DateInput) :-
    config:base_url(Base),
    config:default_auth(Auth),

    atom_string(DateInput, DateStr),

    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    vesselvisitcontroller:get_all_vessel_visits_raw(Base, Auth, AllInfo),

    findall(IdStr, (
        member(json(Fields), AllInfo),
        memberchk(status = 'Approved', Fields),
        memberchk(id = IdRaw, Fields),
        atom_string(IdRaw, IdStr)
    ), ApprovedIds),

    findall(V, (
        member(V, RawVisits),
        get_dict(id, V, VIdRaw),
        atom_string(VIdRaw, VIdStr),
        member(VIdStr, ApprovedIds),
        visit_on_or_after_date(DateStr, V)
    ), Filtered),

    dockcontroller:get_all_docks(Base, Auth, AllDocks),
    algorithms:rebalance_logic(Filtered, AllDocks, Result),

    logf("~n====================================================~n", []),
    logf("      DOCK REBALANCING PROPOSAL (~w)~n", [DateStr]),
    logf("====================================================~n", []),
    json_write(current_output, Result, [width(100)]),
    nl.
