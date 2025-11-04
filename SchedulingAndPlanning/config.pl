:- module(config, [
    base_url/1,
    default_auth/1
]).

/*
 * Base URL of the backend API.
 */
base_url("http://localhost:5263").

/*
 * Optional authentication header.
 * If using Bearer token authentication, set this to:
 * "Bearer <TOKEN>"
 * Otherwise, leave it as an empty string ("").
 */
default_auth("").
