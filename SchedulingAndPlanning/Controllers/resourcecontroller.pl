:- module(resourcecontroller, [
    get_all_resources/3,

    project_resources_min/2,
    project_resources_index/2
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * Performs GET to /api/Resource and returns the raw list (json([...]) terms).
 * Using json_object(term) preserves original field order for printing.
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
        http_open(Url, In, Headers),
        json_read(In, Resources, [json_object(term)]),
        close(In)
    ),
    ( is_list(Resources) -> true ; Resources = [] ).

/*
 * Projects resources into a simplified form: [{id, name, resourceType}, ...].
 * Works whether input is json([...]) terms or dicts.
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
 * Creates a dict mapping ResourceId -> Name.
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

/* ---- Helpers ---- */

% Converts json([...]) -> dicts (recursive), so you can use get_dict/3
json_term_to_dict(json(Pairs), Dict) :-
    maplist(kv_convert_, Pairs, KVs),
    dict_pairs(Dict, _, KVs).
json_term_to_dict(List, Conv) :-
    is_list(List), !, maplist(json_term_to_dict, List, Conv).
json_term_to_dict(Value, Value).

kv_convert_(Key=Val0, Key-Val) :-
    json_term_to_dict(Val0, Val).

% Extract Id; accepts string/atom/number
safe_res_id(D, Id) :-
    ( get_dict(id, D, Id0)
    ; get_dict(resourceId, D, Id0)
    ),
    ( string(Id0) -> Id = Id0
    ; atom(Id0)   -> atom_string(Id0, Id)
    ; number(Id0) -> number_string(Id0, Id)
    ).

% Extract Name; attempts name (string) directly
safe_res_name(D, Name) :-
    ( get_dict(name, D, N), N \== @(null) -> true ; N = "" ),
    ( string(N) -> Name = N
    ; atom(N)   -> atom_string(N, Name)
    ; number(N) -> number_string(N, Name)
    ; Name = ""
    ).

% Extract ResourceType; return "" if missing
safe_res_type(D, Type) :-
    ( get_dict(resourceType, D, T), T \== @(null) -> true ; T = "" ),
    ( string(T) -> Type = T
    ; atom(T)   -> atom_string(T, Type)
    ; number(T) -> number_string(T, Type)
    ; Type = ""
    ).
