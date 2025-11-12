:- module(algorithms, [
    compute_best_schedule/3  
]).

:- use_module(library(lists)).
:- dynamic shortest_delay/2.

% -------------------------------------------------------------------
% Scheduling Algorithm
% -------------------------------------------------------------------
%
% This module implements a brute-force scheduling algorithm that:
%   1. Generates all permutations of the input vessel list.
%   2. Calculates the unload/load timing for each sequence.
%   3. Computes the accumulated delay for each sequence.
%   4. Selects and returns the sequence with the minimum total delay.
%
% The algorithm works with an internal dynamic predicate `vessel/5`,
% used to assert vessel data extracted from the Prolog dicts.
% -------------------------------------------------------------------

/*
 * sequence_temporization(+Vessels, -Temporized)
 *
 * Compute real unload/load times for each vessel in a given sequence.
 * Result is a list of triplets in the form:
 *   (Name, UnloadStartTime, LoadEndTime)
 */
sequence_temporization(LV,SeqTriplets):-
		sequence_temporization1(0,LV,SeqTriplets).

sequence_temporization1(EndPrevSeq,[V|LV],[(V,TInUnload,TEndLoad)|SeqTriplets]):-
			vessel(V,TIn,_,TUnload,TLoad),
			 ( (TIn> EndPrevSeq,!, TInUnload is TIn); TInUnload is EndPrevSeq+1),
		TEndLoad is TInUnload + TUnload+TLoad -1,
		sequence_temporization1(TEndLoad,LV,SeqTriplets).
		
sequence_temporization1(_,[],[]).

/*
 * sum_delays(+TemporizedSequence, -TotalDelay)
 *
 * Compute the total departure delay across all vessels in the sequence.
 * Delay is added only when the actual departure is later than the scheduled time.
 */
sum_delays([],0).
sum_delays([(V,_,TEndLoad)|LV],S):-
		vessel(V,_,TDep,_,_),TPossibleDep is TEndLoad+1,
		( (TPossibleDep>TDep,!,SV is TPossibleDep-TDep);SV is 0),
		sum_delays(LV,SLV),
		S is SV+SLV.

/*
 * obtain_seq_shortest_delay(-BestSequenceTriplets, -ShortestDelay)
 *
 * Main entry point to compute the optimal sequence from the asserted vessels.
 * Also prints the result and the time taken.
 */
obtain_seq_shortest_delay(SeqBetterTriplets, SShortestDelay):-
    get_time(Ti),
    (obtain_seq_shortest_delay1;true),
    retract(shortest_delay(SeqBetterTriplets, SShortestDelay)),
    write('Better Sequence: '),write(SeqBetterTriplets),nl,
    write('Shortest Delay: '),write(SShortestDelay),nl,
    get_time(Tf),
    T is Tf-Ti,
    write('Time to generate the shortest delay solution: '),write(T),nl.

obtain_seq_shortest_delay1:-
    asserta(shortest_delay(_,100000)),
    findall(V,vessel(V,_,_,_,_),LV),!,
    permutation(LV,SeqV),
    sequence_temporization(SeqV,SeqTriplets),
    sum_delays(SeqTriplets,S),
    compare_shortest_delay(SeqTriplets,S),
    fail.

/*
 * compare_shortest_delay(+Sequence, +Delay)
 *
 * Replace the stored best sequence if the new one has a lower delay.
 */
compare_shortest_delay(SeqTriplets,S):-
 shortest_delay(_,SLower),
    ((S<SLower,!,retract(shortest_delay(_,_)),asserta(shortest_delay(SeqTriplets,S)));true).

% -------------------------------------------------------------------
% Adapter: Transform JSON Dicts <-> Internal Format
% -------------------------------------------------------------------

/*
 * compute_best_schedule(+InputDicts, -ResultJson, -TotalDelay)
 *
 * Orchestrates the entire scheduling calculation:
 *   1. Clears previous vessel data.
 *   2. Asserts incoming data as dynamic `vessel/5` facts.
 *   3. Runs the scheduling algorithm.
 *   4. Converts result back to JSON dictionaries.
 */
compute_best_schedule(VesselsAlg, SequenceJson, TotalDelay) :-
    setup_call_cleanup(
        ( retractall(vessel(_,_,_,_,_)),
          maplist(assert_vessel, VesselsAlg)
        ),
        solve(SequenceJson, TotalDelay),
        retractall(vessel(_,_,_,_,_))
    ).

assert_vessel(D) :-
    assertz(vessel(D.name, D.eta, D.tdep, D.tunload, D.tload)).

/*
 * solve(-SequenceJson, -Delay)
 *
 * Wrapper that runs the core search and adapts the result into JSON-ready dicts.
 * - SequenceJson : list of dicts with {name, startUnload, endLoad, desiredDeparture}.
 * - Delay        : total delay (in HOURS) computed by the algorithm.
 */
solve(SeqJson, Delay) :-
    ( obtain_seq_shortest_delay(Seq, Delay) ->
        seq_to_json(Seq, SeqJson)
    ;   SeqJson = [], Delay = 0
    ).

/*
 * seq_to_json(+Triples, -JsonList)
 *
 * Converts the internal sequence [(Name,StartUnload,EndLoad)|…] into a list
 * of JSON dicts and attaches each vessel’s desired departure time (TDep)
 * fetched from the asserted fact vessel/5.
 *
 * Note: TDep is in HOURS, consistent with the rest of the algorithm.
 */
seq_to_json([], []).
seq_to_json([(Name, StartUnload, EndLoad)|Rest],
            [_{ name: Name,
                startUnload: StartUnload,
                endLoad: EndLoad,
                desiredDeparture: TDep } | JsonRest]) :-
    vessel(Name, _, TDep, _, _),
    seq_to_json(Rest, JsonRest).
