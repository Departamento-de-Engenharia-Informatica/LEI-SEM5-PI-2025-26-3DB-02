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
    ;   json_write(current_output, Data, [width(100)])
    ),
    nl.

/* ------------------------------------------------------------------
   Helpers
   ------------------------------------------------------------------ */
   
% --- Helper: converts DateAtom 'YYYY-MM-DD' to UTC midnight timestamp ---
date_atom_midnight_utc(DateAtom, Stamp) :-
    atomic_list_concat([YS, MS, DS], '-', DateAtom),
    atom_number(YS, Y),
    atom_number(MS, M),
    atom_number(DS, D),
    
    % build UTC timestamp for midnight (00:00:00) of that date
    date_time_stamp(date(Y, M, D, 0, 0, 0, 0, -, -), Stamp).

% --- Helper: checks if the visit ETA is on or after the given date (UTC-based) ---
visit_on_or_after_date(DateAtom, Visit) :-
    date_atom_midnight_utc(DateAtom, StampMidnight),
    get_dict(eta, Visit, EtaIso),
    
    % convert ISO-8601 ETA string to epoch seconds
    vesselvisitcontroller:iso_8601_epoch_safe(EtaIso, EtaSec),
    
    % true if ETA timestamp is on or after midnight UTC of the given date
    EtaSec >= StampMidnight.
    
% --- Helper: Pretty formatting for sequence items in the result. Reads desiredDeparture directly from the algorithm’s dict. ---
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
   
/*
 * schedule_algorithm(+DateAtom)
 */
schedule_algorithm(DateAtom) :-
    config:base_url(Base),
    config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),

    % Filter visits occurring on or after the specified date
    include({DateAtom}/[Visit]>>visit_on_or_after_date(DateAtom, Visit), RawVisits, FilteredVisits),

    % Load vessel metadata and normalize all visits for algorithmic processing
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(FilteredVisits, NameIdx, Norm),

    % Handle empty vs. non-empty normalized sets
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

/*
 * schedule_eat_on(+DateAtom)
 */
schedule_eat_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_eat, Norm).

/*
 * schedule_etd_on(+DateAtom)
 */
schedule_etd_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_edt, Norm).

/*
 * schedule_spt_on(+DateAtom)
 */
schedule_spt_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_spt, Norm).

/*
 * schedule_mst_on(+DateAtom)
 */
schedule_mst_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),
    
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_mst, Norm).

/*
 * schedule_combo_on(+DateAtom)
 */
schedule_combo_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule_combo_default(Norm).

/* 
 * schedule_atc_on(+DateAtom)
 */
schedule_atc_on(DateAtom) :-
    % fetch + filter by date
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),

    % normalize with vessel names
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    % ATC
    algorithms_heuristics:print_schedule(algorithms_heuristics:compute_schedule_atc, Norm).


/* ------------------------------------------------------------------
   Build resource_state list while printing docks/resources/staff
   ------------------------------------------------------------------ */

print_docks_and_collect_resource_states(Base, Auth, AllStaff, DockIds, ResourceStates) :-
    findall(
        resource_state(ResId, StaffIdsSorted, 0),
        (
            member(DockId, DockIds),

            % fetch resources for dock
            get_resources_for_dock(Base, Auth, DockId, Resources),
            format("Dock ~w has resources:~n", [DockId]),

            member(R, Resources),
            get_dict(id, R, ResId),
            get_dict(name, R, ResName),
            format("  Resource ~w (~w)~n", [ResId, ResName]),

            % resource qualifications
            get_qualifications_for_resource(Base, Auth, ResId, Quals),

            ( Quals == [] ->
                format("    Qualifications: none~n")
            ;   format("    Qualifications:~n"),
                forall(
                    member(Q, Quals),
                    (
                        get_dict(id, Q, Qid),
                        get_dict(description, Q, Qdesc),
                        format("      - ~w (~w)~n", [Qdesc, Qid])
                    )
                )
            ),

            % staff with AT LEAST one of those qualifications and active+available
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
                format("    Qualified Staff: none~n")
            ;   format("    Qualified Staff:~n"),
                forall(
                    member(SId, StaffIdsSorted),
                    (
                        % find staff again to print first/last name
                        member(S, AllStaff),
                        get_dict(id, S, IdDict2),
                        get_dict(entityID, IdDict2, SId),
                        get_dict(firstName, S, FN),
                        get_dict(lastName,  S, LN),
                        format("      - ~w ~w (~w)~n", [FN, LN, SId])
                    )
                )
            ),

            nl
        ),
        ResourceStates
    ),

    nl.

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

