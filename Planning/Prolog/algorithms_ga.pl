:- module(algorithms_ga, [
    compute_schedule_ga/3,
    compute_schedule_ga/4,
    compute_schedule_ga_with_resources/8,
    compute_schedule_ga_with_resources/9
]).

:- set_prolog_flag(encoding, utf8).
:- encoding(utf8).

:- use_module(library(lists)).
:- use_module(library(random)).
:- use_module(library(apply)).
:- use_module(library(pairs)).

:- dynamic vessel/5.

% ------------------------------------------------------------
% Key normalization helpers
% ------------------------------------------------------------

key_atom(In, AtomKey) :-
    ( var(In) ->
        AtomKey = In
    ; string(In) ->
        atom_string(AtomKey, In)
    ; atom(In) ->
        AtomKey = In
    ; number(In) ->
        atom_number(AtomKey, In)
    ; AtomKey = In
    ).

keys_atoms([], []).
keys_atoms([H | T], [AH | AT]) :-
    key_atom(H, AH),
    keys_atoms(T, AT).

pair_key_atom(Key-Val, AKey-Val) :-
    key_atom(Key, AKey).

pairs_keys_atoms([], []).
pairs_keys_atoms([P | Ps], [AP | APs]) :-
    pair_key_atom(P, AP),
    pairs_keys_atoms(Ps, APs).

% ------------------------------------------------------------
% Params
% ------------------------------------------------------------

default_params(_{
    population_size: 40,
    generations: 150,
    mutation_rate: 0.05,
    max_time: 10.0
}).

build_effective_params(Default, User, Params) :-
    default_get(population_size, Default, User, PopSize),
    default_get(generations,     Default, User, Gens),
    default_get(mutation_rate,   Default, User, MutRate),
    default_get(max_time,        Default, User, MaxTime),
    Params = _{
        population_size: PopSize,
        generations: Gens,
        mutation_rate: MutRate,
        max_time: MaxTime
    }.

default_get(Key, Default, User, Value) :-
    (   is_dict(User),
        get_dict(Key, User, VUser)
    ->  Value = VUser
    ;   get_dict(Key, Default, VDef),
        Value = VDef
    ).

% ------------------------------------------------------------
% Vessel facts load
% ------------------------------------------------------------

assert_vessel(D) :-
    get_dict(name,    D, Name),
    get_dict(eta,     D, Eta),
    get_dict(tdep,    D, TDep),
    get_dict(tunload, D, TUnload),
    get_dict(tload,   D, TLoad),
    assertz(vessel(Name, Eta, TDep, TUnload, TLoad)).

cleanup_vessels :-
    retractall(vessel(_,_,_,_,_)).

extract_names(InputNorm, Names) :-
    findall(Name,
            ( member(D, InputNorm),
              get_dict(name, D, Name)
            ),
            Names).

% ------------------------------------------------------------
% Plain GA scheduling (no resources)
% ------------------------------------------------------------

compute_schedule_ga(InputNorm, SeqJson, TotalDelay) :-
    DefaultUserParams = _{},
    compute_schedule_ga(InputNorm, DefaultUserParams, SeqJson, TotalDelay).

compute_schedule_ga([], _UserParams, [], 0) :- !.
compute_schedule_ga(InputNorm, UserParams, SeqJson, TotalDelay) :-
    default_params(Default),
    build_effective_params(Default, UserParams, Params),
    extract_names(InputNorm, Names),
    setup_call_cleanup(
        ( cleanup_vessels,
          maplist(assert_vessel, InputNorm)
        ),
        ga_run_sequence(Names, Params, SeqJson, TotalDelay),
        cleanup_vessels
    ).

ga_run_sequence(Names, Params, SeqJson, TotalDelay) :-
    get_dict(population_size, Params, PopSize),
    get_dict(generations,     Params, MaxGen),
    get_dict(max_time,        Params, MaxTime),
    init_population(PopSize, Names, Population),
    get_time(StartTime),
    InitialBestDelay is 1000000000,
    ga_generations_sequence(
        0, MaxGen,
        StartTime, MaxTime,
        Population, Params,
        [], InitialBestDelay,
        BestOrder, BestDelay
    ),
    order_to_json_sequence(BestOrder, SeqJson, TotalDelay),
    TotalDelay = BestDelay.

