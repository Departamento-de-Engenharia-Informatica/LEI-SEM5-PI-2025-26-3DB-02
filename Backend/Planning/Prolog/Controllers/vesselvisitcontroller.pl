:- module(vesselvisitcontroller, [
    get_all_vessel_visits/3,
    get_all_vessel_visits_raw/3,
    normalize_visits_for_algo/3,
    get_dock_id_for_vessel_visit/4
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).
:- use_module(library(lists)).
:- use_module(library(date)).

/*
 * HTTP GET /api/VesselVisit/ForSchedulingAndPlanning
 * Returns the list as dicts (or [] if not a list).
 * We use json_read_dict/2 to ease field access via get_dict/3.
 */
get_all_vessel_visits(BaseApi, AuthToken, Visits) :-
    endpoint_url(BaseApi, "/api/VesselVisit/ForSchedulingAndPlanning", Url),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( is_list(Raw) -> Visits = Raw ; Visits = [] ).

/*
 * Same endpoint, but returning json([...]) terms for pretty printing.
 */
get_all_vessel_visits_raw(BaseApi, AuthToken, JsonTerms) :-
    endpoint_url(BaseApi, "/api/VesselVisit", Url),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, JsonTerms, [json_object(term)]),
        close(In)
    ),
    ( is_list(JsonTerms) -> true ; JsonTerms = [] ).

/*
 * Normalizes raw visits into dicts the algorithm expects:
 *   _{name, eta, tdep, tload, tunload}
 * - Filters out visits without ETA/ETD.
 * - Converts ISO-8601 timestamps to epoch seconds and then to relative hours.
 * - Maps vesselId (string/int) -> vessel name via NameIdx (IMO -> Name).
 */
normalize_visits_for_algo(Raw, NameIdx, Out) :-
    include(visit_has_times, Raw, WithTimes),
    maplist(try_visit_epoch(NameIdx), WithTimes, Tmp0),
    exclude(=(fail), Tmp0, Tmp),
    ( Tmp == [] ->
        Out = []
    ;   min_eta_sec(Tmp, MinEta),
        maplist(to_alg_tuple(MinEta), Tmp, Out)
    ).

/* ---------- helpers: HTTP ---------- */

endpoint_url(Base, Path, Url) :-
    format(string(S), "~w~w", [Base, Path]),
    atom_string(Url, S).

base_headers(AuthToken, Headers) :-
    Common = [request_header('Accept'='application/json'), timeout(30)],
    ( AuthToken \== "" ->
        Headers = [request_header('Authorization'=AuthToken) | Common]
    ;   Headers = Common
    ).

/* ---------- helpers: guards / conversions ---------- */

visit_has_times(V) :-
    get_dict(eta, V, ETA), nonvar(ETA), ETA \= @(null),
    get_dict(etd, V, ETD), nonvar(ETD), ETD \= @(null).

% Protect normalization against malformed entries
try_visit_epoch(NameIdx, V, E) :-
    catch(visit_epoch(NameIdx, V, E), _, E = fail).

/*
 * Internal representation:
 *   visit(Name, EtaSec, EtdSec, UnloadMin, LoadMin)
 * Name resolution prefers mapping vesselId(IMO) -> NameIdx; then falls back.
 */
visit_epoch(NameIdx, V, visit(Name, EtaS, EtdS, U, L)) :-
    % Resolve display name
    ( get_dict(vesselId, V, IMOAny),
      imo_key(IMOAny, Key),
      get_dict(Key, NameIdx, N) ->
        Name = N
    ; get_dict(id, V, IdName) ->
        Name = IdName
    ; get_dict(vesselId, V, IMO2) ->
        term_string(IMO2, Name)
    ; Name = "unknown"
    ),
    % Parse timestamps
    get_dict(eta, V, EtaIso),
    get_dict(etd, V, EtdIso),
    iso_8601_epoch_safe(EtaIso, EtaS),
    iso_8601_epoch_safe(EtdIso, EtdS),
    % Minutes (defensive defaults, clamp >= 0)
    ( get_dict(unloadingMinutes, V, U0) -> U1 = U0 ; U1 = 0 ),
    ( get_dict(loadingMinutes,   V, L0) -> L1 = L0 ; L1 = 0 ),
    ( integer(U1), U1 >= 0 -> U = U1 ; U = 0 ),
    ( integer(L1), L1 >= 0 -> L = L1 ; L = 0 ).

