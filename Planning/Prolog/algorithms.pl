:- module(algorithms, [
    compute_best_schedule/3,
    compute_schedule_with_resources/6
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
                desiredDeparture: TDep,
                eta: Eta } | JsonRest]) :-
    vessel(Name, Eta, TDep, _, _),
    seq_to_json(Rest, JsonRest).

/* ------------------------------------------------------------------
 * compute_schedule_with_resources(+Visits, +ResourceStatesIn,
 *                                 -Schedule, -TotalDelay)
 *
 *  Produces a greedy schedule for vessel visits, considering both
 *  equipment (resources) and qualified staff availability.
 *
 *  INPUT:
 *    Visits :
 *      List of normalized dicts, each representing a vessel visit:
 *        _{
 *          name:"Feeder Alpha",
 *          eta:0,
 *          tdep:63,
 *          tload:10,
 *          tunload:16
 *        }
 *
 *    ResourceStatesIn :
 *      List of terms:
 *         resource_state(ResourceId, StaffIds, FreeAt)
 *
 *      - ResourceId : identifier of the equipment (e.g., crane)
 *      - StaffIds   : list of staff IDs qualified to operate it
 *      - FreeAt     : time when the resource becomes available
 *
 *
 *  OUTPUT:
 *    Schedule :
 *      List of assignment dicts:
 *
 *        assignment{
 *          name: Name,
 *          eta: Eta,
 *          tdep: TDep,
 *          resourceId: ResId,
 *          staffId: StaffId,
 *          start: Start,
 *          finish: Finish,
 *          delay: Delay
 *        }
 *
 *    TotalDelay :
 *      Sum of all individual delays:
 *        Delay = max(0, Finish - TDep)
 *
 *
 *  ALGORITHM OVERVIEW:
 *    1. Sort visits by ETA (earliest first).
 *    2. Build initial staff availability states.
 *    3. For each visit (in order):
 *         a. Evaluate all possible (resource, staff) pairs.
 *         b. Compute the earliest feasible Start/Finish.
 *         c. Select the candidate with the smallest Finish.
 *         d. Update resource and staff states.
 *         e. Append an assignment dict.
 *    4. Accumulate total delay.
 *
 *  Scheduling strategy is greedy:
 *    - Choose the combination that finishes earliest.
 * ------------------------------------------------------------------ */
compute_schedule_with_resources(Visits, ResourceStatesIn, DockResourcesMap, NameDockPairs, Schedule, TotalDelay) :-
    % 1) Sort visits by ETA (earliest arrivals first)
    sort_visits_by_eta(Visits, Sorted),

    % 2) Extract all staff IDs from the resource states
    collect_all_staff_ids(ResourceStatesIn, AllStaffIds0),
    sort(AllStaffIds0, AllStaffIds),
    init_staff_states(AllStaffIds, StaffStates0),

    % 3) Run greedy scheduling
    schedule_visits_greedy(Sorted, ResourceStatesIn, StaffStates0, 
                           DockResourcesMap, NameDockPairs,
                           Schedule, TotalDelay).

/* Sort the list of visits by ETA (ascending). */
sort_visits_by_eta(Visits, Sorted) :-
    map_list_to_pairs(visit_eta_key, Visits, Pairs),
    keysort(Pairs, SortedPairs),
    pairs_values(SortedPairs, Sorted).

visit_eta_key(Visit, Eta) :-
    get_dict(eta, Visit, Eta).

/* Build initial staff_state(SId, FreeAt=0) entries for all staff IDs
   appearing in resource_state terms. */
collect_all_staff_ids([], []).
collect_all_staff_ids([resource_state(_, StaffIds, _) | Rs], All) :-
    collect_all_staff_ids(Rs, Tail),
    append(StaffIds, Tail, All).

init_staff_states(StaffIds, StaffStates) :-
    findall(staff_state(SId, 0), member(SId, StaffIds), StaffStates).

/* schedule_visits_greedy(+VisitsSorted,
 *                        +ResourceStatesIn,
 *                        +StaffStatesIn,
 *                        -Schedule,
 *                        -TotalDelay)
 *
 * Processes visits one-by-one in ETA order.
 * For each visit:
 *   - Computes processing time: TLoad + TUnload.
 *   - Selects the best (Resource, Staff) pair.
 *   - Computes Start/Finish.
 *   - Updates states.
 *   - Produces an assignment dict.
 *   - Accumulates total delay.
 */
% Base case: no visits left → empty schedule and zero delay.
schedule_visits_greedy([], _, _, _, _, [], 0).

