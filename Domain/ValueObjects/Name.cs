using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a person's full name as an EntityId in DDD.
    /// - Immutable and validated.
    /// - Equality based on canonical "firstname lastname" format (lowercase, single space).
    /// </summary>
    public sealed partial class Name : EntityId
    {
        /// <summary>
        /// Regex to validate first and last names.
        /// - Must start with a letter.
        /// - Can include letters, spaces, apostrophes, commas, periods, or dashes.
        /// </summary>
        private static readonly Regex ValidNameRegex =
            MyRegex();
        
        /// <summary>
        /// Creates a new Name from first and last name.
        /// </summary>
        public Name(string firstName, string lastName)
            : base($"{firstName} {lastName}") { }
        
        /// <summary>
        /// Creates a new Name from a full name string.
        /// </summary>
        public Name(string fullName) : base(fullName) { }
        
        /// <summary>
        /// Validates and normalizes the name.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("Name is required.", nameof(text));

            var normalized = NormalizeSpaces(text.Trim());
            var parts = normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries);

            if (parts.Length < 2)
                throw new ArgumentException("Full name must include at least first and last names.", nameof(text));

            var first = parts[0];
            var last = parts[^1];

            if (!ValidNameRegex.IsMatch(first))
                throw new ArgumentException($"Invalid first name: {first}", nameof(text));

            return !ValidNameRegex.IsMatch(last) ? throw new ArgumentException($"Invalid last name: {last}", nameof(text)) :
                // Canonical value: lowercase, single space
                $"{first.ToLowerInvariant()} {last.ToLowerInvariant()}";
        }

        /// <summary>
        /// Returns the first name with capitalized first letter.
        /// </summary>
        private string FirstName
        {
            get
            {
                var (first, _) = SplitCanonical((string)ObjValue);
                return ToTitle(first);
            }
        }

        /// <summary>
        /// Returns the last name with capitalized first letter.
        /// </summary>
        private string LastName
        {
            get
            {
                var (_, last) = SplitCanonical((string)ObjValue);
                return ToTitle(last);
            }
        }

        /// <summary>
        /// Returns the canonical string value (lowercase, single space).
        /// </summary>
        public override string AsString() => (string)ObjValue;

        /// <summary>
        /// Returns the full name with capitalized first and last names.
        /// </summary>
        public override string ToString() => $"{FirstName} {LastName}";

        /// <summary>
        /// Normalizes multiple spaces into a single space.
        /// </summary>
        private static string NormalizeSpaces(string s)
        {
            var sb = new System.Text.StringBuilder(s.Length);
            var prevSpace = false;
            foreach (var ch in s)
            {
                if (char.IsWhiteSpace(ch))
                {
                    if (prevSpace) continue;
                    sb.Append(' '); prevSpace = true;
                }
                else { sb.Append(ch); prevSpace = false; }
            }
            return sb.ToString();
        }

        /// <summary>
        /// Splits the canonical value into first and last name.
        /// </summary>
        private static (string first, string last) SplitCanonical(string canonical)
        {
            var idx = canonical.LastIndexOf(' ');
            if (idx <= 0 || idx >= canonical.Length - 1) return (canonical, "");
            return (canonical[..idx], canonical[(idx + 1)..]);
        }

        /// <summary>
        /// Capitalizes the first letter of the string.
        /// </summary>
        private static string ToTitle(string s)
        {
            if (string.IsNullOrEmpty(s)) return s;
            return char.ToUpperInvariant(s[0]) + (s.Length > 1 ? s[1..] : "");
        }

        /// <summary>
        /// Compiled, case-insensitive regular expression used to validate personal or entity names.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^[\p{L}\p{M}\p{Nl}]</c> → the name must start with a letter, a combining mark, or a letter number  
        /// - <c>[\p{L}\p{M}\p{Nl} ',.\-]*</c> → may contain additional letters, accents, spaces, apostrophes, commas, periods, or hyphens  
        /// - <c>$</c> → end of string  
        ///
        /// This pattern allows accented characters (Unicode letters) and common punctuation used in names.  
        /// It is compiled and case-insensitive (<see cref="RegexOptions.IgnoreCase"/>),  
        /// using the <c>"pt-PT"</c> culture for locale-aware behavior.
        /// </remarks>
        /// <returns>A compiled regex that validates typical Portuguese or international personal names.</returns>
        [GeneratedRegex(@"^[\p{L}\p{M}\p{Nl}][\p{L}\p{M}\p{Nl} ',.\-]*$", RegexOptions.IgnoreCase | RegexOptions.Compiled, "pt-PT")]
        private static partial Regex MyRegex();
    }
}