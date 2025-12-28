:- module(algorithms_heuristics, [
    compute_schedule_eat/3,
    compute_schedule_edt/3,
    compute_schedule_spt/3,
    compute_schedule_mst/3,
    compute_schedule_atc/3,
    compute_schedule_combo_default/3,
    print_schedule/2,
    print_schedule_combo_default/1
]).


:- use_module(library(lists)).
:- use_module(library(http/json)).
:- dynamic vessel/5.

% -----------------------------------------------------------------------------
% Common core (data loading, timing, scoring, JSON shaping)
% -----------------------------------------------------------------------------

% Assert one normalized visit dict into an internal dynamic fact.
assert_vessel(D) :- assertz(vessel(D.name, D.eta, D.tdep, D.tunload, D.tload)).

% Clear all asserted vessels.
cleanup_vessels  :- retractall(vessel(_,_,_,_,_)).

% Build (StartUnload, EndLoad) for a given visiting order.
sequence_temporization(Vs, Triplets) :- sequence_temporization1(0, Vs, Triplets).

% Iterate over the order, honoring ETA and chaining tasks back-to-back.
sequence_temporization1(EndPrev, [V|LV], [(V,StartU,EndL)|Out]) :-
    vessel(V, ETA, _TDep, TUnload, TLoad),
    ( ETA > EndPrev -> StartU is ETA ; StartU is EndPrev ),
    EndL is StartU + TUnload + TLoad,
    sequence_temporization1(EndL, LV, Out).
sequence_temporization1(_, [], []).

% Sum delays: if (EndLoad + 1) is after desired departure, count the difference.
sum_delays([], 0).
sum_delays([(V,_,EndLoad)|LV], S) :-
    vessel(V, _ETA, TDep, _U, _L),
    TPossibleDep is EndLoad,
    ( TPossibleDep > TDep -> SV is TPossibleDep - TDep ; SV is 0 ),
    sum_delays(LV, SLV),
    S is SV + SLV.

% Convert internal triples into JSON dicts (keeping desired departure).
seq_to_json([], []).
seq_to_json([(Name, StartUnload, EndLoad)|Rest],
            [_{ name: Name,
                startUnload: StartUnload,
                endLoad: EndLoad,
                arrivalHour: ETA, 
                desiredDeparture: TDep } | JsonRest]) :-
    vessel(Name, _, TDep, _, _),
    vessel(Name, ETA, _, _, _),
    seq_to_json(Rest, JsonRest).

% Helper that runs timing + delay and returns JSON + total delay.
temporize_and_score(Order, SeqJson, TotalDelay) :-
    sequence_temporization(Order, Triplets),
    sum_delays(Triplets, TotalDelay),
    seq_to_json(Triplets, SeqJson).

% Extract values from K-V pairs used after keysort/2.
pairs_values([], []).
pairs_values([_-V|T], [V|Vs]) :- pairs_values(T, Vs).

% -----------------------------------------------------------------------------
% Formatting helpers for the “Better Sequence” header and stable JSON order
% -----------------------------------------------------------------------------

% Convert a sequence item dict to the (Name, Start, End) printable tuple.
seq_dict_to_triplet(D, (Name, Start, End)) :-
    get_dict(name,        D, Name),
    get_dict(startUnload, D, Start),
    get_dict(endLoad,     D, End).

% Produce a stable key order per item for JSON output.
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
    get_dict(arrivalHour,      D, Eta),
    get_dict(desiredDeparture, D, Desired).

% -----------------------------------------------------------------------------
% Single generic printer (reused by all heuristics)
% -----------------------------------------------------------------------------
/*
 * print_schedule(:ComputePred, +Norm)
 * - ComputePred/3: one of the heuristics (e.g., compute_schedule_eat/3).
 * - Norm: normalized list _{name, eta, tdep, tload, tunload}.
 * Prints the classic headers and the JSON block with stable key order.
 */
