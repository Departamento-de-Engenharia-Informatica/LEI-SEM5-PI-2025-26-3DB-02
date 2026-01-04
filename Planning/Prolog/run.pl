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

value_atom(In, Out) :-
    ( var(In) ->
        Out = In
    ; string(In) ->
        atom_string(Out, In)
    ; atom(In) ->
        Out = In
    ; number(In) ->
        atom_number(Out, In)
    ; is_dict(In),
      get_dict(entityID, In, S),
      string(S) ->
        atom_string(Out, S)
    ; is_dict(In),
      get_dict(entityID, In, A),
      atom(A) ->
        Out = A
    ; Out = In
    ).

print_docks_and_collect_resource_states(Base, Auth, AllStaff, DockIds, ResourceStates) :-
    findall(
        resource_state(ResId, StaffIdsSorted, 0),
        (
            member(DockId, DockIds),
            get_resources_for_dock(Base, Auth, DockId, Resources),
            format("Dock ~w has resources:~n", [DockId]),
            member(R, Resources),
            get_dict(id, R, ResId),
            get_dict(name, R, ResName),
            format("  Resource ~w (~w)~n", [ResId, ResName]),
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

% ------------------------------------------------------------
% CRITICAL FIX
% build DocksMapping using get_resources_for_dock per dockId
% also keep dockId as it comes from visits
% ------------------------------------------------------------
build_dock_to_resources_index_for_docks(Base, Auth, DockIds, DocksMapping) :-
    findall(
        json([dockId=DockId0, resources=ResJsonList]),
        (
            member(DockId0, DockIds),
            get_resources_for_dock(Base, Auth, DockId0, Resources),
            findall(
                json([id=ResIdAtom]),
                (
                    member(R, Resources),
                    get_dict(id, R, ResId0),
                    value_atom(ResId0, ResIdAtom)
                ),
                ResJsonList
            )
        ),
        DocksMapping
    ).

assignments_to_json([], _, _, _, []).
assignments_to_json([A | As], NameDockPairs, StaffNameIdx, RawStorageAreas, [J | Rest]) :-
    get_dict(name,       A, NameStr),
    get_dict(eta,        A, Eta),
    get_dict(tdep,       A, TDep),
    get_dict(resourceId, A, ResId),
    get_dict(staffId,    A, StaffIdIn),
    get_dict(start,      A, Start),
    get_dict(finish,     A, Finish),
    get_dict(delay,      A, Delay),

    ( memberchk(NameStr-DockId, NameDockPairs) -> true ; DockId = "UNKNOWN_DOCK" ),

    (   DockId \= "UNKNOWN_DOCK",
        storageareacontroller:find_storage_area_id_by_dock_id(
            RawStorageAreas, DockId, StorageIdFound
        )
    ->  StorageId = StorageIdFound
    ;   StorageId = "UNKNOWN_STORAGE"
    ),

    value_atom(StaffIdIn, StaffIdAtom),

    ( get_dict(StaffIdAtom, StaffNameIdx, StaffName) ->
        StaffNames = [StaffName]
    ;   StaffNames = []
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
        arrivalHour: Eta
    },

    assignments_to_json(As, NameDockPairs, StaffNameIdx, RawStorageAreas, Rest).

schedule_ga_on(DateAtom) :-
    schedule_ga_on(DateAtom, 0, 0, 0, 0, multi).

schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime) :-
    schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime, multi).

schedule_ga_on(DateAtom, PopSize, Gens, MutRate, MaxTime, Mode) :-
    config:base_url(Base),
    config:default_auth(Auth),

    vesselvisitcontroller:get_all_vessel_visits(Base, Auth, RawVisits),
    include({DateAtom}/[V]>>visit_on_or_after_date(DateAtom, V), RawVisits, Filtered),

    ( Filtered == [] ->
        Result0 = _{
            date: DateAtom,
            totalDelayMinutes: 0,
            scheduledVessels: 0,
            assignments: [],
            warnings: ["No vessel visits scheduled on or after the given date."]
        },
        json_write(current_output, Result0, [width(100)]), nl,
        !
    ; true
    ),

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
    build_staffid_to_name_index(AllStaff, StaffNameIdx),

    build_dock_to_resources_index_for_docks(Base, Auth, UniqueDockIds, DocksMapping),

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
        warnings: WarningsGA
    },

    json_write(current_output, Result, [width(100)]),
    nl.
