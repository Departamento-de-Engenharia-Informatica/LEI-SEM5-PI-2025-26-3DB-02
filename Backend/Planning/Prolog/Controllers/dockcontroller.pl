:- module(dockcontroller, [
    get_all_docks/3,
    get_docks_by_name/4,
    get_docks_by_vessel_type/4,
    get_docks_by_location/5,
    project_docks_min/2,
    project_docks_index/2,
    get_resources_for_dock/4
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * Performs GET /api/Dock and returns the raw list as json([...]) terms.
 * We use [json_object(term)] to preserve original field order for pretty printing.
 * HTTPS is enabled by passing config:tls_options/1 into http_open/3.
 */
get_all_docks(BaseApi, AuthToken, Docks) :-
    format(string(UrlStr), "~w/api/Dock", [BaseApi]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        % Setup: prepare TLS and open HTTPS stream
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        % Goal: read JSON preserving terms
        json_read(In, Docks, [json_object(term)]),
        % Cleanup: close stream
        close(In)
    ),
    ( is_list(Docks) -> true ; Docks = [] ).

/*
 * GET /api/Dock/by-name/{name}
 * Name is URL-encoded in a simplified way (spaces -> %20).
 */
get_docks_by_name(BaseApi, AuthToken, Name, Docks) :-
    url_encode_(Name, NameEnc),
    format(string(UrlStr), "~w/api/Dock/by-name/~w", [BaseApi, NameEnc]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Docks, [json_object(term)]),
        close(In)
    ),
    ( is_list(Docks) -> true ; Docks = [] ).

/*
 * GET /api/Dock/by-vesseltype/{vesselTypeName}
 */
get_docks_by_vessel_type(BaseApi, AuthToken, VesselTypeName, Docks) :-
    url_encode_(VesselTypeName, TypeEnc),
    format(string(UrlStr), "~w/api/Dock/by-vesseltype/~w", [BaseApi, TypeEnc]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Docks, [json_object(term)]),
        close(In)
    ),
    ( is_list(Docks) -> true ; Docks = [] ).

/*
 * GET /api/Dock/by-location?terminal=...&berth=...
 * If berth is "", we still send it (backend handles it).
 */
get_docks_by_location(BaseApi, AuthToken, Terminal, Berth, Docks) :-
    url_encode_(Terminal, TEnc),
    url_encode_(Berth, BEnc),
    format(string(UrlStr), "~w/api/Dock/by-location?terminal=~w&berth=~w",
           [BaseApi, TEnc, BEnc]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read(In, Docks, [json_object(term)]),
        close(In)
    ),
    ( is_list(Docks) -> true ; Docks = [] ).

/*
 * Projects docks into a simplified form: [{id, name}, ...].
 * Works whether Raw is json([...]) terms or dicts (we convert).
 */
project_docks_min(Raw, Out) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        _{id: Id, name: Name},
        ( member(D, Dicts),
          safe_dock_id(D, Id),
          safe_dock_name(D, Name)
        ),
        Out
    ).

/*
 * Creates a dict mapping DockId -> Name for quick indexing.
 */
project_docks_index(Raw, IndexDict) :-
    json_term_to_dict(Raw, Dicts),
    findall(
        Id-Name,
        ( member(D, Dicts),
          safe_dock_id(D, Id),
          safe_dock_name(D, Name)
        ),
        Pairs
    ),
    dict_pairs(IndexDict, _, Pairs).

/* ---- HTTP helpers ---- */

base_headers(AuthToken, Headers) :-
    Common = [request_header('Accept'='application/json'), timeout(30)],
    ( AuthToken \== "" ->
        Headers = [request_header('Authorization'=AuthToken) | Common]
    ;   Headers = Common
    ).

% Simple URL encoding: spaces -> %20 (sufficient for common names).
url_encode_(S0, S) :-
    ( string(S0) -> true ; term_string(S0, S1), !, S0 = S1 ),
    split_string(S0, " ", "", Parts),
    atomics_to_string(Parts, "%20", S).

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

safe_dock_id(D, Id) :-
    ( get_dict(id, D, Id0)
    ; get_dict(dockId, D, Id0)
    ),
    ( string(Id0) -> Id = Id0
    ; atom(Id0)   -> atom_string(Id0, Id)
    ; number(Id0) -> number_string(Id0, Id)
    ).

safe_dock_name(D, Name) :-
    ( get_dict(name, D, N),
      ( string(N) -> Name = N
      ; is_dict(N) ->
            ( (get_dict(firstName, N, F) -> true ; F = ""),
              (get_dict(lastName,  N, L) -> true ; L = ""),
              ( (F \== "", L \== "") -> format(string(Name), "~w ~w", [F, L])
              ; get_dict(entityID, N, EID) -> to_string_(EID, Name)
              ; to_string_(F, Name0), Name = Name0)
            )
      ; to_string_(N, Name)
      )
    ; Name = ""
    ).

to_string_(S, S) :- string(S), !.
to_string_(A, S) :- atom(A),   !, atom_string(A, S).
to_string_(N, S) :- number(N), !, number_string(N, S).
to_string_(_, "").

/*
 * HTTP GET /api/Dock/{dockId}/resources
 * Returns the list of resources for a given dock ID.
 */
get_resources_for_dock(BaseApi, AuthToken, DockId, Resources) :-
    format(string(UrlStr), "~w/api/Dock/~w", [BaseApi, DockId]),
    atom_string(Url, UrlStr),
    base_headers(AuthToken, Headers),
    setup_call_cleanup(
        ( config:tls_options(TLSOpts),
          http_open(Url, In, [tls_options(TLSOpts) | Headers])
        ),
        json_read_dict(In, Raw),
        close(In)
    ),
    ( get_dict(resources, Raw, Resources) -> 
        true
    ; 
        Resources = []  % Return empty list if no resources found
    ).
