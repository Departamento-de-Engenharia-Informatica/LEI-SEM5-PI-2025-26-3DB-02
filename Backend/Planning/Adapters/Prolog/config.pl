:- module(config, [
    base_url/1,
    default_auth/1
]).

/*
 * Base URL of the backend API.
 */
base_url("https://localhost:7096").

/*
 * Optional authentication header.
 * If using Bearer token authentication, set this to:
 * "Bearer <TOKEN>"
 * Otherwise, leave it as an empty string ("").
 */
default_auth("").
