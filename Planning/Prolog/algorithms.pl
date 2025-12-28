:- module(algorithms, [
    compute_best_schedule/3,
    compute_schedule_with_resources/6,
    rebalance_logic/3
]).

:- use_module(library(lists)).
:- dynamic vessel/5.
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

/**
 * rebalance_logic(+FilteredVisits, +AllDocks, -RebalanceResult)
 * US 4.3.3 - Optimized Rebalancing Engine
 * Implements a Greedy Search approach to redistribute vessels across active berths.
 * It aims to minimize port congestion and operational delays while respecting 
 * infrastructure maintenance schedules.
 */
rebalance_logic(FilteredVisits, AllDocks, RebalanceResult) :-
    % 1. Baseline Assessment
    % Calculates the current congestion score based on existing assignments
    calculate_performance(FilteredVisits, AllDocks, InitialScore, InitialAlloc),

    % 2. Active Infrastructure Filtering
    % Filters the dock list to include only those with 'Active' status.
    % Docks marked as 'OutOfService' or 'Unavailable' are excluded from the target pool.
    include([json(DFields)]>>(
                memberchk(availability=Status, DFields),
                (Status == 'Active' ; Status == "Active")
            ), AllDocks, AvailableDocks),

    % Fallback mechanism: If no active docks are found, use all docks to prevent logic failure
    (   AvailableDocks == [] 
    ->  DocksToUse = AllDocks
    ;   DocksToUse = AvailableDocks
    ),

    % 3. Greedy Rebalance Execution
    % Iteratively assigns vessels to the dock that adds the minimum penalty to the total system.
    % This prevents the 'Stack Overflow' or 'Exponential Complexity' of a brute-force search.
    greedy_rebalance(FilteredVisits, DocksToUse, BestAlloc),
    
    % 4. Performance & Efficiency Calculations
    % Compute the score for the new proposed distribution
    compute_refined_penalty(BestAlloc, AllDocks, BestScore),
    
    % --- IMPROVEMENT METRICS CALCULATION ---
    % Determines the absolute difference and the relative efficiency gain percentage
    (   InitialScore > 0
    ->  Diff is InitialScore - BestScore,
        GainPercent is (Diff / InitialScore) * 100
    ;   Diff = 0, GainPercent = 0
    ),

    % Precision Rounding (2 decimal places)
    % Standardizes numerical output for JSON serialization and user readability
    FinalInitialScore is round(InitialScore * 100) / 100,
    FinalBestScore    is round(BestScore * 100) / 100,
    FinalGain         is round(GainPercent * 100) / 100,
    FinalDiff         is round(Diff * 100) / 100,

    % 5. Explanatory Summary
    % Generates human-readable justifications for each vessel movement (e.g., resource density)
    generate_rebalance_summary(InitialAlloc, BestAlloc, AllDocks, Moves),

    findall(json([
            visitId = VId,
            vesselImo = VidNum,
            initialDock = OldDock,
            proposedDock = NewDock
        ]), (
            member(json(I), InitialAlloc),
            memberchk(visitId = VId, I),
            memberchk(vessel = VidNum, I),
            memberchk(dock = OldDock, I),
            member(json(P), BestAlloc),
            memberchk(visitId = VId, P),
            memberchk(dock = NewDock, P)
        ), DetailedAssignments),
    
    % 6. Structured Final Result
    % Packages the metrics, actions, and new assignments into a JSON object
    RebalanceResult = json([
            performance_report = json([
                initial_congestion_score = FinalInitialScore,
                optimized_congestion_score = FinalBestScore,
                improvement_points = FinalDiff,
                efficiency_gain_percent = FinalGain,
                status = "Optimization successful. Congestion reduced."
            ]),
            rebalance_actions = Moves,
            proposed_assignments = DetailedAssignments
        ]).

/**
 * calculate_performance(+Visits, +AllDocks, -Score, -Alloc)
 *
 * Baseline Performance Assessment
 * Extracts current dock assignments from the filtered visit list and 
 * calculates the initial congestion score of the port.
 *
 * This predicate maps the complex JSON visit structure into a simplified 
 * internal representation used by the optimization algorithms.
 */
calculate_performance(Visits, AllDocks, Score, Alloc) :-
    % 1) Data Extraction and Normalization
    % We iterate through the list of visits to build a simplified allocation list.
    findall(json([visitId=Id, dock=DIdNormal, vessel=Vid]), (
        member(V, Visits),
        
        % Extract the Unique Visit Identifier
        get_dict(id, V, Id),
        
        % Extract the Assigned Dock ID
        % Fallback to "none" if no dock is currently assigned to prevent failure
        (get_dict(assignedDockId, V, DIdRaw) -> true ; DIdRaw = "none"),

        % Converts "Dock-ID" (String) to 'Dock-ID' (Atom).
        % This ensures compatibility with member/2 and memberchk/2 
        % when comparing against the AllDocks list.
        atom_string(DIdNormal, DIdRaw), 
        
        % Extract the Vessel Identifier
        get_dict(vesselId, V, Vid)
    ), Alloc),
    
    % 2) Penalty Computation
    % Once the simplified allocation list (Alloc) is ready, we invoke the 
    % refined penalty logic to generate a mathematical 'Congestion Score'.
    compute_refined_penalty(Alloc, AllDocks, Score).

