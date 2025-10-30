% clients/vessel_client.pl
:- module(vessel_client, [get_vessel/2]).
:- use_module(library(http/http_client)).

base_url("http://localhost:5263").

get_vessel(Imo, Vessel) :-
  base_url(Base),
  format(string(URL), "~w/api/Vessel/~w", [Base, Imo]),
  http_get(URL, Vessel, [json_object(dict)]).
