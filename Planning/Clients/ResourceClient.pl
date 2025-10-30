% clients/resource_client.pl
:- module(resource_client, [all_resources/1]).
:- use_module(library(http/http_client)).

base_url("http://localhost:5263").

all_resources(Resources) :-
  base_url(Base),
  format(string(URL), "~w/api/Resource", [Base]),
  http_get(URL, Resources, [json_object(dict)]).