ga_generations_sequence(Gen, MaxGen, StartTime, MaxTime,
                        Population, _Params,
                        BestSoFarOrder, BestSoFarDelay,
                        FinalOrder, FinalDelay) :-
    evaluate_population_sequence(Population, _Scored, GenBestOrder, GenBestDelay),
    pick_best(GenBestOrder, GenBestDelay, BestSoFarOrder, BestSoFarDelay, CurrBestOrder, CurrBestDelay),
    get_time(Now),
    Elapsed is Now - StartTime,
    (   Gen >= MaxGen
    ;   Elapsed >= MaxTime
    ),
    !,
    FinalOrder = CurrBestOrder,
    FinalDelay = CurrBestDelay.
ga_generations_sequence(Gen, MaxGen, StartTime, MaxTime,
                        Population, Params,
                        BestSoFarOrder, BestSoFarDelay,
                        FinalOrder, FinalDelay) :-
    evaluate_population_sequence(Population, Scored, GenBestOrder, GenBestDelay),
    pick_best(GenBestOrder, GenBestDelay, BestSoFarOrder, BestSoFarDelay, CurrBestOrder, CurrBestDelay),
    new_population(Scored, Params, CurrBestOrder, NextPopulation),
    NextGen is Gen + 1,
    ga_generations_sequence(NextGen, MaxGen, StartTime, MaxTime,
                            NextPopulation, Params,
                            CurrBestOrder, CurrBestDelay,
                            FinalOrder, FinalDelay).

evaluate_population_sequence(Population, Scored, BestOrder, BestDelay) :-
    InitialBestDelay is 1000000000,
    eval_pop_seq(Population, [], [], InitialBestDelay, Scored, BestOrder, BestDelay).

eval_pop_seq([], ScAcc, BestAcc, BestDelayAcc, ScAcc, BestAcc, BestDelayAcc).
eval_pop_seq([Chrom | Rest], ScAcc, BestAcc, BestDelayAcc, Scored, BestOrder, BestDelay) :-
    ga_eval_chromosome_sequence(Chrom, Delay),
    Fitness is 1.0 / (1.0 + Delay),
    ScAcc1 = [Fitness-Chrom | ScAcc],
    ( Delay < BestDelayAcc ->
        NewBest = Chrom, NewBestDelay = Delay
    ;   NewBest = BestAcc, NewBestDelay = BestDelayAcc
    ),
    eval_pop_seq(Rest, ScAcc1, NewBest, NewBestDelay, Scored, BestOrder, BestDelay).

ga_eval_chromosome_sequence(Order, Delay) :-
    sequence_temporization_sequence(Order, Triplets),
    sum_delays_sequence(Triplets, Delay).

sequence_temporization_sequence(Vs, Triplets) :-
    sequence_temporization_sequence1(0, Vs, Triplets).
sequence_temporization_sequence1(EndPrev, [V | LV], [(V, StartU, EndL) | Out]) :-
    vessel(V, ETA, _TDep, TUnload, TLoad),
    ( ETA > EndPrev -> StartU is ETA ; StartU is EndPrev + 1 ),
    EndL is StartU + TUnload + TLoad - 1,
    sequence_temporization_sequence1(EndL, LV, Out).
sequence_temporization_sequence1(_, [], []).

sum_delays_sequence([], 0).
sum_delays_sequence([(V, _, EndLoad) | LV], S) :-
    vessel(V, _ETA, TDep, _U, _L),
    TPossibleDep is EndLoad + 1,
    ( TPossibleDep > TDep -> SV is TPossibleDep - TDep ; SV is 0 ),
    sum_delays_sequence(LV, SLV),
    S is SV + SLV.

