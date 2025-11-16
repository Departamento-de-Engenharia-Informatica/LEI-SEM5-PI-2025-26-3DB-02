:- module(resourcecontroller, [
    get_all_resources/3,
    project_resources_min/2,
    project_resources_index/2,
    get_qualifications_for_resource/4
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * Performs GET /api/Resource and returns the raw list as json([...]) terms.
 * We keep [json_object(term)] to preserve field order for printing.
 * HTTPS is handled by passing config:tls_options/1 to http_open/3.
 */
get_all_resources(BaseApi, AuthToken, Resources) :-
    format(string(UrlStr), "~w/api/Resource", [BaseApi]),
    atom_string(Url, UrlStr),
    BaseHeaders = [request_header('Accept'='application/json'), timeout(30)],
    ( AuthToken \== "" ->
        Headers = [request_header('Authorization'=AuthToken) | BaseHeaders]
    ;   Headers = BaseHeaders
    ),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Resources, [json_object(term)]),
        close(In)
    ),
    ( is_list(Resources) -> true ; Resources = [] ).

/*
 * Projects resources to a simple shape: [{id, name, resourceType}, ...].
 * Works whether input is json([...]) terms or dicts (we convert).
 */
project_resources_min(Raw, Out) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        _{ id: Id, name: Name, resourceType: Type },
        ( member(R, Dicts),
          safe_res_id(R, Id),
          safe_res_name(R, Name),
          safe_res_type(R, Type)
        ),
        Out
    ).

/*
 * Creates an index ResourceId -> Name.
 */
project_resources_index(Raw, IndexDict) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        Id-Name,
        ( member(R, Dicts),
          safe_res_id(R, Id),
          safe_res_name(R, Name)
        ),
        Pairs
    ),
    dict_pairs(IndexDict, _, Pairs).

/* ---- Conversions json([...]) <-> dict ---- */

json_term_to_dict(json(Pairs), Dict) :-
    maplist(kv_convert_, Pairs, KVs),
    dict_pairs(Dict, _, KVs).
json_term_to_dict(List, Conv) :-
    is_list(List), !, maplist(json_term_to_dict, List, Conv).
json_term_to_dict(Value, Value).

kv_convert_(Key=Val0, Key-Val) :-
    json_term_to_dict(Val0, Val).

/* ---- tolerant extractors ---- */

safe_res_id(D, Id) :-
    ( get_dict(id, D, Id0)
    ; get_dict(resourceId, D, Id0)
    ),
    ( string(Id0) -> Id = Id0
    ; atom(Id0)   -> atom_string(Id0, Id)
    ; number(Id0) -> number_string(Id0, Id)
    ).

safe_res_name(D, Name) :-
    ( get_dict(name, D, N), N \== @(null) -> true ; N = "" ),
    ( string(N) -> Name = N
    ; atom(N)   -> atom_string(N, Name)
    ; number(N) -> number_string(N, Name)
    ; Name = ""
    ).

safe_res_type(D, Type) :-
    ( get_dict(resourceType, D, T), T \== @(null) -> true ; T = "" ),
    ( string(T) -> Type = T
    ; atom(T)   -> atom_string(T, Type)
    ; number(T) -> number_string(T, Type)
    ; Type = ""
    ).

/* ---- HTTP helpers ---- */

base_headers(AuthToken, Headers) :-
    Common = [request_header('Accept'='application/json'), timeout(30)],
    ( AuthToken \== "" ->
        Headers = [request_header('Authorization'=AuthToken) | Common]
    ;   Headers = Common
    ).
    
/*
 * HTTP GET /api/Resource/{resourceId}
 * Returns the qualifications for a given resource.
 */
get_qualifications_for_resource(BaseApi, AuthToken, ResourceId, Qualifications) :-
    format(string(UrlStr), "~w/api/Resource/~w", [BaseApi, ResourceId]),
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
