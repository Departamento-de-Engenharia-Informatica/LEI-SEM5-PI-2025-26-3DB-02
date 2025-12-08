% ================================================================
%  algorithms_ga.pl
%  Genetic Algorithm based scheduler for vessel visits
%
%  Compatible with the normalized visit format used in Sprint B:
%    _{ name, eta, tdep, tload, tunload }
%
%  Public API:
%    compute_schedule_ga/3
%      +InputNorm, -SeqJson, -TotalDelay
%
%    compute_schedule_ga/4
%      +InputNorm, +ParamsDict, -SeqJson, -TotalDelay
%      ParamsDict keys (optional, defaults in parentheses):
%        population_size (40)
%        generations     (150)
%        mutation_rate   (0.05)
%        max_time        (10.0)   seconds
% ================================================================

:- module(algorithms_ga, [
    compute_schedule_ga/3,
    compute_schedule_ga/4
]).

:- set_prolog_flag(encoding, utf8).
:- encoding(utf8).

:- use_module(library(lists)).
:- use_module(library(random)).

:- dynamic vessel/5.

% ------------------------------------------------
% Entry points
% ------------------------------------------------

%% compute_schedule_ga(+InputNorm, -SeqJson, -TotalDelay)
%
%  Use default GA parameters.
compute_schedule_ga(InputNorm, SeqJson, TotalDelay) :-
    DefaultUserParams = _{},                 % empty dict, will be merged with defaults
    compute_schedule_ga(InputNorm, DefaultUserParams, SeqJson, TotalDelay).

%% compute_schedule_ga(+InputNorm, +Params, -SeqJson, -TotalDelay)
%
%  InputNorm is a list of dicts:
%    _{ name, eta, tdep, tload, tunload }
compute_schedule_ga([], _UserParams, [], 0) :- !.
compute_schedule_ga(InputNorm, UserParams, SeqJson, TotalDelay) :-
    % merge user parameters with defaults
    default_params(Default),
    build_effective_params(Default, UserParams, Params),

    % extract vessel names from normalized input
    extract_names(InputNorm, Names),

    % assert dynamic vessel facts for evaluation
    setup_call_cleanup(
        ( cleanup_vessels,
          maplist(assert_vessel, InputNorm)
        ),
        ga_run(Names, Params, SeqJson, TotalDelay),
        cleanup_vessels
    ).

% ------------------------------------------------
% Parameter handling
% ------------------------------------------------

default_params(_{
    population_size: 40,
    generations: 150,
    mutation_rate: 0.05,
    max_time: 10.0          % seconds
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
    (   get_dict(Key, User, VUser)
    ->  Value = VUser
    ;   get_dict(Key, Default, VDef),
        Value = VDef
    ).

% ------------------------------------------------
% Normalized data to internal dynamic facts
% ------------------------------------------------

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

% ------------------------------------------------
% Core GA runner
% ------------------------------------------------

ga_run(Names, Params, SeqJson, TotalDelay) :-
    get_dict(population_size, Params, PopSize),
    get_dict(generations,     Params, MaxGen),
    get_dict(max_time,        Params, MaxTime),

    init_population(PopSize, Names, Population),
    get_time(StartTime),

    InitialBestDelay is 1000000000,

    ga_generations(
        0, MaxGen,
        StartTime, MaxTime,
        Population, Params,
        [], InitialBestDelay,
        BestOrder, BestDelay
    ),

    order_to_json(BestOrder, SeqJson, TotalDelay),
    TotalDelay = BestDelay.

% ------------------------------------------------
% Population initialization
% ------------------------------------------------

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

% ------------------------------------------------
% Generation loop
% ------------------------------------------------

ga_generations(Gen, MaxGen, StartTime, MaxTime,
               Population, _Params,
               BestSoFarOrder, BestSoFarDelay,
               FinalOrder, FinalDelay) :-

    % avaliar população atual
    evaluate_population(Population, _Scored, GenBestOrder, GenBestDelay),

    % escolher melhor global desta geração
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
    ),

    % verificar paragem
    get_time(Now),
    Elapsed is Now - StartTime,
    (   Gen >= MaxGen
    ;   Elapsed >= MaxTime
    ),
    !,
    FinalOrder = CurrBestOrder,
    FinalDelay = CurrBestDelay.

ga_generations(Gen, MaxGen, StartTime, MaxTime,
               Population, Params,
               BestSoFarOrder, BestSoFarDelay,
               FinalOrder, FinalDelay) :-

    % avaliar população atual
    evaluate_population(Population, Scored, GenBestOrder, GenBestDelay),

    % escolher melhor global desta geração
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
    ),

    % gerar próxima população e continuar
    new_population(Scored, Params, CurrBestOrder, NextPopulation),
    NextGen is Gen + 1,
    ga_generations(NextGen, MaxGen, StartTime, MaxTime,
                   NextPopulation, Params,
                   CurrBestOrder, CurrBestDelay,
                   FinalOrder, FinalDelay).

