:- module(vesselcontroller, [
    get_all_vessels/3,
    project_vessels_min/2,
    project_vessels_index/2
]).

:- use_module(library(http/http_open)).
:- use_module(library(http/json)).
:- use_module(library(apply)).

/*
 * Performs GET /api/Vessel and returns the raw list as dicts.
 * We use json_read_dict/2 (not json_object(term)) because downstream uses get_dict/3.
 * HTTPS is enabled by passing config:tls_options/1 to http_open/3.
 */
get_all_vessels(BaseApi, AuthToken, Vessels) :-
    format(string(UrlStr), "~w/api/Vessel", [BaseApi]),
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
        json_read_dict(In, Raw),
        close(In)
    ),
    ( is_list(Raw) -> Vessels = Raw ; Vessels = [] ).

/*
 * Projects vessels into a simplified form: [{imo, name}, ...].
 */
project_vessels_min(Raw, Out) :-
    findall(
        _{imo: IMO, name: Name},
        ( member(V, Raw),
          safe_imo(V, IMO),
          safe_name(V, Name)
        ),
        Out
    ).

/*
 * Creates an index IMO -> Name.
 */
project_vessels_index(Raw, IndexDict) :-
    findall(
        IMO-Name,
        ( member(V, Raw),
          safe_imo(V, IMO),
          safe_name(V, Name)
        ),
        Pairs
    ),
    dict_pairs(IndexDict, _, Pairs).

/* ---- tolerant extractors ---- */

safe_imo(V, IMO) :-
    get_dict(id, V, IdDict),
    get_dict(number, IdDict, IMO),
    integer(IMO).

safe_name(V, Full) :-
    ( get_dict(name, V, N) ->
        ( get_dict(firstName, N, F) -> true ; F = "" ),
        ( get_dict(lastName,  N, L) -> true ; L = "" ),
        ( F == "" -> Full = L
        ; L == "" -> Full = F
        ; format(string(Full), "~w ~w", [F, L])
        )
    ; Full = ""
    ).