build_dock_to_resources_index(Results) :-
    config:base_url(Base),
    config:default_auth(Auth),
    
    % 1. Fetch docks from the controller
    (   dockcontroller:get_all_docks(Base, Auth, Docks)
    ->  true
    ;   Results = []
    ),
    
    % 2. Map each dock to a simplified structure
    maplist(project_dock_resources, Docks, Results).

project_dock_resources(json(Fields), json([dockId=DockId, dockName=DockName, resources=CleanResources])) :-
    % Extract Dock ID
    (member(id=Id, Fields) -> DockId = Id ; DockId = "unknown"),
    
    % Extract Friendly Name (entityID)
    (   member(name=json(NameFields), Fields), 
        member(entityID=FriendlyName, NameFields) 
    ->  DockName = FriendlyName 
    ;   DockName = "unknown"
    ),
    
    % Extract and simplify the Resources list
    (   member(resources=FullResources, Fields)
    ->  maplist(project_resource_min, FullResources, CleanResources)
    ;   CleanResources = []
    ).

project_resource_min(json(ResFields), json([id=RId, name=RName])) :-
    (member(id=RId, ResFields)   -> true ; RId = "unknown"),
    (member(name=RName, ResFields) -> true ; RName = "unknown").
   
 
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

    % dockId from NameStr using NameDockPairs
    ( memberchk(NameStr-DockId, NameDockPairs)
    -> true
    ;  DockId = "UNKNOWN_DOCK"
    ),

    % Discover the correct Storage Area based on the dock
    (   DockId \= "UNKNOWN_DOCK",
        storageareacontroller:find_storage_area_id_by_dock_id(
            RawStorageAreas, DockId, StorageIdFound
        )
    ->  StorageId = StorageIdFound
    ;   StorageId = "UNKNOWN_STORAGE"
    ),

    % Staff name from StaffNameIdx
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

    % 1) Fetch visits and filter by date
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V),
            RawVisits,
            Filtered),
    format("Visits on/after ~w:~n", [DateAtom]),
    forall(
        member(V, Filtered),
        (
            get_dict(id, V, Id),
            get_dict(assignedDockId, V, DockId),
            get_dict(eta, V, Eta),
            format("  - ~w at dock ~w (ETA: ~w)~n", [Id, DockId, Eta])
        )
    ),
    nl,

    % 2) Fetch all staff and normalize to dicts
    operationalstaffcontroller:get_all_staffs(Base, Auth, RawStaffRaw),
    operationalstaffcontroller:json_term_to_dict(RawStaffRaw, AllStaff),

    % 3) Extract unique DockIds from the filtered visits
    findall(DockId,
            ( member(V, Filtered),
              get_dict(assignedDockId, V, DockId)
            ),
            DockIdsAll),
    sort(DockIdsAll, UniqueDockIds),

    % 4) Print dock/resource/staff info AND collect resource states
    print_docks_and_collect_resource_states(
        Base, Auth, AllStaff, UniqueDockIds, ResourceStates
    ),

    % 5) Normalize visits for algorithm
    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    % 6) Build lookup indexes used for JSON output
    build_name_to_dock_pairs(Filtered, Norm, NameDockPairs),
    format("--- Vessel to Dock Mapping (NameDockPairs) ---~n", []),
    forall(member(Name-DockId, NameDockPairs),
          format("  Vessel: ~w  -->  Assigned Dock: ~w~n", [Name, DockId])
    ),
        
    build_staffid_to_name_index(AllStaff, StaffNameIdx),
    
    build_dock_to_resources_index(DocksMapping),
    format("~n--- Dock to Resources Mapping (DocksMapping) ---~n", []),
    forall(member(json(Fields), DocksMapping),
           (
            member(dockId=DId, Fields),
            member(resources=RList, Fields),
            format("  Dock: ~w~n", [DId]),
            forall(member(json(RFields), RList),
                   (
                    member(id=RID, RFields),
                    format("    - Resource: ~w~n", [RID])
                   )
            )
           )
    ),
    
    % 7) Run scheduling algorithm with resources + staff
    algorithms_resources:compute_schedule_with_resources(
        Norm,
        ResourceStates,
        DocksMapping,
        NameDockPairs,
        Schedule,
        TotalDelay
    ),

    % 8) Transform assignments into JSON-friendly dicts
    storageareacontroller:get_all_storage_areas(Base, Auth, RawStorageAreas),
    assignments_to_json(
        Schedule,
        NameDockPairs,
        StaffNameIdx,
        RawStorageAreas,
        AssignmentsJson
    ),

    length(Schedule, Count),

    % 9) Build final JSON object
    Result = _{
        date: DateAtom,
        totalDelayMinutes: TotalDelay,
        scheduledVessels: Count,
        assignments: AssignmentsJson,
        warnings: []
    },

    nl,
    format("Final JSON schedule:~n", []),
    json_write(current_output, Result, [width(100)]),
    nl.

