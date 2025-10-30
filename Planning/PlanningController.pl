% planning_controller.pl
:- module(planning_controller, [
  post_berth_plan/1, post_resource_schedule/1,
  openapi_spec/1, swagger_ui_html/1
]).
:- use_module(library(http/http_json)).
:- use_module(planning_service).

post_berth_plan(Req) :-
  http_read_json_dict(Req, In),
  From = In.get(from), To = In.get(to),
  Visits = In.get(visits, []),      % opcional: passar pedidos já filtrados
  planning_service:compute_berth_plan(From, To, Visits, Result),
  reply_json_dict(Result).

post_resource_schedule(Req) :-
  http_read_json_dict(Req, In),
  Jobs = In.get(jobs, []),
  planning_service:compute_resource_schedule(Jobs, Result),
  reply_json_dict(Result).

openapi_spec(_{openapi:"3.0.3", info:_{title:"Planning API", version:"1.0.0"},
  paths: _{
    "/api/planning/berth-plan": _{ post: _{summary:"Compute berth plan", responses: _{ "200": _{description:"OK"} } } },
    "/api/planning/resource-schedule": _{ post: _{summary:"Compute resource schedule", responses: _{ "200": _{description:"OK"} } } }
  }
}).

swagger_ui_html(HTML) :-
  atomic_list_concat([
    '<!doctype html><html><head><meta charset="utf-8">',
    '<link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist/swagger-ui.css"></head><body>',
    '<div id="swagger-ui"></div>',
    '<script src="https://unpkg.com/swagger-ui-dist/swagger-ui-bundle.js"></script>',
    '<script>window.ui=SwaggerUIBundle({url:"/openapi.json",dom_id:"#swagger-ui"});</script>',
    '</body></html>'
  ], HTML).
