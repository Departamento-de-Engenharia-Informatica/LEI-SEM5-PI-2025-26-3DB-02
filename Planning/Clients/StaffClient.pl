% clients/staff_client.pl
:- module(staff_client, [search_staff/4]).
:- use_module(library(http/http_client)).
:- use_module(library(http/json)).

base_url("http://localhost:5263").  % ajusta para o teu host/porta

search_staff(QualId, From, To, Staff) :-
  format_time(atom(Fs), '%FT%TZ', From, 'UTC'),
  format_time(atom(Ts), '%FT%TZ', To,   'UTC'),
  % Nota: usas /search (já tens) e filtra-se qualificationId; if needed, adiciona from/to do lado .NET
  format(string(URL), "~w/api/OperationalStaff/search?qualificationId=~w", [Base, QualId]),
  base_url(Base),
  http_get(URL, JSON, [json_object(dict)]),
  (   is_list(JSON) -> Staff = JSON
  ;   Staff = JSON.get(data, [])
  ).