print_schedule(ComputePred, Norm) :-
    ( Norm == [] ->
        Result = json([count=0, sequence=[], totalDelay=0]),
        json_write(current_output, Result, [width(100)]), nl
    ;
        get_time(Ti),
        call(ComputePred, Norm, SeqDicts, Delay),
        get_time(Tf), T is Tf - Ti,
        maplist(seq_dict_to_triplet, SeqDicts, Triplets),
        format('Better Sequence: ~w~n', [Triplets]),
        format('Shortest Delay: ~w~n', [Delay]),
        format('Time to generate the shortest delay solution: ~w~n', [T]),
        length(Norm, Count),
        maplist(seq_item_pretty, SeqDicts, PrettySeq),
        Result = json([count=Count, sequence=PrettySeq, totalDelay=Delay]),
        json_write(current_output, Result, [width(100)]), nl
    ).

% -----------------------------------------------------------------------------
% Pure heuristics
% -----------------------------------------------------------------------------

/* EAT — Early Arrival Time
 * Sort by ETA ascending, then schedule and score.
 */
compute_schedule_eat(Input, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        ( findall(ETA-Name, vessel(Name, ETA, _, _, _), Pairs),
          keysort(Pairs, Sorted),
          pairs_values(Sorted, Order),
          temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels).

/* EDT — Early Departure Time
 * Sort by desired departure time ascending, then schedule and score.
 */
compute_schedule_edt(Input, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        ( findall(TDep-Name, vessel(Name, _, TDep, _, _), Pairs),
          keysort(Pairs, Sorted),
          pairs_values(Sorted, Order),
          temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels).
        
/* SPT — Shortest Processing Time
 * Prioritize the smallest processing time (unload + load).
 */
compute_schedule_spt(Input, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        (
            % Build (ProcTime-Name) pairs
            findall(Proc-Name, (
                vessel(Name, _, _, Tunload, Tload),
                Proc is Tunload + Tload
            ), Pairs),
            keysort(Pairs, Sorted),
            pairs_values(Sorted, Order),
            temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels
    ).
    
/* MST — Minimum Slack Time
 * Slack = TDep - (ETA + Tunload + Tload). Lower slack => more urgent.
 */
compute_schedule_mst(Input, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        (
            % Build (Slack-Name) pairs
            findall(Slack-Name, (
                vessel(Name, ETA, TDep, Tunload, Tload),
                Slack is TDep - (ETA + Tunload + Tload)
            ), Pairs),
            keysort(Pairs, Sorted),
            pairs_values(Sorted, Order),
            temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels
    ).

/* ================================================================
 * COMBO — Weighted combination of previous heuristics (rank-based)
 * ----------------------------------------------------------------
 * Idea:
 *  - Different metrics (ETA, TDep, ProcTime, Slack) have different scales.
 *  - Rank each metric (1 = best), then combine ranks using weights.
 *  - Lower combined score => higher priority in the final order.
 *
 * API:
 *   compute_schedule_combo(+Input, +WEta, +WTdep, +WProc, +WSlack,
 *                          -SeqJson, -Delay)
 *
 * Convenience (equal weights = 1):
 *   compute_schedule_combo_default(+Input, -SeqJson, -Delay).
 * ================================================================ */

compute_schedule_combo(Input, WEta, WTdep, WProc, WSlack, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        (
            % Build metric pairs (Metric-Name), then sort each list
            findall(ETA-Name,   vessel(Name, ETA, _,      _,    _), PairsEta0),
            findall(TDep-Name,  vessel(Name, _,   TDep,   _,    _), PairsTdep0),
            findall(P-Name,    (vessel(Name, _,   _,      U, L), P is U+L), PairsProc0),
            findall(Slack-Name,(vessel(Name, ETA, TDep,   U, L),
                                 P is U+L, Slack is TDep - (ETA + P)), PairsSlack0),

            keysort(PairsEta0,   PairsEta),
            keysort(PairsTdep0,  PairsTdep),
            keysort(PairsProc0,  PairsProc),
            keysort(PairsSlack0, PairsSlack),

            % Dense ranks per metric (1..N). Ties share the same rank.
            dense_ranks(PairsEta,   REta),    % Name-REta
            dense_ranks(PairsTdep,  RTdep),
            dense_ranks(PairsProc,  RProc),
            dense_ranks(PairsSlack, RSlack),

            % Combine ranks using weights (lower is better)
            findall(Score-Name, (
                vessel(Name, _, _, _, _),
                rank_of(Name, REta,   RE),
                rank_of(Name, RTdep,  RD),
                rank_of(Name, RProc,  RP),
                rank_of(Name, RSlack, RS),
                Score is WEta*RE + WTdep*RD + WProc*RP + WSlack*RS
            ), ScorePairs),

            keysort(ScorePairs, SortedScorePairs),
            pairs_values(SortedScorePairs, Order),
            temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels
    ).

% Equal weights convenience (1,1,1,1).
compute_schedule_combo_default(Input, SeqJson, Delay) :-
    compute_schedule_combo(Input, 1,1,1,1, SeqJson, Delay).

% ---------------------- Rank helpers for sorted metric lists -----------------

% Create dense ranks from a sorted list of Metric-Name pairs.
% Output: [Name-Rank]. Ties share the same rank; the next distinct metric increments it.
dense_ranks(SortedPairs, NameRankPairs) :-
    dense_ranks_(SortedPairs, 1, none, [], Rev),
    reverse(Rev, NameRankPairs).

dense_ranks_([], _, _, Acc, Acc).
dense_ranks_([Metric-Name | T], CurrRank, LastMetric, Acc, Out) :-
    ( LastMetric == none ->
        Rank = CurrRank,
        NextRank is CurrRank + 1,
        NewLast = Metric
    ; Metric =:= LastMetric ->
        Rank = CurrRank - 1,         % same rank as previous (tie)
        NextRank = CurrRank,         % do not advance the rank counter
        NewLast = LastMetric
    ; otherwise ->
        Rank = CurrRank,
        NextRank is CurrRank + 1,
        NewLast = Metric
    ),
    dense_ranks_(T, NextRank, NewLast, [Name-Rank|Acc], Out).

% Lookup the rank of a vessel name in a Name-Rank list.
rank_of(Name, [Name-R|_], R) :- !.
rank_of(Name, [_-_|T], R) :- rank_of(Name, T, R).

% -----------------------------------------------------------------------------
% COMBO print helpers (wrappers for the generic printer)
% -----------------------------------------------------------------------------

% Equal weights printer: reuse the single print predicate.
print_schedule_combo_default(Norm) :-
    print_schedule(compute_schedule_combo_default, Norm).

% Custom weights printer: small wrapper to keep arity-3 for print_schedule/2.
compute_schedule_combo_weights(WEta, WTdep, WProc, WSlack, Input, Seq, Delay) :-
    compute_schedule_combo(Input, WEta, WTdep, WProc, WSlack, Seq, Delay).

print_schedule_combo(Norm, WEta, WTdep, WProc, WSlack) :-
    print_schedule(compute_schedule_combo_weights(WEta, WTdep, WProc, WSlack), Norm).


/* ------------------------------------------------------------------
 * ATC — Apparent Tardiness Cost (Greedy + optional local improvement)
 * ------------------------------------------------------------------
 * Intuition:
 *  - Balance ETA (release), desired departure (due date) and proc time (U+L)
 *  - At each step t, among available vessels (ETA ≤ t+1), pick argmax ATC_i:
 *
 *      p_i  = tunload + tload
 *      d_i  = tdep
 *      slack_i = d_i - p_i - t
 *      e_i  = max(0, slack_i) / (K * avgP)          (K ≈ 2..4)
 *      ATC_i = (1 / p_i) * exp(-e_i)
 *
 *  - If none is available, jump time to the earliest ETA and continue.
 *  - Optionally, refine the greedy order with an adjacent-swap local search.
 * ------------------------------------------------------------------ */

%% Public: baseline ATC (greedy)
compute_schedule_atc(Input, SeqJson, Delay) :-
    setup_call_cleanup(
        ( cleanup_vessels, maplist(assert_vessel, Input) ),
        (
            K = 3.0,                             % default tuning in practice (2.0..4.0)
            greedy_atc_order(K, Order),          % build order with ATC selection
            temporize_and_score(Order, SeqJson, Delay)
        ),
        cleanup_vessels).

/* -------------------- Greedy ATC core --------------------- */

% Build an ATC-based order of vessel names.
greedy_atc_order(K, Order) :-
    findall(N, vessel(N,_,_,_,_), Names),
    greedy_atc_loop(K, 0, Names, [], Rev),
    reverse(Rev, Order).

% Loop keeps a current end-time and a set of remaining names.
greedy_atc_loop(_, _EndPrev, [], Acc, Acc).
greedy_atc_loop(K, EndPrev, Remaining, Acc, Out) :-
    % partition vessels that can start now vs not-yet-arrived
    partition(can_start_after(EndPrev), Remaining, Avail, _NotAvail),
    ( Avail \= [] ->
        % average proc across remaining jobs (common choice in ATC)
        avg_proc(Remaining, AvgP0),
        ( AvgP0 =:= 0 -> AvgP = 1.0 ; AvgP = AvgP0 ),
        % score available jobs with ATC; sort descending by score
        map_list_to_pairs(atc_key(EndPrev, K, AvgP), Avail, KPairs0),
        % keysort is ascending → negate to simulate descending
        maplist(negate_key, KPairs0, NegPairs),
        keysort(NegPairs, [ _-Chosen | _ ]),
        % continue
        select(Chosen, Remaining, Remaining1),
        next_times(EndPrev, Chosen, NewEnd),
        greedy_atc_loop(K, NewEnd, Remaining1, [Chosen|Acc], Out)
    ;   % no one available → jump to the earliest ETA among remaining
        earliest_eta(Remaining, Chosen),
        select(Chosen, Remaining, Remaining1),
        next_times(EndPrev, Chosen, NewEnd),
        greedy_atc_loop(K, NewEnd, Remaining1, [Chosen|Acc], Out)
    ).

can_start_after(EndPrev, Name) :-
    vessel(Name, ETA, _TDep, _U, _L),
    ETA =< EndPrev.

% Earliest ETA selector among a list of names
earliest_eta(Names, Chosen) :-
    findall(ETA-N, (member(N,Names), vessel(N,ETA,_,_,_)), Pairs),
    keysort(Pairs, [ _-Chosen | _ ]).

% Advance time given a chosen name: compute start and end considering arrival
next_times(EndPrev, Name, NewEnd) :-
    vessel(Name, ETA, _TDep, U, L),
    ( ETA > EndPrev -> StartU is ETA ; StartU is EndPrev ),
    NewEnd is StartU + U + L.

% Average processing time (U+L) over a list of names
avg_proc(Names, Avg) :-
    findall(P, (member(N,Names), proc_time(N,P)), Ps),
    ( Ps = [] -> Avg = 0.0
    ; sum_list(Ps, Sum), length(Ps, C), Avg is Sum / C
    ).

% Processing time helper
proc_time(Name, P) :-
    vessel(Name, _ETA, _TDep, U, L), P is U + L.

% ATC key used for sorting (higher score → higher priority).
% We return the raw Score; caller negates it to sort descending with keysort/2.
atc_key(Tnow, K, AvgP, Name, Score) :-
    vessel(Name, _ETA, TDep, U, L),
    P is U + L,
    Slack is TDep - P - Tnow,
    MaxSlack is max(0.0, Slack),
    Den is K * AvgP,
    ( Den =:= 0.0 -> E is 0.0 ; E is MaxSlack / Den ),
    Score is (1.0 / P) * exp(-E).

negate_key(Key-Val, NegKey-Val) :- NegKey is -Key.