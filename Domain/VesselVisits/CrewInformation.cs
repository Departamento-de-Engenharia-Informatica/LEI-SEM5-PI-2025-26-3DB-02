using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Represents information about a vessel's crew during a visit.
    /// This value object includes the captain, number of crew members,
    /// the full crew list, and optional security officers.
    /// </summary>
    public sealed class CrewInformation : IValueObject, IEquatable<CrewInformation>
    {
        /// <summary>
        /// Name of the vessel's captain.
        /// </summary>
        public string CaptainName { get; }

        /// <summary>
        /// Declared number of crew members on board.
        /// </summary>
        public float CrewMembersNumber { get; }

        /// <summary>
        /// List of all crew members.
        /// </summary>
        public List<CrewMember> CrewMembers { get; }

        /// <summary>
        /// List of security officers assigned to the vessel.
        /// </summary>
        public List<Name> SecurityOfficers { get; }

        /// <summary>
        /// Parameterless constructor required for ORM or serialization.
        /// </summary>
        private CrewInformation() { }

        /// <summary>
        /// Initializes a new instance of <see cref="CrewInformation"/>.
        /// </summary>
        /// <param name="captainName">The captain's name.</param>
        /// <param name="crewMembersNumber">The total number of crew members.</param>
        /// <param name="crewMembers">The list of crew members.</param>
        /// <param name="securityOfficers">Optional list of security officers.</param>
        /// <exception cref="ArgumentException">Thrown if any argument is invalid.</exception>
        /// <exception cref="ArgumentNullException">Thrown if crew list is null.</exception>
        private CrewInformation(
            string captainName,
            float crewMembersNumber,
            List<CrewMember> crewMembers,
            List<Name>? securityOfficers = null)
        {
            if (string.IsNullOrWhiteSpace(captainName))
                throw new ArgumentException("Captain name is required.", nameof(captainName));

            if (crewMembersNumber < 0f)
                throw new ArgumentException("Crew members number must be >= 0.", nameof(crewMembersNumber));

            if (crewMembers == null)
                throw new ArgumentNullException(nameof(crewMembers));

            if (crewMembers.Any(m => m == null))
                throw new ArgumentException("CrewMembers cannot contain null entries.", nameof(crewMembers));

            var officers = securityOfficers ?? new List<Name>();
            if (officers.Any(o => o == null))
                throw new ArgumentException("Security officer names cannot be null.", nameof(securityOfficers));

            CaptainName = captainName.Trim();
            CrewMembersNumber = crewMembersNumber;
            CrewMembers = new List<CrewMember>(crewMembers);
            SecurityOfficers = new List<Name>(officers);
        }

        /// <summary>
        /// Factory method to create a new <see cref="CrewInformation"/> instance.
        /// </summary>
        public static CrewInformation Create(
            string captainName,
            float crewMembersNumber,
            List<CrewMember> crewMembers,
            List<Name>? securityOfficers = null)
            => new(captainName, crewMembersNumber, crewMembers, securityOfficers);

        /// <summary>
        /// Ensures that security policy requirements are met.
        /// Throws an exception if cargo is dangerous and no security officer is assigned.
        /// </summary>
        public void EnsureSecurityPolicy(bool cargoIsDangerous)
        {
            if (cargoIsDangerous && SecurityOfficers.Count == 0)
                throw new InvalidOperationException("Dangerous cargo requires at least one security officer.");
        }

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> instance with a different captain name.
        /// </summary>
        public CrewInformation WithCaptainName(string newCaptainName)
            => new(newCaptainName, CrewMembersNumber, new List<CrewMember>(CrewMembers), new List<Name>(SecurityOfficers));

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> instance with a different crew size.
        /// </summary>
        public CrewInformation WithCrewMembersNumber(float newCrewMembersNumber)
            => new(CaptainName, newCrewMembersNumber, new List<CrewMember>(CrewMembers), new List<Name>(SecurityOfficers));

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> with one added or updated crew member.
        /// </summary>
        public CrewInformation WithAddedMember(CrewMember newMember)
        {
            ArgumentNullException.ThrowIfNull(newMember);

            var list = new List<CrewMember>(CrewMembers);
            var idx = list.FindIndex(m => m.Id == newMember.Id);
            if (idx >= 0) list[idx] = newMember;
            else list.Add(newMember);

            return new CrewInformation(CaptainName, CrewMembersNumber, list, new List<Name>(SecurityOfficers));
        }

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> without a specific crew member.
        /// </summary>
        public CrewInformation WithRemovedMember(CitizenId memberId)
        {
            ArgumentNullException.ThrowIfNull(memberId);

            var list = CrewMembers.Where(m => m.Id != memberId).ToList();
            return new CrewInformation(CaptainName, CrewMembersNumber, list, new List<Name>(SecurityOfficers));
        }

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> with a completely new crew list.
        /// </summary>
        public CrewInformation WithReplacedCrew(List<CrewMember> newCrew)
            => new(CaptainName, CrewMembersNumber, newCrew, new List<Name>(SecurityOfficers));

        /// <summary>
        /// Returns a new <see cref="CrewInformation"/> with updated security officers.
        /// </summary>
        public CrewInformation WithSecurityOfficers(List<Name>? officers)
            => new(CaptainName, CrewMembersNumber, new List<CrewMember>(CrewMembers), officers ?? new List<Name>());

        /// <summary>
        /// Returns the components used for equality comparison between two crew information objects.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return CaptainName.ToLowerInvariant();

            foreach (var m in CrewMembers.OrderBy(m => m.Id.AsString()))
            {
                yield return m.Id;
                yield return m.Name;
                yield return m.Nationality;
            }

            foreach (var o in SecurityOfficers.OrderBy(n => n.AsString()))
                yield return o;
        }

        /// <summary>
        /// Determines equality between two value objects.
        /// </summary>
        public bool Equals(IValueObject? other)
            => other is CrewInformation ci && Equals(ci);

        /// <summary>
        /// Determines equality between two <see cref="CrewInformation"/> instances.
        /// </summary>
        public bool Equals(CrewInformation? other)
        {
            if (other is null) return false;

            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                if (x is null ^ y is null) return false;
                if (x != null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Standard object equality override.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Calculates a combined hash code from equality components.
        /// </summary>
        public override int GetHashCode()
            => GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(CrewInformation? left, CrewInformation? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(CrewInformation? left, CrewInformation? right) => !Equals(left, right);

        /// <summary>
        /// Returns a string representation of the crew information.
        /// </summary>
        public override string ToString()
            => $"Captain='{CaptainName}', Crew={CrewMembers.Count}, Officers={SecurityOfficers.Count}";
    }
}