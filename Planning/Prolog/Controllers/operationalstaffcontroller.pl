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
:- use_module(config).

/*
 * GET /api/OperationalStaff
 * Returns the raw list as json([...]) terms (field order preserved).
 * HTTPS handled via ssl(SslOpts) in base_headers/2.
 */
get_all_staffs(BaseApi, AuthToken, Staff) :-
    format(string(UrlStr), "~w/api/OperationalStaff", [BaseApi]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Options),
    setup_call_cleanup(
        http_open(Url, In, Options),
        json_read(In, Staff, [json_object(term)]),
        close(In)
    ),
    ( is_list(Staff) -> true ; Staff = [] ).

/*
 * GET /api/OperationalStaff/{id}
 * Id is URL encoded in a simple way (spaces -> %20).
 */
get_staff_by_id(BaseApi, AuthToken, Id, StaffOne) :-
    url_encode_(Id, IdEnc),
    format(string(UrlStr), "~w/api/OperationalStaff/~w", [BaseApi, IdEnc]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Options),
    setup_call_cleanup(
        http_open(Url, In, Options),
        json_read(In, StaffOne, [json_object(term)]),
        close(In)
    ).

/*
 * GET /api/OperationalStaff/search?name=...&active=...&qualificationId=...
 * Only sends parameters that have a non empty value.
 */
search_staff(BaseApi, AuthToken, NameOpt, ActiveOpt, QualIdOpt, Staff) :-
    query_params_([name-NameOpt, active-ActiveOpt, qualificationId-QualIdOpt], QS),
    format(string(UrlStr), "~w/api/OperationalStaff/search~w", [BaseApi, QS]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Options),
    setup_call_cleanup(
        http_open(Url, In, Options),
        json_read(In, Staff, [json_object(term)]),
        close(In)
    ),
    ( is_list(Staff) -> true ; Staff = [] ).

/*
 * Minimum projection: [{id, name, availability}]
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

base_headers(AuthToken, Options) :-
    config:tls_options(TlsOpts),
    Common0 = [
        request_header('Accept'='application/json'),
        timeout(30)
    ],
    append(TlsOpts, Common0, Common),
    ( AuthToken \== "" ->
        Options = [request_header('Authorization'=AuthToken) | Common]
    ;   Options = Common
    ).


% Basic encoding: replaces spaces with %20
url_encode_(S0, S) :-
    ( string(S0) -> S1 = S0 ; term_string(S0, S1) ),
    split_string(S1, " ", "", Parts),
    atomics_to_string(Parts, "%20", S).

% Build query string including only present parameters
query_params_(Pairs, QS) :-
    include(has_value_, Pairs, Filled),
    ( Filled == [] ->
        QS = ""
    ;   maplist(kv_to_qs_, Filled, Parts),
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
          ; to_string_(F, Name)
          )
        )
    ; atom(N)   -> atom_string(N, Name)
    ; number(N) -> number_string(N, Name)
    ; Name = ""
    ).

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
    base_headers(AuthToken, Options),
    setup_call_cleanup(
        http_open(Url, In, Options),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( get_dict(qualifications, Raw, Qualifications) ->
        true
    ;
        Qualifications = []
    ).

/* ------------------------------------------------------------------
 * Staff utilities
 * ------------------------------------------------------------------ */

staff_json_to_id(json(Pairs), Id) :-
    dict_create(Dict, _, Pairs),
    get_dict(entityID, Dict, Id).
staff_json_to_id(Id, Id) :-
    atomic(Id).

normalize_staff_list([], []).
normalize_staff_list([S0|Ss], [S|Rest]) :-
    json_term_to_dict(S0, S),
    normalize_staff_list(Ss, Rest).

json_to_dict(json(Pairs), Dict) :-
    dict_create(Dict, _, Pairs).
json_to_dict(X, X).

qual_dicts_from_raw([], []).
qual_dicts_from_raw([Q0|Qs], [Q|Rest]) :-
    json_to_dict(Q0, Q),
    qual_dicts_from_raw(Qs, Rest).

id_string(IdAny, S) :-
    ( string(IdAny) -> S = IdAny
    ; atom(IdAny)   -> atom_string(IdAny, S)
    ; number(IdAny) -> number_string(IdAny, S)
    ; term_string(IdAny, S)
    ).

staff_is_active_and_available(Staff) :-
    get_dict(active, Staff, ActiveVal),
    ( ActiveVal == true
    ; ActiveVal == @(true)
    ; ActiveVal == "true"
    ),
    get_dict(availability, Staff, AvVal),
    ( AvVal == 'Active'
    ; AvVal == "Active"
    ).

staff_has_any_qualification(Staff, RequiredQuals) :-
    ( get_dict(qualifications, Staff, StaffQuals0) ->
        StaffQuals = StaffQuals0
    ;   StaffQuals = []
    ),
    findall(ReqIdStr,
        ( member(RQ, RequiredQuals),
          get_dict(id, RQ, RId),
          id_string(RId, ReqIdStr)
        ),
        RequiredIds),
    RequiredIds \== [],
    once((
        member(SQ, StaffQuals),
        get_dict(id, SQ, SQId),
        id_string(SQId, SQIdStr),
        memberchk(SQIdStr, RequiredIds)
    )).
