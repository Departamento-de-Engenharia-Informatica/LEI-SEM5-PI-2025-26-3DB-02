:- module(config, [
    base_url/1,
    default_auth/1,
    tls_options/1
]).

/*
 * Base URL of your API.
 * Keep HTTPS; the tls_options/1 below will handle the dev certificate.
 * base_url("http://localhost:5000") - for ISEP Server (deploy)
 */
% base_url("http://localhost:5000").
base_url("https://localhost:7096").

/*
 * Optional Authorization header value.
 * - For Bearer tokens: set to "Bearer <TOKEN>"
 * - For dev/anonymous calls: keep as the empty string ("")
 */
default_auth("").

/*
 * In development, ASP.NET uses a self-signed certificate.
 * The line below tells SWI-Prolog to ACCEPT ANY CERTIFICATE when
 * opening HTTPS connections. This prevents:
 *
 *   SSL(...) : certificate verify failed
 *
 */
tls_options([ cert_verify_hook(cert_accept_any) ]).
