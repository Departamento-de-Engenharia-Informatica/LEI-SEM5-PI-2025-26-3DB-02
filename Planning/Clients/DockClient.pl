% clients/dock_client.pl
:- module(dock_client, [allowed_for_type/2, all_docks/1]).
:- use_module(library(http/http_client)).

base_url("http://localhost:5263").

allowed_for_type(VesselType, Docks) :-
  base_url(Base),
  format(string(URL), "~w/api/Dock/by-vesseltype/~w", [Base, VesselType]),
  http_get(URL, Docks, [json_object(dict)]).

all_docks(Docks) :-
  base_url(Base),
  format(string(URL), "~w/api/Dock", [Base]),
  http_get(URL, Docks, [json_object(dict)]).