seq_to_json_sequence([], []).
seq_to_json_sequence([(Name, StartUnload, EndLoad) | Rest], [Dict | JsonRest]) :-
    vessel(Name, Eta, TDep, _U, _L),
    Dict = _{
        name: Name,
        startUnload: StartUnload,
        endLoad: EndLoad,
        arrivalHour: Eta,
        desiredDeparture: TDep
    },
    seq_to_json_sequence(Rest, JsonRest).

order_to_json_sequence(Order, SeqJson, Delay) :-
    sequence_temporization_sequence(Order, Triplets),
    sum_delays_sequence(Triplets, Delay),
    seq_to_json_sequence(Triplets, SeqJson).

% ------------------------------------------------------------
% GA scheduling with resources and staff
% ------------------------------------------------------------

compute_schedule_ga_with_resources(Norm, ResourceStates, DocksMapping, NameDockPairs, Mode, Assignments, TotalDelay, Warnings) :-
    DefaultUserParams = _{},
    compute_schedule_ga_with_resources(Norm, ResourceStates, DocksMapping, NameDockPairs, Mode, DefaultUserParams, Assignments, TotalDelay, Warnings).

compute_schedule_ga_with_resources([], _ResourceStates, _DocksMapping, _NameDockPairs, _Mode, _UserParams, [], 0, []) :- !.
compute_schedule_ga_with_resources(Norm, ResourceStates, DocksMapping, NameDockPairs, Mode, UserParams, Assignments, TotalDelay, Warnings) :-
    default_params(Default),
    build_effective_params(Default, UserParams, Params),
    extract_names(Norm, Names),
    setup_call_cleanup(
        ( cleanup_vessels,
          maplist(assert_vessel, Norm)
        ),
        ga_run_resources(Names, ResourceStates, DocksMapping, NameDockPairs, Mode, Params, Assignments, TotalDelay, Warnings),
        cleanup_vessels
    ).

ga_run_resources(Names, ResourceStates, DocksMapping, NameDockPairs, Mode, Params, Assignments, TotalDelay, Warnings) :-
    get_dict(population_size, Params, PopSize),
    get_dict(generations,     Params, MaxGen),
    get_dict(max_time,        Params, MaxTime),
    init_population(PopSize, Names, Population),
    get_time(StartTime),
    InitialBestDelay is 1000000000,
    ga_generations_resources(
        0, MaxGen,
        StartTime, MaxTime,
        Population, Params,
        ResourceStates, DocksMapping, NameDockPairs, Mode,
        [], InitialBestDelay,
        BestChrom, _BestDelay
    ),
    simulate_assignments(BestChrom, ResourceStates, DocksMapping, NameDockPairs, Mode, Assignments, TotalDelay, Warnings).

ga_generations_resources(Gen, MaxGen, StartTime, MaxTime,
                         Population, _Params,
                         ResourceStates, DocksMapping, NameDockPairs, Mode,
                         BestSoFarChrom, BestSoFarDelay,
                         FinalChrom, FinalDelay) :-
    evaluate_population_resources(Population, ResourceStates, DocksMapping, NameDockPairs, Mode, _Scored, GenBestChrom, GenBestDelay),
    pick_best(GenBestChrom, GenBestDelay, BestSoFarChrom, BestSoFarDelay, CurrBestChrom, CurrBestDelay),
    get_time(Now),
    Elapsed is Now - StartTime,
    (   Gen >= MaxGen
    ;   Elapsed >= MaxTime
    ),
    !,
    FinalChrom = CurrBestChrom,
    FinalDelay = CurrBestDelay.
ga_generations_resources(Gen, MaxGen, StartTime, MaxTime,
                         Population, Params,
                         ResourceStates, DocksMapping, NameDockPairs, Mode,
                         BestSoFarChrom, BestSoFarDelay,
                         FinalChrom, FinalDelay) :-
    evaluate_population_resources(Population, ResourceStates, DocksMapping, NameDockPairs, Mode, Scored, GenBestChrom, GenBestDelay),
    pick_best(GenBestChrom, GenBestDelay, BestSoFarChrom, BestSoFarDelay, CurrBestChrom, CurrBestDelay),
    new_population(Scored, Params, CurrBestChrom, NextPopulation),
    NextGen is Gen + 1,
    ga_generations_resources(NextGen, MaxGen, StartTime, MaxTime,
                             NextPopulation, Params,
                             ResourceStates, DocksMapping, NameDockPairs, Mode,
                             CurrBestChrom, CurrBestDelay,
                             FinalChrom, FinalDelay).

