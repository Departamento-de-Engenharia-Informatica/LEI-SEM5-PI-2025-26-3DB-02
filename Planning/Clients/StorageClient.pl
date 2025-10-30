% clients/storage_client.pl
:- module(storage_client, [all_storage_areas/1]).
:- use_module(library(http/http_client)).

base_url("http://localhost:5263").

all_storage_areas(Areas) :-
  base_url(Base),
  format(string(URL), "~w/api/StorageArea", [Base]),
  http_get(URL, Areas, [json_object(dict)]).
