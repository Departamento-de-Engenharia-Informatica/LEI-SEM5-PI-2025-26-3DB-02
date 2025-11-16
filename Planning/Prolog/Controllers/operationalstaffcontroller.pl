:- module(operationalstaffcontroller, [
    get_all_staffs/3,
    get_staff_by_id/4,
    search_staff/6,
    project_staff_min/2,
    project_staff_index/2,
    get_qualifications_for_staff/4,
    staff_has_any_qualification/2,
    staff_is_active_and_available/1
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * GET /api/OperationalStaff
 * Returns the raw list as json([...]) terms (field order preserved).
 * HTTPS: we pass tls_options/1 from config.
 */
get_all_staffs(BaseApi, AuthToken, Staff) :-
    format(string(UrlStr), "~w/api/OperationalStaff", [BaseApi]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Staff, [json_object(term)]),
        close(In)
    ),
    ( is_list(Staff) -> true ; Staff = [] ).

/*
 * GET /api/OperationalStaff/{id}
 * Id is URL-encoded in a simple way (spaces -> %20).
 */
get_staff_by_id(BaseApi, AuthToken, Id, StaffOne) :-
    url_encode_(Id, IdEnc),
    format(string(UrlStr), "~w/api/OperationalStaff/~w", [BaseApi, IdEnc]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, StaffOne, [json_object(term)]),
        close(In)
    ).

/*
 * GET /api/OperationalStaff/search?name=...&active=...&qualificationId=...
 * Only sends parameters that have a non-empty value.
 * Backend requires Role.LogisticsOperator for this endpoint.
 */
search_staff(BaseApi, AuthToken, NameOpt, ActiveOpt, QualIdOpt, Staff) :-
    query_params_([name-NameOpt, active-ActiveOpt, qualificationId-QualIdOpt], QS),
    format(string(UrlStr), "~w/api/OperationalStaff/search~w", [BaseApi, QS]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Staff, [json_object(term)]),
        close(In)
    ),
    ( is_list(Staff) -> true ; Staff = [] ).

/*
 * Minimum projection: [{id, name, availability}]
 * Works whether Raw is json([...]) terms or dicts (we convert).
 */
project_staff_min(Raw, Out) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        _{ id: Id, name: Name, availability: Avail },
        ( member(S, Dicts),
          safe_staff_id(S, Id),
          safe_staff_name(S, Name),
          safe_staff_availability(S, Avail)
        ),
        Out
    ).

/*
 * Index Id -> Name for quick lookups.
 */
project_staff_index(Raw, IndexDict) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        Id-Name,
        ( member(S, Dicts),
          safe_staff_id(S, Id),
          safe_staff_name(S, Name)
        ),
        Pairs
    ),
    dict_pairs(IndexDict, _, Pairs).

/* ---------- HTTP / URL helpers ---------- */

base_headers(AuthToken, Headers) :-
    Common = [request_header('Accept'='application/json'), timeout(30)],
    ( AuthToken \== "" ->
        Headers = [request_header('Authorization'=AuthToken) | Common]
    ;   Headers = Common
    ).

% Basic encoding: replaces spaces with %20 (sufficient for common values)
url_encode_(S0, S) :-
    ( string(S0) -> S1 = S0 ; term_string(S0, S1) ),
    split_string(S1, " ", "", Parts),
    atomics_to_string(Parts, "%20", S).

% Build query string including only present parameters
query_params_(Pairs, QS) :-
    include(has_value_, Pairs, Filled),
    ( Filled == [] ->
        QS = ""
    ; maplist(kv_to_qs_, Filled, Parts),
      atomics_to_string(Parts, "&", Joined),
      format(string(QS), "?~w", [Joined])
    ).

has_value_(_-V) :- nonvar(V), V \== "", V \== @(null).

kv_to_qs_(K-V, S) :-
    url_encode_(V, Enc),
    ( K == active ->
        ( V == true -> Enc2 = "true"
        ; V == false -> Enc2 = "false"
        ; Enc2 = Enc )
    ; Enc2 = Enc
    ),
    format(string(S), "~w=~w", [K, Enc2]).

/* ---------- Conversions json([...]) <-> dict ---------- */

json_term_to_dict(json(Pairs), Dict) :-
    maplist(kv_convert_, Pairs, KVs),
    dict_pairs(Dict, _, KVs).
json_term_to_dict(List, Conv) :-
    is_list(List), !, maplist(json_term_to_dict, List, Conv).
json_term_to_dict(Value, Value).

kv_convert_(Key=Val0, Key-Val) :-
    json_term_to_dict(Val0, Val).

/* ---------- tolerant extractors ---------- */

safe_staff_id(D, Id) :-
    ( get_dict(id, D, Id0)
    ; get_dict(staffId, D, Id0)
    ),
    ( string(Id0) -> Id = Id0
    ; atom(Id0)   -> atom_string(Id0, Id)
    ; number(Id0) -> number_string(Id0, Id)
    ; Id = ""
    ).

% Full name: accepts string or dict {firstName,lastName} / {entityID,...}
safe_staff_name(D, Name) :-
    ( get_dict(name, D, N) -> true ; N = "" ),
    ( string(N) -> Name = N
    ; is_dict(N) ->
        ( ( get_dict(firstName, N, F) -> true ; F = "" ),
          ( get_dict(lastName,  N, L) -> true ; L = "" ),
          ( F \== "", L \== "" ->
              format(string(Name), "~w ~w", [F, L])
          ; get_dict(entityID, N, EID) ->
              to_string_(EID, Name)
          ; to_string_(F, Name) )
        )
    ; atom(N)   -> atom_string(N, Name)
    ; number(N) -> number_string(N, Name)
    ; Name = ""
    ).