evaluate_population_resources(Population, ResourceStates, DocksMapping, NameDockPairs, Mode, Scored, BestChrom, BestDelay) :-
    InitialBestDelay is 1000000000,
    eval_pop_res(Population, ResourceStates, DocksMapping, NameDockPairs, Mode,
                 [], [], InitialBestDelay, Scored, BestChrom, BestDelay).

eval_pop_res([], _RS, _DM, _NDP, _Mode, ScAcc, BestAcc, BestDelayAcc, ScAcc, BestAcc, BestDelayAcc).
eval_pop_res([Chrom | Rest], RS, DM, NDP, Mode, ScAcc, BestAcc, BestDelayAcc, Scored, BestChrom, BestDelay) :-
    simulate_total_delay(Chrom, RS, DM, NDP, Mode, Delay),
    Fitness is 1.0 / (1.0 + Delay),
    ScAcc1 = [Fitness-Chrom | ScAcc],
    ( Delay < BestDelayAcc ->
        NewBest = Chrom, NewBestDelay = Delay
    ;   NewBest = BestAcc, NewBestDelay = BestDelayAcc
    ),
    eval_pop_res(Rest, RS, DM, NDP, Mode, ScAcc1, NewBest, NewBestDelay, Scored, BestChrom, BestDelay).

pick_best(GenBestOrder, GenBestDelay, BestSoFarOrder, BestSoFarDelay, CurrBestOrder, CurrBestDelay) :-
    ( BestSoFarOrder == [] ->
        CurrBestOrder = GenBestOrder,
        CurrBestDelay = GenBestDelay
    ; number(GenBestDelay),
      number(BestSoFarDelay),
      GenBestDelay < BestSoFarDelay ->
        CurrBestOrder = GenBestOrder,
        CurrBestDelay = GenBestDelay
    ;   CurrBestOrder = BestSoFarOrder,
        CurrBestDelay = BestSoFarDelay
    ).

% ------------------------------------------------------------
% GA operators
% ------------------------------------------------------------

init_population(PopSize, Names, Population) :-
    PopSize > 0,
    N1 is PopSize - 1,
    init_random_population(N1, Names, RandomPop),
    Population = [Names | RandomPop].

init_random_population(0, _Names, []) :- !.
init_random_population(N, Names, [P | Rest]) :-
    N > 0,
    random_permutation(Names, P),
    N1 is N - 1,
    init_random_population(N1, Names, Rest).

new_population(Scored, Params, BestChrom, NewPopulation) :-
    get_dict(population_size, Params, PopSize),
    NumOffspring is max(0, PopSize - 1),
    generate_offspring(NumOffspring, Scored, Params, Offspring),
    NewPopulation = [BestChrom | Offspring].

generate_offspring(0, _Scored, _Params, []) :- !.
generate_offspring(N, Scored, Params, [ChildMut | Rest]) :-
    N > 0,
    tournament_select(Scored, P1),
    tournament_select(Scored, P2),
    crossover_ox(P1, P2, Child),
    maybe_mutate(Child, Params, ChildMut),
    N1 is N - 1,
    generate_offspring(N1, Scored, Params, Rest).

tournament_select(Scored, Chrom) :-
    random_member(F1-C1, Scored),
    random_member(F2-C2, Scored),
    ( F1 >= F2 -> Chrom = C1 ; Chrom = C2 ).

maybe_mutate(Chrom, Params, ChromOut) :-
    get_dict(mutation_rate, Params, MutRate),
    random(R),
    ( R < MutRate ->
        mutate_swap(Chrom, ChromOut)
    ;   ChromOut = Chrom
    ).

mutate_swap(Chrom, Mutated) :-
    length(Chrom, Len),
    ( Len < 2 ->
        Mutated = Chrom
    ;   random_between(1, Len, I),
        random_between(1, Len, J),
        swap_positions(Chrom, I, J, Mutated)
    ).

