:- module(storageareacontroller, [
    get_all_storage_areas/3,
    project_storage_areas_min/2,
    project_storage_areas_index/2,
    find_storage_area_by_dock_id/3,
    find_storage_area_id_by_dock_id/3
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).
:- use_module(config).

/*
 * Performs GET /api/StorageArea and returns the raw list as dicts.
 * We use json_read_dict/2 so downstream projections can use get_dict/3 directly.
 * HTTPS is enabled via tls_options/1 coming from the config module.
 */
get_all_storage_areas(BaseApi, AuthToken, Areas) :-
    format(string(UrlStr), "~w/api/StorageArea", [BaseApi]),
    atom_string(Url, UrlStr),

    config:tls_options(TlsOpts),
    Common0 = [
        request_header('Accept'='application/json'),
        timeout(30)
    ],
    append(TlsOpts, Common0, BaseOptions),
    ( AuthToken \== "" ->
        Options = [request_header('Authorization'=AuthToken) | BaseOptions]
    ;   Options = BaseOptions
    ),

    setup_call_cleanup(
        http_open(Url, In, Options),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( is_list(Raw) -> Areas = Raw ; Areas = [] ).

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

/*
 * find_storage_area_by_dock_id(+RawAreas, +DockId, -Area)
 *
 * Finds the storage area that contains a dock with the given DockId.
 * - RawAreas is a list of storage area dicts.
 * - Each area has a field `docks` with a list of dock dicts.
 * - Each dock has an `id` field.
 *
 * Succeeds with Area unified to the first storage area whose dock list
 * contains a dock with the matching DockId.
 */
find_storage_area_by_dock_id(RawAreas, DockId, Area) :-
    member(Area, RawAreas),
    get_dict(docks, Area, Docks),
    member(D, Docks),
    get_dict(id, D, DockId), !.

/*
 * find_storage_area_id_by_dock_id(+RawAreas, +DockId, -StorageId)
 *
 * Finds the ID of the storage area that contains the given DockId.
 * A thin wrapper around find_storage_area_by_dock_id/3.
 */
find_storage_area_id_by_dock_id(RawAreas, DockId, StorageId) :-
    find_storage_area_by_dock_id(RawAreas, DockId, Area),
    get_dict(id, Area, StorageId).