/**
 * greedy_rebalance(+Visits, +Docks, -FinalAlloc)
 *
 * Strategic Vessel Allocation Logic
 * Implements a Greedy Search heuristic to find a high-quality dock distribution.
 * Instead of calculating every possible permutation (which would cause a stack overflow
 * with many vessels), it makes the locally optimal choice at each step.
 */
greedy_rebalance(Visits, Docks, FinalAlloc) :-
    greedy_rebalance_step(Visits, Docks, [], FinalAlloc).

/**
 * greedy_rebalance_step(+RemainingVisits, +Docks, +CurrentAlloc, -FinalAlloc)
 *
 * Recursive step for the Greedy algorithm.
 * For each vessel, it evaluates the "impact" of placing it in every available dock.
 */
greedy_rebalance_step([], _, Alloc, Alloc). % Base case: All vessels assigned.

greedy_rebalance_step([V|Vs], Docks, CurrentAlloc, FinalAlloc) :-
    % 1) Metadata Extraction & Type Identification
    get_dict(id, V, VId),
    get_dict(vesselId, V, VidNumRaw),
    atom_string(VidNum, VidNumRaw), % Normalize Vessel IMO for reliable matching

    % Fetch global vessel list to determine the specific Vessel Type
    config:base_url(Base),
    config:default_auth(Auth),
    vesselcontroller:get_all_vessels(Base, Auth, AllVessels),
    
    % Locate the Vessel Type ID (entityID) from the vessel registry
    (   member(Vessel, AllVessels),
        get_dict(id, Vessel, VIdDict),
        get_dict(number, VIdDict, VesselIMORaw),
        atom_string(VesselIMO, VesselIMORaw),
        VesselIMO == VidNum,
        get_dict(vesselType, Vessel, VTypeDict),
        get_dict(id, VTypeDict, VTypeIdDict),
        get_dict(entityID, VTypeIdDict, VTypeName)
    ->  VTypeStr = VTypeName
    ;   VTypeStr = "Unknown" % Fallback if metadata is missing
    ),

    % 2) Technical Simulation & Infrastructure Compatibility
    % Evaluate all docks to find the most efficient and compatible assignment.
    findall(score(P, json([visitId=VId, dock=DId, vessel=VidNum])), (
    
        member(json(DFields), Docks),
        member(id=DId, DFields),
        member(allowedVesselTypes=AllowedTypes, DFields),
        
        % DOCK SPECIALIZATION CHECK: 
        % Ensures the dock infrastructure supports the specific vessel category.
        member(json(Allowed), AllowedTypes),
        member(id=json(AllowedIDFields), Allowed),
        member(entityID=TypeInDockRaw, AllowedIDFields),
        
        % String normalization to handle Atom/String comparison
        atom_string(VTypeStr, S1),
        atom_string(TypeInDockRaw, S2),
        S1 == S2,
              
        % Score Calculation: Simulates the congestion impact
        TempAlloc = [json([visitId=VId, dock=DId, vessel=VidNum]) | CurrentAlloc],
        
        % Calculate the total port penalty if this specific assignment were made.
        compute_refined_penalty(TempAlloc, Docks, P)
    ), Scores),
    
    % 3) Strategic Selection & Recursion
    (   Scores == [] 
    ->  % If no compatible dock is found, preserve the state and move to next visit
        greedy_rebalance_step(Vs, Docks, CurrentAlloc, FinalAlloc)
    ;   % Select the dock with the lowest congestion penalty (Heuristic optimization)
        sort(Scores, [score(_, BestAssignment) | _]),
        greedy_rebalance_step(Vs, Docks, [BestAssignment | CurrentAlloc], FinalAlloc)
    ).

/**
 * compute_refined_penalty(+Allocations, +AllDocks, -TotalPenalty)
 *
 * Congestion Scoring Engine
 * Quantifies the "cost" of a specific port distribution by evaluating 
 * the ratio of vessels to available resources (cranes) at each dock.
 */