swap_positions(List, I, J, List) :-
    I =:= J, !.
swap_positions(List, I, J, NewList) :-
    nth1(I, List, ElemI),
    nth1(J, List, ElemJ),
    set_nth1(List, I, ElemJ, Temp),
    set_nth1(Temp, J, ElemI, NewList).

set_nth1([_ | T], 1, Val, [Val | T]) :- !.
set_nth1([H | T], Index, Val, [H | R]) :-
    Index > 1,
    I1 is Index - 1,
    set_nth1(T, I1, Val, R).

crossover_ox(P1, P2, Child) :-
    length(P1, Len),
    ( Len =< 1 ->
        Child = P1
    ;   random_between(1, Len, I),
        random_between(1, Len, J),
        Low is min(I, J),
        High is max(I, J),
        subsegment(P1, Low, High, Segment),
        length(Child, Len),
        copy_segment(P1, Low, High, 1, Child),
        fill_remaining(P2, Segment, Child)
    ).

subsegment(List, Low, High, Segment) :-
    findall(E,
            ( nth1(Index, List, E),
              Index >= Low,
              Index =< High
            ),
            Segment).

copy_segment([], _Low, _High, _Index, []).
copy_segment([H | TP1], Low, High, Index, [HC | TC]) :-
    ( Index >= Low, Index =< High ->
        HC = H
    ;   true
    ),
    I1 is Index + 1,
    copy_segment(TP1, Low, High, I1, TC).

fill_remaining([], _Segment, _Child).
fill_remaining([G | Gs], Segment, Child) :-
    ( memberchk(G, Segment) ->
        fill_remaining(Gs, Segment, Child)
    ;   place_gene(G, Child),
        fill_remaining(Gs, Segment, Child)
    ).

place_gene(G, [Slot | _]) :-
    var(Slot), !,
    Slot = G.
place_gene(G, [_ | Rest]) :-
    place_gene(G, Rest).

% ------------------------------------------------------------
% Simulation model for resource assignment
% ------------------------------------------------------------

simulate_total_delay(Chrom, RS, DM, NDP, Mode, TotalDelay) :-
    simulate_assignments(Chrom, RS, DM, NDP, Mode, _Assignments, TotalDelay, _Warnings).

simulate_assignments(Chrom, ResourceStates, DocksMapping, NameDockPairs, Mode, Assignments, TotalDelay, Warnings) :-
    docks_from_pairs(NameDockPairs, DockIds),
    init_dock_state(DockIds, DocksMapping, Mode, DockState0, WarnDock),
    init_resource_state(ResourceStates, ResState0),
    init_staff_state(ResourceStates, StaffState0),
    assign_by_chromosome(Chrom, NameDockPairs, DockState0, ResState0, StaffState0, Assignments, TotalDelay, WarnAssign),
    append(WarnDock, WarnAssign, Warnings).

docks_from_pairs(NameDockPairs, DockIdsSorted) :-
    findall(DockId, member(_-DockId, NameDockPairs), DockIds),
    sort(DockIds, DockIdsSorted).

init_dock_state(DockIds, DocksMapping, Mode, DockState, Warnings) :-
    findall(W,
        (
            member(D, DockIds),
            dock_resources_for(D, DocksMapping, Rs),
            Rs == [],
            format(string(W), "Dock ~w has no resources, schedule may be empty for this dock", [D])
        ),
        Warnings
    ),
    findall(DockKey-dock_state(Mode, ResIdsAtoms, 0, ResFreeDict),
        (
            member(DockId, DockIds),
            key_atom(DockId, DockKey),
            dock_resources_for(DockId, DocksMapping, ResIds0),
            keys_atoms(ResIds0, ResIdsAtoms),
            resources_free_dict(ResIdsAtoms, ResFreeDict)
        ),
        Pairs0
    ),
    pairs_keys_atoms(Pairs0, Pairs),
    dict_pairs(DockState, docks, Pairs).

