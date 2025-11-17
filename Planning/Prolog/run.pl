:- set_prolog_flag(encoding, utf8).
:- encoding(utf8).

:- use_module(library(http/json)).
:- use_module(config).
:- use_module(algorithms).
:- use_module(algorithms_heuristics).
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
 * ---------------------------------------------------------------------
 * Generic schedule execution for a given date.
 * - Fetches all vessel visits from API.
 * - Filters visits that occur on or after the provided DateAtom.
 * - Normalizes visits (merging vessel info).
 * - Computes and prints the best schedule using algorithms:compute_best_schedule/3.
 * - Ensures valid JSON output even when no visits exist.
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


/*
 * schedule_eat_on(+DateAtom)
 * ---------------------------------------------------------------------
 * Early Arrival Time (EAT) heuristic:
 * - Fetches and filters vessel visits on or after DateAtom.
 * - Normalizes vessel data.
 * - Uses compute_schedule_eat/3 to prioritize earliest arrivals first.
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
 * ---------------------------------------------------------------------
 * Early Departure Time (EDT) heuristic:
 * - Fetches and filters vessel visits on or after DateAtom.
 * - Normalizes vessel data.
 * - Uses compute_schedule_edt/3 to prioritize earliest departure times.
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
 * ---------------------------------------------------------------------
 * Shortest Processing Time (SPT) heuristic:
 * - Fetches and filters vessel visits on or after DateAtom.
 * - Normalizes vessel data.
 * - Uses compute_schedule_spt/3 to prioritize vessels with the shortest
 *   total processing time (unload + load).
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
 * ---------------------------------------------------------------------
 * Minimum Slack Time (MST) heuristic:
 * - Fetches and filters vessel visits on or after DateAtom.
 * - Normalizes vessel data.
 * - Uses compute_schedule_mst/3 to prioritize vessels with the smallest
 *   slack time (TDep - (ETA + unload + load)).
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
 * ---------------------------------------------------------------------
 * Combination Heuristic (COMBO):
 * - Fetches and filters vessel visits on or after DateAtom.
 * - Normalizes vessel data.
 * - Uses compute_schedule_combo_default/3 to combine previous heuristics
 *   (EAT, EDT, SPT, MST) with equal weights (1,1,1,1).
 */
schedule_combo_on(DateAtom) :-
    config:base_url(Base), config:default_auth(Auth),
    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),

    vesselcontroller:get_all_vessels(Base, Auth, RawVessels),
    vesselcontroller:project_vessels_index(RawVessels, NameIdx),
    vesselvisitcontroller:normalize_visits_for_algo(Filtered, NameIdx, Norm),

    algorithms_heuristics:print_schedule_combo_default(Norm).


/* ------------------------------------------------------------------
 * schedule_atc_on(+DateAtom)
 * ------------------------------------------------------------------
 * Purpose
 *   Compute a quay schedule for the given day using the ATC heuristic
 *   (Apparent Tardiness Cost). ATC balances urgency (how close the
 *   desired departure is) with processing time (unload+load).
 *
 * Arguments
 *   +DateAtom : Date as 'YYYY-MM-DD' (UTC). Only vessel visits whose
 *               ETA is on/after this date are considered.
 *
 * Data Flow
 *   1) Fetch raw visits from the backend.
 *   2) Filter visits by date (ETA ≥ DateAtom midnight UTC).
 *   3) Fetch vessels to resolve IMO -> human-readable name.
 *   4) Normalize visits into algorithm-friendly dicts:
 *        _{name, eta, tdep, tload, tunload}
 *      where eta/tdep are relative hours (origin = earliest ETA).
 *   5) Run the ATC heuristic via algorithms_heuristics:compute_schedule_atc/3.
 *      This produces a sequence with concrete start/end times and the
 *      total delay.
 *   6) Print results using the generic printer (same format used by
 *      the brute-force solver):
 *        - "Better Sequence: [(Name,Start,End), ...]"
 *        - "Shortest Delay: <TotalDelay>"
 *        - "Time to generate the shortest delay solution: <Seconds>"
 *        - JSON object with fields {count, sequence, totalDelay}
 * ------------------------------------------------------------------ */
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

/*
 * print_docks_and_collect_resource_states(
 *   +Base, +Auth, +AllStaff, +DockIds,
 *   -ResourceStates
 *
 * For each Dock:
 *   - prints resources;
 *   - prints qualifications of each resource;
 *   - prints qualified staff;
 *   - builds resource_state(ResourceId, StaffIds, 0).
 */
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

/*
 * build_name_to_dock_pairs(+FilteredVisits, +NormVisits, -NameDockPairs)
 *
 * FilteredVisits : raw visits from backend (have assignedDockId & vesselId)
 * NormVisits     : normalized visits from normalize_visits_for_algo/3
 *                  (have name, eta, tdep, tload, tunload)
 *
 * Result:
 *   NameDockPairs = [NameStr-DockId, ...]
 */
build_name_to_dock_pairs(FilteredVisits, NormVisits, NameDockPairs) :-
    maplist(visit_name_dock_pair, NormVisits, FilteredVisits, NameDockPairs).

visit_name_dock_pair(NormVisit, RawVisit, Name-DockId) :-
    get_dict(name, NormVisit, Name),
    get_dict(assignedDockId, RawVisit, DockId).

/*
 * build_staffid_to_name_index(+AllStaff, -StaffNameDict)
 *
 * Builds a dict StaffIdAtom -> "First Last"
 */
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
    build_staffid_to_name_index(AllStaff, StaffNameIdx),

    % 7) Run scheduling algorithm with resources + staff
    algorithms_resources:compute_schedule_with_resources(
        Norm,
        ResourceStates,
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
    json_write_dict(current_output, Result, [width(100)]),
    nl.