% Availability if present; empty string otherwise (stable shape)
safe_staff_availability(D, Avail) :-
    ( get_dict(availability, D, A) -> true ; A = "" ),
    to_string_(A, Avail).

to_string_(S, S) :- string(S), !.
to_string_(A, S) :- atom(A),   !, atom_string(A, S).
to_string_(N, S) :- number(N), !, number_string(N, S).
to_string_(_, "").

/*
 * HTTP GET /api/OperationalStaff/{staffId}
 * Returns the qualifications for a given staff member.
 */
get_qualifications_for_staff(BaseApi, AuthToken, StaffId, Qualifications) :-
    format(string(UrlStr), "~w/api/OperationalStaff/~w", [BaseApi, StaffId]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( get_dict(qualifications, Raw, Qualifications) -> 
        true
    ; 
        Qualifications = []  % Return empty list if no qualifications found
    ).

/* ------------------------------------------------------------------
 * Staff utilities: ID extraction, normalization, and qualification checks
 * ------------------------------------------------------------------ */

%% staff_json_to_id(+JsonId, -Id:string) is det.
%
%  Extracts a staff identifier from a JSON term.
%  The backend sends "id" as a JSON object like:
%    {"entityID":"0000000001"}
%
%  This predicate accepts either:
%    - json(Pairs) : converts to a dict and reads Dict.entityID
%    - Atomic Id   : already a plain ID, returned as-is
%
staff_json_to_id(json(Pairs), Id) :-
    dict_create(Dict, _, Pairs),
    get_dict(entityID, Dict, Id).
staff_json_to_id(Id, Id) :-
    atomic(Id).

%% normalize_staff_list(+RawStaff:list, -Normalized:list) is det.
%
%  Converts a list of raw JSON terms (json([...]) or mixed)
%  into a list of plain Prolog dicts. This makes later
%  processing much easier and uniform.
%
normalize_staff_list([], []).
normalize_staff_list([S0|Ss], [S|Rest]) :-
    json_term_to_dict(S0, S),
    normalize_staff_list(Ss, Rest).

%% json_to_dict(+JsonTerm, -DictOrValue) is det.
%
%  Helper to convert:
%    - json(Pairs) → Dict
%    - Any other term → returned unchanged
%
%  Used mainly to normalize qualification JSON objects.
%
json_to_dict(json(Pairs), Dict) :-
    dict_create(Dict, _, Pairs).
json_to_dict(X, X).

%% qual_dicts_from_raw(+RawQuals:list, -Quals:list) is det.
%
%  Converts a list of raw qualification JSON terms to
%  a list of Prolog dicts. If the list is empty, it
%  simply returns [].
%
qual_dicts_from_raw([], []).
qual_dicts_from_raw([Q0|Qs], [Q|Rest]) :-
    json_to_dict(Q0, Q),
    qual_dicts_from_raw(Qs, Rest).

%% id_string(+AnyId, -IdString:string) is det.
%
%  Normalizes any kind of identifier (string, atom, number,
%  or arbitrary term) into a string representation.
%
%  This is useful when comparing IDs that might arrive
%  in different Prolog types.
%
id_string(IdAny, S) :-
    (   string(IdAny) -> S = IdAny
    ;   atom(IdAny)   -> atom_string(IdAny, S)
    ;   number(IdAny) -> number_string(IdAny, S)
    ;   term_string(IdAny, S)
    ).

%% staff_is_active_and_available(+Staff:dict) is semidet.
%
%  True if:
%    - Staff.active is logically true
%    - Staff.availability is "Active"
%
%  Handles several possible representations of "true"
%  (atom, @(true), string) to be robust against JSON parsing
%  differences.
%
staff_is_active_and_available(Staff) :-
    % 1) "active" field must be logically true
    get_dict(active, Staff, ActiveVal),
    (   ActiveVal == true        % plain atom true
    ;   ActiveVal == @(true)     % wrapped @(true)
    ;   ActiveVal == "true"      % string "true"
    ),

    % 2) "availability" must be "Active"
    get_dict(availability, Staff, AvVal),
    (   AvVal == 'Active'        % atom 'Active'
    ;   AvVal == "Active"        % string "Active"
    ).

%% staff_has_any_qualification(+Staff:dict, +RequiredQuals:list) is semidet.
%
%  True if the given Staff has at least one qualification whose
%  ID appears in RequiredQuals.
%
%  - Staff is a dict that may contain the key "qualifications"
%    with a list of qualification dicts: _{id: Id, description: ...}
%  - RequiredQuals is a list of qualification dicts in the same shape.
%
%  Steps:
%    1) Extract the IDs from RequiredQuals and normalize them to strings.
%    2) Extract the IDs from Staff.qualifications and normalize them.
%    3) Succeeds if ANY staff qualification ID appears in the required set.
%       Uses `once/1` to prevent duplicates and keep it deterministic.
%
staff_has_any_qualification(Staff, RequiredQuals) :-
    (   get_dict(qualifications, Staff, StaffQuals0)
    ->  StaffQuals = StaffQuals0
    ;   StaffQuals = []
    ),

    % Build list of required qualification IDs as strings
    findall(ReqIdStr,
        ( member(RQ, RequiredQuals),
          get_dict(id, RQ, RId),
          id_string(RId, ReqIdStr)
        ),
        RequiredIds),
    RequiredIds \== [],

    % True if ANY staff qualification ID is in RequiredIds (only once)
    once((
        member(SQ, StaffQuals),
        get_dict(id, SQ, SQId),
        id_string(SQId, SQIdStr),
        memberchk(SQIdStr, RequiredIds)
    )).