/* ------------------------------------------------------------------
   Genetic Algorithm entry points
   ------------------------------------------------------------------ */

% Backwards compatible, defaults and multi-crane by default
schedule_ga_on(DateAtom) :-
    schedule_ga_on(DateAtom, 0, 0, 0, 0, multi).

% Matches your current C# call pattern: schedule_ga_on(Date,0,0,0,0)
% Default mode is multi
schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime) :-
    schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime, multi).

% Full control, including mode: single or multi
schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime, Mode) :-
    config:base_url(Base),
    config:default_auth(Auth),

    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),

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
    build_dock_to_resources_index(DocksMapping),

    % Build Params dict, zeros mean default
    UserParams0 = _{},
    ( PopSize =:= 0 -> UserParams1 = UserParams0 ; put_dict(population_size, UserParams0, PopSize, UserParams1) ),
    ( Gens    =:= 0 -> UserParams2 = UserParams1 ; put_dict(generations,     UserParams1, Gens,    UserParams2) ),
    ( MutRate =:= 0 -> UserParams3 = UserParams2 ; put_dict(mutation_rate,   UserParams2, MutRate, UserParams3) ),
    ( MaxTime =:= 0 -> UserParams  = UserParams3 ; put_dict(max_time,        UserParams3, MaxTime, UserParams) ),

    algorithms_ga:compute_schedule_ga_with_resources(
        Norm,
        ResourceStates,
        DocksMapping,
        NameDockPairs,
        Mode,
        UserParams,
        Schedule,
        TotalDelay,
        WarningsGA
    ),

    storageareacontroller:get_all_storage_areas(Base, Auth, RawStorageAreas),
    assignments_to_json(
        Schedule,
        NameDockPairs,
        _{},              % staff names are handled in assignments_to_json via StaffNameIdx, keep your current if needed
        RawStorageAreas,
        AssignmentsJson
    ),

    length(Schedule, Count),

    Result = _{
        date: DateAtom,
        totalDelayMinutes: TotalDelay,
        scheduledVessels: Count,
        assignments: AssignmentsJson,
        warnings: WarningsGA
    },

    json_write(current_output, Result, [width(100)]),
    nl.

/**
 * rebalance_docks_on(+DateInput)
 * * Orchestrates the vessel redistribution process for a specific timeframe.
 * This predicate filters visits based on administrative status (Approved) 
 * and temporal constraints (DateInput) before triggering the optimization algorithm.
 */
rebalance_docks_on(DateInput) :-
    % Retrieve configuration for API communication
    config:base_url(Base),
    config:default_auth(Auth),

    % 1) Input Normalization
    % Convert DateInput (Atom) to String to ensure type consistency during date comparisons
    atom_string(DateInput, DateStr),

    % 2) Data Retrieval
    % Fetch standardized visit dictionaries and raw detailed metadata
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    vesselvisitcontroller:get_all_vessel_visits_raw(Base, Auth, AllInfo),

    % 3) Administrative Filtering (Status Check)
    % Extract IDs of visits that have been officially 'Approved' by the Port Authority.
    % This step ensures we don't plan for rejected or pending vessel visits.
    findall(IdStr, (
        member(json(Fields), AllInfo),
        memberchk(status = 'Approved', Fields),
        memberchk(id = IdRaw, Fields),
        atom_string(IdRaw, IdStr)
    ), ApprovedIds),

    % 4) Cross-Referenced Temporal Filtering
    % Filter the primary RawVisits list by checking if the ID exists in the Approved list
    % and if the ETA satisfies the 'on or after date' requirement.
    findall(V, (
        member(V, RawVisits),
        get_dict(id, V, VIdRaw),
        atom_string(VIdRaw, VIdStr),
        member(VIdStr, ApprovedIds),         % Cross-reference with Approved list
        visit_on_or_after_date(DateStr, V)   % Temporal validation
    ), Filtered),

    % 5) Optimization and Output
    % Retrieve current dock infrastructure and execute the Greedy Rebalancing Algorithm
    dockcontroller:get_all_docks(Base, Auth, AllDocks),
    algorithms:rebalance_logic(Filtered, AllDocks, Result),

    % Print the final proposal report to the current output
    format("~n====================================================~n", []),
    format("      DOCK REBALANCING PROPOSAL (~w)      ~n", [DateStr]),
    format("====================================================~n", []),
    json_write(current_output, Result, [width(100)]),
    nl.