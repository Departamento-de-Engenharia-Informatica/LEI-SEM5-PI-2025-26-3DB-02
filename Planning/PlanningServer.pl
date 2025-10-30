% planning_server.pl
:- module(planning_server, [start/1, stop/0]).
:- use_module(library(http/thread_httpd)).
:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_cors)).
:- set_setting(http:cors, [*]).

:- http_handler(root('api/planning/berth-plan'), berth_plan, []).
:- http_handler(root('api/planning/resource-schedule'), resource_schedule, []).
:- http_handler(root('openapi.json'), openapi, []).
:- http_handler(root('docs'), docs, []).

start(Port) :- http_server(http_dispatch, [port(Port)]), asserta(port(Port)).
stop :- retract(port(P)), http_stop_server(P, _).

enable_cors(Req) :- cors_enable(Req, [methods([get,post,options])]).

% Handlers chamam o teu controller:
:- use_module(planning_controller).
berth_plan(Req) :- enable_cors(Req), planning_controller:post_berth_plan(Req).
resource_schedule(Req) :- enable_cors(Req), planning_controller:post_resource_schedule(Req).

% OpenAPI + Swagger UI (como nos exemplos dos zips)
openapi(_Req) :- planning_controller:openapi_spec(S), reply_json_dict(S).
docs(_Req) :- planning_controller:swagger_ui_html(HTML), format('Content-type: text/html~n~n'), write(HTML).