% ------------------------------------------------
% Population evaluation
% ------------------------------------------------

evaluate_population(Population, Scored, BestOrder, BestDelay) :-
    InitialBestDelay is 1000000000,
    evaluate_population(Population, [], [], InitialBestDelay,
                        Scored, BestOrder, BestDelay).

evaluate_population([], ScAcc, BestAcc, BestDelayAcc,
                    ScAcc, BestAcc, BestDelayAcc).
evaluate_population([Chrom | Rest], ScAcc, BestAcc, BestDelayAcc,
                    Scored, BestOrder, BestDelay) :-
    ga_eval_chromosome(Chrom, Delay),
    Fitness is 1.0 / (1.0 + Delay),
    ScAcc1 = [Fitness-Chrom | ScAcc],
    ( Delay < BestDelayAcc ->
        NewBest = Chrom,
        NewBestDelay = Delay
    ;   NewBest = BestAcc,
        NewBestDelay = BestDelayAcc
    ),
    evaluate_population(Rest, ScAcc1, NewBest, NewBestDelay,
                        Scored, BestOrder, BestDelay).

ga_eval_chromosome(Order, Delay) :-
    sequence_temporization(Order, Triplets),
    sum_delays(Triplets, Delay).

% ------------------------------------------------
% New population with elitism
% ------------------------------------------------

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
    crossover(P1, P2, Child),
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

% ------------------------------------------------
% Crossover for permutations (Order Crossover OX style)
% ------------------------------------------------

crossover(P1, P2, Child) :-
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

% ------------------------------------------------
% Scheduling core (same logic as brute force and heuristics)
% ------------------------------------------------

% sequence_temporization(+Vessels, -Triplets)
% Triplets is list of (Name, StartUnload, EndLoad)
sequence_temporization(Vs, Triplets) :-
    sequence_temporization1(0, Vs, Triplets).

sequence_temporization1(EndPrev, [V | LV], [(V, StartU, EndL) | Out]) :-
    vessel(V, ETA, _TDep, TUnload, TLoad),
    ( ETA > EndPrev ->
        StartU is ETA
    ;   StartU is EndPrev + 1
    ),
    EndL is StartU + TUnload + TLoad - 1,
    sequence_temporization1(EndL, LV, Out).
sequence_temporization1(_, [], []).

% sum_delays(+TemporizedSequence, -TotalDelay)
sum_delays([], 0).
sum_delays([(V, _, EndLoad) | LV], S) :-
    vessel(V, _ETA, TDep, _U, _L),
    TPossibleDep is EndLoad + 1,
    ( TPossibleDep > TDep ->
        SV is TPossibleDep - TDep
    ;   SV is 0
    ),
    sum_delays(LV, SLV),
    S is SV + SLV.

% seq_to_json(+Triplets, -JsonList)
seq_to_json([], []).
seq_to_json([(Name, StartUnload, EndLoad) | Rest],
            [Dict | JsonRest]) :-
    vessel(Name, Eta, TDep, _U, _L),
    Dict = _{
        name: Name,
        startUnload: StartUnload,
        endLoad: EndLoad,
        eta: Eta,
        desiredDeparture: TDep
    },
    seq_to_json(Rest, JsonRest).

order_to_json(Order, SeqJson, Delay) :-
    sequence_temporization(Order, Triplets),
    sum_delays(Triplets, Delay),
    seq_to_json(Triplets, SeqJson).
