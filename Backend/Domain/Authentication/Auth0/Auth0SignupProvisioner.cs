using APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0;
using Microsoft.Extensions.Options;

/// <summary>
/// Provides a lightweight Auth0 integration that performs **signup only**
/// (no Management API, no role assignment).
/// <br/>
/// This provisioner calls <c>/dbconnections/signup</c>, which is the
/// public, client-side signup endpoint used by Auth0 Database Connections.
/// </summary>
/// <remarks>
/// ✔ Does **not** require a Machine-to-Machine (M2M) application or management token.<br/>
/// ✔ Suitable when the backend owns user records and Auth0 is used only for login.<br/>
/// ✖ Cannot assign Auth0 Roles or metadata (requires Management API).<br/>
/// </remarks>
public sealed class Auth0SignupProvisioner : IAuth0Provisioner
{
    private readonly HttpClient _http;
    private readonly string _authority;
    private readonly string _clientId;
    private readonly string _connection;

    /// <summary>
    /// Creates a new <see cref="Auth0SignupProvisioner"/> instance.
    /// </summary>
    /// <param name="http">Injected <see cref="HttpClient"/> configured by DI.</param>
    /// <param name="opt">Bound <see cref="Auth0Options"/> containing Authority, ClientId, and Connection.</param>
    /// <exception cref="ArgumentNullException">Thrown if <paramref name="http"/> or options are null.</exception>
    /// <exception cref="ArgumentException">Thrown if Authority or ClientId are invalid.</exception>
    public Auth0SignupProvisioner(HttpClient http, IOptions<Auth0Options> opt)
    {
        _http = http ?? throw new ArgumentNullException(nameof(http));
        var o = opt.Value ?? throw new ArgumentNullException(nameof(opt));

        if (!Uri.TryCreate(o.Authority, UriKind.Absolute, out _))
            throw new ArgumentException($"Invalid Authority: '{o.Authority}'");

        _authority  = o.Authority.TrimEnd('/');
        _clientId   = o.ClientId ?? throw new ArgumentException("OIDC.ClientId is required");
        _connection = string.IsNullOrWhiteSpace(o.Connection)
            ? "Username-Password-Authentication"
            : o.Connection.Trim();
    }

    /// <summary>
    /// Attempts to create a user in Auth0 using the “Database Connection” signup endpoint.
    /// </summary>
    /// <param name="email">User email. Must be unique in Auth0.</param>
    /// <param name="username">Optional username. Ignored if null or whitespace.</param>
    /// <param name="password">The user's password. Must satisfy Auth0 password policy.</param>
    /// <returns>
    /// <para><c>(true, null)</c> if signup succeeded.</para>
    /// <para><c>(false, errorMessage)</c> if Auth0 rejected the signup (e.g. weak password, duplicated email).</para>
    /// </returns>
    /// <remarks>
    /// This endpoint will:
    /// <list type="bullet">
    /// <item><description>Create the user in Auth0 if validation passes.</description></item>
    /// <item><description>Return HTTP 400 for validation errors (weak password, email already taken, etc.).</description></item>
    /// </list>
    /// No roles, permissions, or app_metadata are set by this method.
    /// </remarks>
    public async Task<(bool ok, string? error)> SignupUserAsync(string email, string? username, string password)
    {
        var payload = new Dictionary<string, object?>
        {
            ["client_id"]  = _clientId,
            ["email"]      = email,
            ["password"]   = password,
            ["connection"] = _connection,
            ["username"]   = string.IsNullOrWhiteSpace(username) ? null : username.Trim()
        };

        var url = $"{_authority}/dbconnections/signup";
        using var req = new HttpRequestMessage(HttpMethod.Post, url);
        req.Content = JsonContent.Create(payload);

        var res = await _http.SendAsync(req);
        var body = await res.Content.ReadAsStringAsync();

        if (!res.IsSuccessStatusCode)
            return (false, $"Auth0 signup failed: {(int)res.StatusCode} {res.StatusCode} {body}");

        return (true, null);
    }
}
