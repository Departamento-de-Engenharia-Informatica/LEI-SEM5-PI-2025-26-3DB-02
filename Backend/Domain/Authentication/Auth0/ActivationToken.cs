using System.Net;
using System.Security.Cryptography;

/// <summary>
/// Represents an activation token for user account confirmation.
/// Stores a hashed version of a raw token for secure comparison,
/// along with metadata for expiration and usage tracking.
/// </summary>
public sealed class ActivationToken
{
    /// <summary>
    /// Unique identifier for the token record.
    /// </summary>
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>
    /// ID of the user who owns this token.
    /// </summary>
    public Guid UserId { get; set; }

    /// <summary>
    /// SHA-256 hash of the raw activation token (Base64-encoded).
    /// The raw token itself is never stored for security reasons.
    /// </summary>
    public string TokenHash { get; set; } = default!;

    /// <summary>
    /// Date and time (UTC) when this token expires.
    /// </summary>
    public DateTimeOffset ExpiresAtUtc { get; set; }

    /// <summary>
    /// Timestamp (UTC) when the token was created.
    /// </summary>
    public DateTimeOffset CreatedAtUtc { get; set; }

    /// <summary>
    /// Timestamp (UTC) when the token was used, or null if it hasn't been used yet.
    /// </summary>
    public DateTimeOffset? UsedAtUtc { get; set; }

    // ----------------- Private Helper Methods -----------------

    /// <summary>
    /// Converts a byte array to a URL-safe Base64 string (Base64Url format).
    /// Trims padding and replaces unsafe characters.
    /// </summary>
    private static string ToBase64Url(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    /// <summary>
    /// Converts a URL-safe Base64 string back to a byte array.
    /// Restores padding and standard Base64 characters if needed.
    /// </summary>
    private static byte[] FromBase64Url(string s)
    {
        s = s.Replace('-', '+').Replace('_', '/');
        switch (s.Length % 4)
        {
            case 2: s += "=="; break;
            case 3: s += "="; break;
        }
        return Convert.FromBase64String(s);
    }

    // ----------------- Public API -----------------

    /// <summary>
    /// Generates a cryptographically secure raw token (URL-safe) and its SHA-256 hash (Base64).
    /// </summary>
    /// <param name="bytes">Number of random bytes to use. Default is 32 (256-bit token).</param>
    /// <returns>
    /// A tuple containing:
    /// <list type="bullet">
    /// <item><description><c>rawToken</c>: URL-safe Base64 string to send to the user.</description></item>
    /// <item><description><c>hash</c>: Base64-encoded SHA-256 hash of the token, to store in the database.</description></item>
    /// </list>
    /// </returns>
    public static (string rawToken, string hash) NewRawAndHash(int bytes = 32)
    {
        var rnd = RandomNumberGenerator.GetBytes(bytes);
        var hash = Convert.ToBase64String(SHA256.HashData(rnd));   // Hash of the BYTES
        var raw = ToBase64Url(rnd);                                // URL-safe token
        return (raw, hash);
    }

    /// <summary>
    /// Normalizes a raw token string (from URL or request) and computes its SHA-256 hash.
    /// Supports Base64 and Base64Url formats, with automatic URL decoding and padding fixes.
    /// </summary>
    /// <param name="rawToken">The token received from the client.</param>
    /// <returns>Base64-encoded SHA-256 hash of the token bytes.</returns>
    /// <exception cref="ArgumentException">Thrown if the token is null or empty.</exception>
    /// <exception cref="FormatException">Thrown if the token format is invalid.</exception>
    public static string Hash(string rawToken)
    {
        if (string.IsNullOrWhiteSpace(rawToken))
            throw new ArgumentException("Token cannot be empty.", nameof(rawToken));

        // Trim accidental quotes (e.g., copied from JSON or debugger).
        var t = rawToken.Trim().Trim('"', '\'');

        // URL decode (handles %2F, %3D, etc.).
        t = WebUtility.UrlDecode(t);

        // Common issue: '+' becomes ' ' in query/form submissions. Revert it.
        t = t.Replace(' ', '+');

        byte[] tokenBytes;
        try
        {
            // Detect Base64Url format by presence of '-' or '_'.
            if (t.Contains('-') || t.Contains('_'))
                tokenBytes = FromBase64Url(t);
            else
                tokenBytes = Convert.FromBase64String(t);
        }
        catch
        {
            // Final fallback: treat as Base64Url even if not detected above.
            try { tokenBytes = FromBase64Url(t); }
            catch { throw new FormatException("Invalid token format (not Base64 or Base64Url)."); }
        }

        var hashBytes = SHA256.HashData(tokenBytes);
        return Convert.ToBase64String(hashBytes);
    }

    /// <summary>
    /// Returns true if the token has expired.
    /// </summary>
    public bool IsExpired() => DateTimeOffset.UtcNow > ExpiresAtUtc;

    /// <summary>
    /// Returns true if the token has already been used.
    /// </summary>
    public bool IsUsed() => UsedAtUtc.HasValue;

    /// <summary>
    /// Marks the token as used by stamping the current UTC time.
    /// </summary>
    public void MarkUsedNow() => UsedAtUtc = DateTimeOffset.UtcNow;
}