dock_resources_for(DockId, DocksMapping, ResIds) :-
    ( member(json(Fields), DocksMapping),
      member(dockId=DockId, Fields),
      member(resources=RList, Fields)
    ->
      findall(ResId,
          ( member(json(RFields), RList),
            member(id=ResId, RFields)
          ),
          ResIds)
    ; ResIds = []
    ).

resources_free_dict(ResIdsAtoms, Dict) :-
    findall(ResAtom-0, member(ResAtom, ResIdsAtoms), Pairs),
    dict_pairs(Dict, resfree, Pairs).

init_resource_state(ResourceStates, ResToStaffDict) :-
    findall(ResAtom-StaffAtoms,
        (
            member(resource_state(ResId, StaffIds, _), ResourceStates),
            key_atom(ResId, ResAtom),
            keys_atoms(StaffIds, StaffAtoms)
        ),
        Pairs0
    ),
    pairs_keys_atoms(Pairs0, Pairs),
    dict_pairs(ResToStaffDict, restaff, Pairs).

init_staff_state(ResourceStates, StaffState) :-
    findall(StaffAtom-0,
        (
            member(resource_state(_ResId, StaffIds, _), ResourceStates),
            member(StaffId, StaffIds),
            key_atom(StaffId, StaffAtom)
        ),
        Pairs0
    ),
    sort(Pairs0, Pairs),
    dict_pairs(StaffState, stafffree, Pairs).

assign_by_chromosome([], _Pairs, _DockState, _ResToStaff, _StaffState, [], 0, []).
assign_by_chromosome([Name | Rest], NameDockPairs, DockState0, ResToStaff, StaffState0, [A | As], TotalDelay, Warnings) :-
    ( memberchk(Name-DockId, NameDockPairs) -> true ; DockId = "UNKNOWN_DOCK" ),
    ( DockId == "UNKNOWN_DOCK" ->
        A = _{ name: Name, eta: 0, tdep: 0, resourceId: "UNKNOWN", staffId: "UNKNOWN", start: 0, finish: 0, delay: 0 },
        assign_by_chromosome(Rest, NameDockPairs, DockState0, ResToStaff, StaffState0, As, TotalDelay, Warnings)
    ;
        schedule_one(Name, DockId, DockState0, ResToStaff, StaffState0, DockState1, StaffState1, A, Delay, Warn1),
        assign_by_chromosome(Rest, NameDockPairs, DockState1, ResToStaff, StaffState1, As, TotalDelayRest, WarnRest),
        TotalDelay is Delay + TotalDelayRest,
        ( Warn1 == "" -> Warnings = WarnRest ; Warnings = [Warn1 | WarnRest] )
    ).

% ------------------------------------------------------------
% schedule_one reserves resource after staff shift
% ------------------------------------------------------------

schedule_one(Name, DockId, DockState0, ResToStaff, StaffState0, DockState1, StaffState1, Assignment, Delay, Warning) :-
    vessel(Name, Eta, TDep, TUnload, TLoad),
    Dur is TUnload + TLoad,
    key_atom(DockId, DockKey),
    get_dict(DockKey, DockState0, dock_state(Mode, ResIds, DockNextFree, ResFreeDict0)),
    ( ResIds == [] ->
        Start is Eta,
        Finish is Start + Dur - 1,
        Delay0 is max(0, (Finish + 1) - TDep),
        Assignment = _{
            name: Name, eta: Eta, tdep: TDep,
            resourceId: "NO_RESOURCE",
            staffId: "NO_STAFF",
            start: Start, finish: Finish,
            delay: Delay0
        },
        Delay = Delay0,
        format(string(Warning), "Dock ~w has no resources, vessel ~w scheduled without crane", [DockId, Name]),
        DockState1 = DockState0,
        StaffState1 = StaffState0
    ;
        pick_resource_and_time(Mode, ResIds, DockNextFree, ResFreeDict0, Eta, Dur, ResIdAtom0, Start0, Finish0, _ResFreeTmp, DockNextFreeTmp),

        pick_staff_for_resource(ResIdAtom0, ResToStaff, StaffState0, Start0, Finish0, Start1, Finish1, StaffIdAtom, StaffState1, StaffWarning),

        reserve_resource_at(Mode, ResIds, ResFreeDict0, Eta, Dur, Start1, ResIdAtom, ResFreeDict1),

        ( Mode == single ->
            DockNextFree1 is Finish1 + 1
        ;   DockNextFree1 = DockNextFreeTmp
        ),

        Delay0 is max(0, (Finish1 + 1) - TDep),
        Assignment = _{
            name: Name, eta: Eta, tdep: TDep,
            resourceId: ResIdAtom,
            staffId: StaffIdAtom,
            start: Start1, finish: Finish1,
            delay: Delay0
        },
        Delay = Delay0,
        put_dict(DockKey, DockState0, dock_state(Mode, ResIds, DockNextFree1, ResFreeDict1), DockState1),
        Warning = StaffWarning
    ).