% Recursive scheduling of one visit at a time.
schedule_visits_greedy([V | Vs], ResIn, StaffIn, DockMap, NameDockPairs, [Assign | RestSched], TotalDelay) :-

    % Extract visit fields
    get_dict(name,     V, Name),
    get_dict(eta,      V, Eta),
    get_dict(tdep,     V, TDep),
    get_dict(tload,    V, TLoad),
    get_dict(tunload,  V, TUnload),
    ( memberchk(Name-DockIdRaw, NameDockPairs) -> true ; DockIdRaw = 'UNKNOWN' ),

    findall(RId, (
        member(json(DockFields), DockMap),
        member(dockId=DIdInMap, DockFields),
        nonvar(DIdInMap), 
        nonvar(DockIdRaw),
        
        atom_string(DIdAtom, DIdInMap),
        atom_string(TargetDockAtom, DockIdRaw),
        DIdAtom == TargetDockAtom,

        member(resources=ResList, DockFields),
        member(json(ResFields), ResList),
        member(id=RId, ResFields)
    ), AllowedResourceIds),
    
    % Total processing time (loading + unloading)
    ProcTime is TLoad + TUnload,

    % Select the best resource/staff pair for this visit
    choose_best_resource_staff(V, Eta, ProcTime, AllowedResourceIds,
                               ResIn, StaffIn,
                               ResOut, StaffOut,
                               ResIdChosen, StaffIdChosen,
                               Start, Finish),

    % Compute delay = max(0, Finish - desired departure)
    Delay0 is Finish - TDep,
    ( Delay0 > 0 -> Delay = Delay0 ; Delay = 0 ),

    % Construct the assignment dict for this visit
    Assign = assignment{
        name:       Name,
        eta:        Eta,
        tdep:       TDep,
        resourceId: ResIdChosen,
        staffId:    StaffIdChosen,
        start:      Start,
        finish:     Finish,
        delay:      Delay
    },

    % Recursively schedule remaining visits
    schedule_visits_greedy(Vs, ResOut, StaffOut, DockMap, NameDockPairs, RestSched, RestDelay),

    % Total delay is current delay + recursive result
    TotalDelay is Delay + RestDelay.

/* choose_best_resource_staff(...)
 *
 * Enumerates all feasible combinations:
 *   - resource_state(ResourceId, StaffIds, ResourceFreeAt)
 *   - staff_state(StaffId, StaffFreeAt)
 *
 * A staff member is only allowed if it appears in StaffIds.
 *
 * For each pair:
 *   Start = max(ETA, ResourceFreeAt, StaffFreeAt)
 *   Finish = Start + ProcTime
 *
 * The best candidate is the one with the minimal Finish time.
 *
 * Returns:
 *   - Chosen ResId and StaffId
 *   - Updated resource and staff state lists
 *   - Computed Start and Finish
 */
choose_best_resource_staff(Visit, Eta, ProcTime, AllowedResourceIds,
                           ResStatesIn, StaffStatesIn,
                           ResStatesOut, StaffStatesOut,
                           ResIdChosen, StaffIdChosen,
                           StartChosen, FinishChosen) :-

    get_dict(tdep, Visit, TDep),

    % Find all valid candidates for the allowed dock
    findall(
        candidate(Finish, Start, ResId, StaffId, ResUpd, StaffUpd),
        (
            candidate_assignment(Eta, ProcTime, ResStatesIn, StaffStatesIn,
                                 ResId, StaffId, Start, Finish, ResUpd, StaffUpd),
            member(ResId, AllowedResourceIds)
        ),
        Candidates
    ),

    (   Candidates == [] 
    ->  get_dict(name, Visit, VName),
        format(string(Msg), "No resources available for dock assignment of ~w", [VName]),
        throw(error(resource_error(Msg), _))
    ;   
        % SPLIT: On-time candidates vs Delayed candidates
        include({TDep}/[candidate(F,_,_,_,_,_)]>>(F =< TDep), Candidates, OnTime),
        
        (   OnTime \= []
        ->  % If we have choices that don't cause delay:
            % Pick the one that starts LATEST (to stay efficient)
            sort(2, @>=, OnTime, [candidate(FinishChosen, StartChosen, ResIdChosen, StaffIdChosen, ResStatesOut, StaffStatesOut) | _])
        ;   % If all choices cause delay:
            % Pick the one that finishes EARLIEST (minimize the inevitable delay)
            sort(Candidates, [candidate(FinishChosen, StartChosen, ResIdChosen, StaffIdChosen, ResStatesOut, StaffStatesOut) | _])
        )
    ).

/* candidate_assignment(...)
 *
 * Produces a single candidate for (Resource, Staff).
 * Computes updated resource/staff availability after assignment.
 */
candidate_assignment(Eta, ProcTime,
                     ResStatesIn, StaffStatesIn,
                     ResId, StaffId,
                     Start, Finish,
                     ResStatesOut, StaffStatesOut) :-

    % Select one resource and remove it from the state list
    member(resource_state(ResIdInState, StaffIds, ResFreeAt), ResStatesIn),
    
    % Choose a qualified staff and their availability
    member(StaffIdFromRes, StaffIds),
    member(staff_state(StaffIdInState, StaffFreeAt), StaffStatesIn),
    
    % --- Normalize IDs to ensure matching regardless of type (atom vs string) ---
    atom_string(CommonStaffId, StaffIdFromRes),
    atom_string(CommonStaffId, StaffIdInState),
    StaffId = CommonStaffId,
    atom_string(ResId, ResIdInState),

    % Calculate times
    MaxReady is max(ResFreeAt, StaffFreeAt),
    Start    is max(Eta, MaxReady),

    % Compute finish time
    Finish   is Start + ProcTime,

    % 4. Update resource and staff states for the next iteration
    select(resource_state(ResIdInState, StaffIds, ResFreeAt), ResStatesIn, ResStatesRest),
    select(staff_state(StaffIdInState, StaffFreeAt), StaffStatesIn, StaffStatesRest),
    
    ResStatesOut   = [resource_state(ResIdInState, StaffIds, Finish) | ResStatesRest],
    StaffStatesOut = [staff_state(StaffIdInState, Finish) | StaffStatesRest].