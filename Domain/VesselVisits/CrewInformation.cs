using System.Collections.ObjectModel;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Represents crew information for a vessel visit.
    /// - Value Object (immutable, equality by value)
    /// - Contains captain name, declared crew size, crew list, and optional security officers
    /// </summary>
    public sealed class CrewInformation : IValueObject, IEquatable<CrewInformation>
    {
        /// <summary>
        /// Captain’s full name.
        /// </summary>
        private string CaptainName { get; }

        /// <summary>
        /// Declared crew size (as float, per specification).
        /// </summary>
        private float CrewMembersNumber { get; }

        /// <summary>
        /// Registered crew members.
        /// </summary>
        private ReadOnlyCollection<CrewMember> CrewMembers { get; }

        /// <summary>
        /// Optional list of security officers.
        /// </summary>
        private ReadOnlyCollection<Name> SecurityOfficers { get; }

        /// <summary>
        /// Integer capacity derived from the declared crew number.
        /// </summary>
        private int DeclaredCrewCapacity => (int)Math.Floor(CrewMembersNumber);

        /// <summary>
        /// Creates a new CrewInformation instance with validation.
        /// </summary>
        /// <param name="captainName">Captain name (required).</param>
        /// <param name="crewMembersNumber">Declared crew size (must be ≥ 0).</param>
        /// <param name="crewMembers">Crew member list (cannot exceed declared size).</param>
        /// <param name="securityOfficers">Optional list of security officers.</param>
        /// <exception cref="ArgumentException">Thrown if invalid parameters are provided.</exception>
        private CrewInformation(
            string captainName,
            float crewMembersNumber,
            IEnumerable<CrewMember> crewMembers,
            IEnumerable<Name>? securityOfficers = null)
        {
            if (string.IsNullOrWhiteSpace(captainName))
                throw new ArgumentException("Captain name is required.", nameof(captainName));

            if (crewMembersNumber < 0f)
                throw new ArgumentException("Crew members number must be >= 0.", nameof(crewMembersNumber));

            if (crewMembers is null)
                throw new ArgumentNullException(nameof(crewMembers));

            var members = crewMembers.ToList();
            if (members.Any(m => m is null))
                throw new ArgumentException("CrewMembers cannot contain null entries.", nameof(crewMembers));

            if (members.Count > DeclaredCrewCapacity)
                throw new InvalidOperationException(
                    $"Crew members list ({members.Count}) cannot exceed declared number ({DeclaredCrewCapacity}).");

            var officers = (securityOfficers ?? Enumerable.Empty<Name>()).ToList();
            if (officers.Any(o => o is null))
                throw new ArgumentException("Security officer names cannot be null.", nameof(securityOfficers));

            CaptainName = captainName.Trim();
            CrewMembersNumber = crewMembersNumber;
            CrewMembers = members.AsReadOnly();
            SecurityOfficers = officers.AsReadOnly();
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static CrewInformation Create(
            string captainName,
            float crewMembersNumber,
            IEnumerable<CrewMember> crewMembers,
            IEnumerable<Name>? securityOfficers = null)
            => new(captainName, crewMembersNumber, crewMembers, securityOfficers);

        /// <summary>
        /// Ensures at least one security officer is assigned when the cargo is dangerous.
        /// </summary>
        public void EnsureSecurityPolicy(bool cargoIsDangerous)
        {
            if (cargoIsDangerous && SecurityOfficers.Count == 0)
                throw new InvalidOperationException("Dangerous cargo requires at least one security officer.");
        }

        /// <summary>
        /// Returns a new instance with a different captain name.
        /// </summary>
        public CrewInformation WithCaptainName(string newCaptainName)
            => new(newCaptainName, CrewMembersNumber, CrewMembers, SecurityOfficers);

        /// <summary>
        /// Returns a new instance with a new declared crew size.
        /// </summary>
        public CrewInformation WithCrewMembersNumber(float newCrewMembersNumber)
            => new(CaptainName, newCrewMembersNumber, CrewMembers, SecurityOfficers);

        /// <summary>
        /// Returns a new instance with an added or updated crew member.
        /// </summary>
        public CrewInformation WithAddedMember(CrewMember newMember)
        {
            if (newMember is null) throw new ArgumentNullException(nameof(newMember));

            var list = CrewMembers.ToList();
            var idx = list.FindIndex(m => m.Id == newMember.Id);
            if (idx >= 0) list[idx] = newMember; else list.Add(newMember);

            return new(CaptainName, CrewMembersNumber, list, SecurityOfficers);
        }

        /// <summary>
        /// Returns a new instance without a specific crew member.
        /// </summary>
        public CrewInformation WithRemovedMember(CitizenId memberId)
        {
            if (memberId is null) throw new ArgumentNullException(nameof(memberId));

            var list = CrewMembers.Where(m => m.Id != memberId).ToList();
            return new(CaptainName, CrewMembersNumber, list, SecurityOfficers);
        }

        /// <summary>
        /// Returns a new instance with a replaced crew list.
        /// </summary>
        public CrewInformation WithReplacedCrew(IEnumerable<CrewMember> newCrew)
            => new(CaptainName, CrewMembersNumber, newCrew, SecurityOfficers);

        /// <summary>
        /// Returns a new instance with updated security officers.
        /// </summary>
        public CrewInformation WithSecurityOfficers(IEnumerable<Name>? officers)
            => new(CaptainName, CrewMembersNumber, CrewMembers, officers ?? Enumerable.Empty<Name>());

        /// <summary>
        /// Defines the values used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return CaptainName.ToLowerInvariant();
            yield return DeclaredCrewCapacity;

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
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            if (other is not CrewInformation o) return false;
            return Equals(o);
        }

        /// <summary>
        /// Checks equality with another CrewInformation instance.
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
                if (x is not null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Standard equality override.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(CrewInformation? left, CrewInformation? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(CrewInformation? left, CrewInformation? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable summary of the crew information.
        /// </summary>
        public override string ToString()
            => $"Captain='{CaptainName}', Declared={DeclaredCrewCapacity}, Crew={CrewMembers.Count}, Officers={SecurityOfficers.Count}";
    }
}