/* Earliest ETA (seconds) across visits */
min_eta_sec([H|T], Min) :-
    H = visit(_, EtaH, _, _, _),
    foldl(min_eta_fold, T, EtaH, Min).

min_eta_fold(visit(_, Eta, _, _, _), Acc, Next) :-
    ( Eta < Acc -> Next = Eta ; Next = Acc ).

/*
 * Build final dict required by the algorithm:
 * Relative hours since earliest ETA; minute fields rounded to hours.
 */
to_alg_tuple(MinEta, visit(Name, EtaS, EtdS, U, L), Out) :-
    ETA_H   is integer((EtaS - MinEta) / 3600),
    TDEP_H  is integer((EtdS - MinEta) / 3600),
    U_H     is integer(round(U / 60)),
    L_H     is integer(round(L / 60)),
    dict_create(Out, _, [
        name-Name,
        eta-ETA_H,
        tdep-TDEP_H,
        tload-L_H,
        tunload-U_H
    ]).

/* ---------- helpers: parsing / keys ---------- */

% Normalize vesselId (string/atom/number) to integer IMO key
imo_key(IMOAny, Key) :-
    ( integer(IMOAny) -> Key = IMOAny
    ; string(IMOAny)  -> number_string(Key, IMOAny)
    ; atom(IMOAny)    -> atom_number(IMOAny, Key)
    ; number(IMOAny)  -> Key is integer(IMOAny)
    ; Key = IMOAny
    ).

/*
 * Robust ISO 8601 -> epoch seconds.
 * - Accepts strings/atoms/terms
 * - Strips fractional seconds before 'Z' (e.g., .315087Z)
 * - Ensures trailing 'Z' (UTC) if missing
 */
iso_8601_epoch_safe(ISO0, Sec) :-
    (  number(ISO0) -> Sec = ISO0
    ;  to_string_(ISO0, S0),
       strip_fraction_(S0, S1),
       ensure_z_suffix_(S1, S2),
       parse_time(S2, iso_8601, Stamp),
       Sec is round(Stamp)
    ).

to_string_(S, S) :- string(S), !.
to_string_(A, S) :- atom(A),   !, atom_string(A, S).
to_string_(T, S) :- term_string(T, S).

% Remove ".ssssss" immediately before 'Z' if present
strip_fraction_(S0, S) :-
    ( sub_string(S0, DotPos, 1, _, "."),
      sub_string(S0, _, 1, 0, "Z"),
      sub_string(S0, 0, DotPos, _, Prefix),
      string_concat(Prefix, "Z", S)
    -> true
    ;  S = S0
    ).

% Ensure trailing Z (UTC)
ensure_z_suffix_(S0, S) :-
    ( sub_string(S0, _, 1, 0, "Z") -> S = S0 ; string_concat(S0, "Z", S) ).

/*
 * HTTP GET /api/VesselVisit/{vesselVisitId}/DockId
 * Returns the assigned dock ID for a given vessel visit ID.
 */
get_dock_id_for_vessel_visit(BaseApi, AuthToken, VesselVisitId, DockId) :-
    endpoint_url(BaseApi, "/api/VesselVisit/", BaseUrl),
    atom_concat(BaseUrl, VesselVisitId, Url),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( get_dict(assignedDockId, Raw, Dock) -> 
        DockId = Dock
    ; 
        DockId = 'Unknown'  % Return 'Unknown' if no dock is found
    ).