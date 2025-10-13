using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a person's full name as an EntityId in DDD.
    /// Immutable but EF Core–friendly.
    /// </summary>
    public sealed partial class Name : EntityId
    {
        private static readonly Regex ValidNameRegex = MyRegex();

        // EF Core backing fields
        private string _firstName = default!;
        private string _lastName = default!;

        private Name() : base() { }
        
        [JsonConstructor]
        public Name(string firstName, string lastName)
            : base($"{firstName} {lastName}")
        {
            _firstName = firstName;
            _lastName = lastName;
        }

        public Name(string fullName) : base(fullName)
        {
            var parts = NormalizeSpaces(fullName.Trim()).Split(' ', StringSplitOptions.RemoveEmptyEntries);
            _firstName = parts[0];
            _lastName = parts.Length > 1 ? parts[^1] : "";
        }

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
            if (!ValidNameRegex.IsMatch(last))
                throw new ArgumentException($"Invalid last name: {last}", nameof(text));

            _firstName = first;
            _lastName = last;

            return $"{first.ToLowerInvariant()} {last.ToLowerInvariant()}";
        }

        // EF Core–friendly properties
        public string FirstName
        {
            get => _firstName;
            private set => _firstName = value;
        }

        public string LastName
        {
            get => _lastName;
            private set => _lastName = value;
        }

        public override string AsString() => (string)ObjValue;
        public override string ToString() => $"{ToTitle(FirstName)} {ToTitle(LastName)}";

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

        private static string ToTitle(string s)
        {
            if (string.IsNullOrEmpty(s)) return s;
            return char.ToUpperInvariant(s[0]) + (s.Length > 1 ? s[1..] : "");
        }

        [GeneratedRegex(@"^[\p{L}\p{M}\p{Nl}][\p{L}\p{M}\p{Nl} ',.\-]*$", RegexOptions.IgnoreCase | RegexOptions.Compiled, "pt-PT")]
        private static partial Regex MyRegex();
    }
}
