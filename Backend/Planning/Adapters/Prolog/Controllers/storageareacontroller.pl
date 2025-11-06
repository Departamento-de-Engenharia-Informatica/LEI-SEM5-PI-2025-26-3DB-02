:- module(storageareacontroller, [
    get_all_storage_areas/3,
    project_storage_areas_min/2,
    project_storage_areas_index/2
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * Performs GET /api/StorageArea and returns the raw list as dicts.
 * We use json_read_dict/2 so downstream projections can use get_dict/3 directly.
 * HTTPS is enabled via tls_options/1 coming from the config module.
 */
get_all_storage_areas(BaseApi, AuthToken, Areas) :-
    format(string(UrlStr), "~w/api/StorageArea", [BaseApi]),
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
        json_read_dict(In, Areas),
        close(In)
    ),
    ( is_list(Areas) -> true ; Areas = [] ).

/*
 * Projects storage areas into a simplified form: [{id, name}, ...].
 * Tolerant to different shapes (id/name or areaId/code).
 */
project_storage_areas_min(Raw, Out) :-
    findall(
        _{id: Id, name: Name},
        ( member(A, Raw),
          safe_area_id(A, Id),
          safe_area_name(A, Name)
        ),
        Out
    ).

/*
 * Creates an index AreaId -> Name.
 */
project_storage_areas_index(Raw, IndexDict) :-
    findall(
        Id-Name,
        ( member(A, Raw),
          safe_area_id(A, Id),
          safe_area_name(A, Name)
        ),
        Pairs
    ),
    dict_pairs(IndexDict, _, Pairs).

/* ---- tolerant extractors ---- */

safe_area_id(A, Id) :-
    ( get_dict(id, A, Id0)
    ; get_dict(areaId, A, Id0)
    ),
    ( string(Id0) -> Id = Id0
    ; atom(Id0)   -> atom_string(Id0, Id)
    ; number(Id0) -> number_string(Id0, Id)
    ).

safe_area_name(A, Name) :-
    ( get_dict(name, A, N), N \== @(null) -> true
    ; get_dict(code, A, N)                -> true
    ; N = ""
    ),
    ( string(N) -> Name = N
    ; atom(N)   -> atom_string(N, Name)
    ; number(N) -> number_string(N, Name)
    ; Name = ""
    ).