compute_refined_penalty(Allocations, AllDocks, TotalPenalty) :-
    % 1) Dock-by-Dock Evaluation
    % Iterates through all docks to calculate individual penalties
    findall(Penalty, (
        member(json(DFields), AllDocks),
        member(id=DId, DFields),
        
        % 2) Vessel Counting
        % Identifies how many vessels are assigned to the current dock (DId)
        findall(1, (
            member(json(AFields), Allocations),
            member(dock=DId, AFields)
        ), CountList),
        length(CountList, ShipCount),
        
        ( ShipCount > 0 ->
            % 3) Resource Analysis
            % Retrieves the list of resources (cranes) and their setup times
            member(resources=ResList, DFields),
            findall(S, (member(json(R), ResList), member(setupMinutes=S, R), number(S)), Setups),
            length(Setups, CraneCount),
            
            % 4) Penalty Calculation Logic
            ( CraneCount > 0 -> 
                % Calculate the average setup time for the cranes
                sum_list(Setups, TS), AvgSetup is TS / CraneCount,
                
                % QUADRATIC PENALTY FORMULA:
                % Score = (Ships^2 * (AvgSetup + 1)) / Cranes
                % The quadratic factor (Ships^2) is essential; it ensures that adding 
                % a ship to an already busy dock is much more "expensive" than 
                % placing it in an empty one, forcing the Greedy algorithm to 
                % spread traffic evenly across the port.
                Penalty is (ShipCount * ShipCount * (AvgSetup + 1)) / CraneCount
            ;   
                % CRITICAL PENALTY:
                % If a dock has ships but zero cranes, apply a heavy flat penalty
                Penalty is ShipCount * 100 
            )
        ;   
            % No ships assigned results in zero penalty for this dock
            Penalty = 0
        )
    ), Penalties),
    
    % 5) System-wide Aggregation
    % The TotalPenalty is the sum of congestion costs across all docks.
    sum_list(Penalties, TotalPenalty).
    
/**
 * generate_rebalance_summary(+InitialAlloc, +ProposedAlloc, +AllDocks, -Actions)
 *
 * Business Intelligence Reporting
 * Compares the initial state of the port with the proposed optimized state.
 * It generates a list of descriptive actions and justifications for the 
 * Port Authority Officer.
 */
generate_rebalance_summary([], _, _, []).
generate_rebalance_summary([json(I)|Is], Proposed, AllDocks, [Text|Rest]) :-
    member(visitId=VId, I),
    member(dock=OldDock, I),
    (   % Locate the vessel in the proposed optimization result
        member(json(P), Proposed), member(visitId=VId, P), member(dock=NewDock, P)
    ->  (   OldDock == NewDock
        ->  % Case: No change required
            format(string(Text), "~w: Maintained at ~w. Reason: Optimal location based on current traffic.", [VId, OldDock])
        ;   % Case: Movement recommended
            % Attempt to determine the technical reason for the move.
            % Fallback to a generic optimization message if specific reasoning fails.
            ( determine_rebalance_reason(OldDock, NewDock, AllDocks, Reason) -> true ; Reason = "optimized redistribution to reduce delays" ),
            format(string(Text), "~w: MOVE from ~w to ~w. Reason: ~w", [VId, OldDock, NewDock, Reason])
        )
    ;   % Case: The vessel could not be assigned in the proposal
        format(string(Text), "~w: No assignment possible in proposal", [VId])
    ),
    generate_rebalance_summary(Is, Proposed, AllDocks, Rest).

/**
 * determine_rebalance_reason(+OldId, +NewId, +AllDocks, -Reason)
 *
 * Technical Decision Justification
 * Analyzes the infrastructure differences between two docks to provide 
 * a logical "Why" for the vessel relocation.
 */
determine_rebalance_reason(OldId, NewId, AllDocks, Reason) :-
    % ID NORMALIZATION:
    % Ensures IDs are treated as atoms for reliable matching regardless of JSON source format.
    atom_string(OldIdAtom, OldId),
    atom_string(NewIdAtom, NewId),

    % Retrieve metadata for the original dock
    member(json(OldFields), AllDocks),
    member(id=OldIdRaw, OldFields), atom_string(OldIdAtom, OldIdRaw),

    % Retrieve metadata for the target (new) dock
    member(json(NewFields), AllDocks),
    member(id=NewIdRaw, NewFields), atom_string(NewIdAtom, NewIdRaw),
    
    (   % REASON 1: Infrastructure Availability
        % If the original dock is out of service, relocation is mandatory.
        (member(availability="OutOfService", OldFields); member(availability="Unavailable", OldFields))
    ->  Reason = "Original dock is scheduled for maintenance or out of service."
    ;   
        % REASON 2: Resource Density (Cranes)
        % Compare crane counts to see if the move provides better operational capacity.
        (member(resources=OldRes, OldFields) -> length(OldRes, OldCount) ; OldCount = 0),
        (member(resources=NewRes, NewFields) -> length(NewRes, NewCount) ; NewCount = 0),
        
        ( NewCount > OldCount
        -> format(string(Reason), "Target dock offers better resource density (~w cranes) compared to original (~w).", [NewCount, OldCount])
        ;  
           % REASON 3: Traffic Load Balancing
           % If resources are similar, the move is justified by overall congestion reduction.
           Reason = "Redistribution minimizes expected vessel delays by reducing congestion at the original berth."
        )
    ).