reserve_resource_at(single, ResIds, ResFreeDict0, _Eta, Dur, FinalStart, ResId, ResFreeDict1) :-
    ResIds = [ResId | _],
    Finish is FinalStart + Dur - 1,
    NewFree is Finish + 1,
    put_dict(ResId, ResFreeDict0, NewFree, ResFreeDict1).

reserve_resource_at(multi, ResIds, ResFreeDict0, _Eta, Dur, FinalStart, ResId, ResFreeDict1) :-
    findall(Free-Id,
        ( member(Id, ResIds),
          get_dict(Id, ResFreeDict0, Free)
        ),
        Pairs),
    keysort(Pairs, Sorted),
    ( member(FreeOk-ResId, Sorted), FreeOk =< FinalStart ->
        true
    ; Sorted = [_-ResId | _]
    ),
    Finish is FinalStart + Dur - 1,
    NewFree is Finish + 1,
    put_dict(ResId, ResFreeDict0, NewFree, ResFreeDict1).

pick_resource_and_time(single, ResIds, DockNextFree, ResFreeDict0, Eta, Dur, ResId, Start, Finish, ResFreeDict1, DockNextFree1) :-
    ResIds = [ResId | _],
    Start is max(Eta, DockNextFree),
    Finish is Start + Dur - 1,
    DockNextFree1 is Finish + 1,
    ResFreeDict1 = ResFreeDict0.

pick_resource_and_time(multi, ResIds, DockNextFree, ResFreeDict0, Eta, Dur, ResId, Start, Finish, ResFreeDict1, DockNextFree) :-
    findall(Free-Id,
        ( member(Id, ResIds),
          get_dict(Id, ResFreeDict0, Free)
        ),
        Pairs),
    keysort(Pairs, [BestFree-ResId | _]),
    Start is max(Eta, BestFree),
    Finish is Start + Dur - 1,
    NewFree is Finish + 1,
    put_dict(ResId, ResFreeDict0, NewFree, ResFreeDict1).

pick_staff_for_resource(ResIdAtom, ResToStaff, StaffState0, Start0, Finish0, StartOut, FinishOut, StaffIdOut, StaffState1, Warning) :-
    ( get_dict(ResIdAtom, ResToStaff, StaffIds), StaffIds \= [] ->
        findall(Free-StaffId,
            ( member(StaffId, StaffIds),
              get_dict(StaffId, StaffState0, Free)
            ),
            Pairs0),
        keysort(Pairs0, [BestFree-StaffIdBest | _]),
        StartOut is max(Start0, BestFree),
        Shift is StartOut - Start0,
        FinishOut is Finish0 + Shift,
        put_dict(StaffIdBest, StaffState0, FinishOut + 1, StaffState1),
        StaffIdOut = StaffIdBest,
        ( Shift =:= 0 ->
            Warning = ""
        ;   format(string(Warning), "Staff ~w was not available at ~w, shifted vessel to ~w", [StaffIdBest, Start0, StartOut])
        )
    ;   StartOut = Start0,
        FinishOut = Finish0,
        StaffIdOut = "NO_STAFF",
        StaffState1 = StaffState0,
        Warning = ""
    ).
