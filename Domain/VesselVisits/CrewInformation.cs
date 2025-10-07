using System;
using System.Collections.Generic;
using System.Linq;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Crew meta information for a vessel visit.
    /// - Value Object (immutable, equality by values)
    /// - Holds captain name (string), declared crew size (float),
    ///   the list of crew members (cannot exceed declared size),
    ///   and optional security officers (Name).
    /// - The captain may or may not also appear in CrewMembers.
    /// </summary>
    public sealed class CrewInformation : ValueObject
    {
        /// <summary>
        /// Captain full name as free text.
        /// </summary>
        public string CaptainName { get; }

        /// <summary>
        /// Declared number of crew members on board (float per spec).
        /// Note: comparisons with CrewMembers.Count use the floor of this value.
        /// </summary>
        public float CrewMembersNumber { get; }

        /// <summary>
        /// Registered crew members (may include or omit the captain).
        /// Must not exceed the declared CrewMembersNumber.
        /// </summary>
        public IReadOnlyList<CrewMember> CrewMembers { get; }

        /// <summary>
        /// Optional list of registered security officers (names).
        /// Only required when cargo type is dangerous.
        /// </summary>
        public IReadOnlyList<Name> SecurityOfficers { get; }

        /// <summary>
        /// Derived integer capacity used for list-size validation.
        /// We use Math.Floor because the spec provides a float but the list is discrete.
        /// </summary>
        private int DeclaredCrewCapacity => (int)Math.Floor(CrewMembersNumber);

        /// <summary>
        /// Creates a new immutable instance with validation.
        /// </summary>
        /// <param name="captainName">Captain name as string (required, trimmed).</param>
        /// <param name="crewMembersNumber">Declared crew size (must be >= 0).</param>
        /// <param name="crewMembers">Registered crew members (count must not exceed declared size).</param>
        /// <param name="securityOfficers">Optional list of security officers (Name).</param>
        public CrewInformation(
            string captainName,
            float crewMembersNumber,
            IEnumerable<CrewMember> crewMembers,
            IEnumerable<Name>? securityOfficers = null)
        {
            // Captain name validation
            if (string.IsNullOrWhiteSpace(captainName))
                throw new ArgumentException("Captain name is required.", nameof(captainName));
            CaptainName = captainName.Trim();

            // Declared size validation
            if (crewMembersNumber < 0f)
                throw new ArgumentException("Crew members number must be >= 0.", nameof(crewMembersNumber));
            CrewMembersNumber = crewMembersNumber;

            // Members list validation
            if (crewMembers is null)
                throw new ArgumentNullException(nameof(crewMembers));
            var members = crewMembers.ToList();
            if (members.Any(m => m is null))
                throw new ArgumentException("CrewMembers cannot contain null entries.", nameof(crewMembers));

            // Enforce capacity: list size <= floor(declared)
            EnsureCrewCapacityIsValid(members);
            
            CrewMembers = members.AsReadOnly();

            // Security officers validation
            var officers = (securityOfficers ?? Enumerable.Empty<Name>()).ToList();
            if (officers.Any(n => n is null))
                throw new ArgumentException("Security officer names cannot be null.", nameof(securityOfficers));
            SecurityOfficers = officers.AsReadOnly();
        }

        /// <summary>
        /// Domain policy helper:
        /// Validates that security officers are present iff the cargo is dangerous.
        /// </summary>
        public void EnsureSecurityPolicy(bool cargoIsDangerous)
        {
            if (cargoIsDangerous && SecurityOfficers.Count == 0)
                throw new InvalidOperationException("Dangerous cargo requires at least one security officer.");
            // If not dangerous, zero officers is acceptable (no-op).
        }

        /// <summary>
        /// Ensures that the crew member list does not exceed the declared crew capacity.
        /// Throws InvalidOperationException if the rule is violated.
        /// </summary>
        /// <param name="members">The crew members list to validate.</param>
        private void EnsureCrewCapacityIsValid(IList<CrewMember> members)
        {
            if (members.Count > DeclaredCrewCapacity)
            {
                throw new InvalidOperationException(
                    $"Crew members list ({members.Count}) cannot exceed declared number ({DeclaredCrewCapacity}).");
            }
        }
        
        // ----------------- With* helpers (immutability) -----------------

        /// <summary>
        /// Returns a new instance with a different captain name.
        /// </summary>
        public CrewInformation WithCaptainName(string newCaptainName)
            => new(newCaptainName, CrewMembersNumber, CrewMembers, SecurityOfficers);

        /// <summary>
        /// Returns a new instance with a new declared crew size.
        /// Ensures current list still fits the new capacity.
        /// </summary>
        public CrewInformation WithCrewMembersNumber(float newCrewMembersNumber)
            => new(CaptainName, newCrewMembersNumber, CrewMembers, SecurityOfficers);

        /// <summary>
        /// Returns a new instance with the given members added/replaced by identity.
        /// </summary>
        public CrewInformation WithAddedMember(CrewMember newMember)
        {
            if (newMember is null) throw new ArgumentNullException(nameof(newMember));
            var list = CrewMembers.ToList();
            var idx = list.FindIndex(m => m.CitizenId == newMember.CitizenId);
            if (idx >= 0) list[idx] = newMember; else list.Add(newMember);

            return new(CaptainName, CrewMembersNumber, list, SecurityOfficers);
        }

        /// <summary>
        /// Returns a new instance without the specified member.
        /// </summary>
        public CrewInformation WithRemovedMember(CitizenId memberId)
        {
            if (memberId is null) throw new ArgumentNullException(nameof(memberId));
            var list = CrewMembers.Where(m => m.CitizenId != memberId).ToList();
            return new(CaptainName, CrewMembersNumber, list, SecurityOfficers);
        }

        /// <summary>
        /// Returns a new instance replacing the entire crew list.
        /// Ensures the new list does not exceed declared capacity.
        /// </summary>
        public CrewInformation WithReplacedCrew(IEnumerable<CrewMember> newCrew)
            => new(CaptainName, CrewMembersNumber, newCrew, SecurityOfficers);

        /// <summary>
        /// Returns a new instance replacing the security officers list.
        /// </summary>
        public CrewInformation WithSecurityOfficers(IEnumerable<Name>? officers)
            => new(CaptainName, CrewMembersNumber, CrewMembers, officers ?? Enumerable.Empty<Name>());

        // ----------------- Equality -----------------

        protected override IEnumerable<object?> GetEqualityComponents()
        {
            // Equality by values: captain name (case-insensitive), declared size,
            // each crew member identity (CitizenId) and security officer names.
            yield return CaptainName.ToLowerInvariant();
            yield return DeclaredCrewCapacity; // derived from float

            foreach (var m in CrewMembers.OrderBy(m => m.CitizenId.AsString()))
            {
                yield return m.CitizenId;
                yield return m.Name;         // optional: include these to be stricter
                yield return m.Nationality;
            }

            foreach (var o in SecurityOfficers.OrderBy(n => n.AsString()))
                yield return o;
        }

        /// <summary>
        /// String representation for a crew information.
        /// </summary>
        public override string ToString()
            => $"Captain='{CaptainName}', Declared={DeclaredCrewCapacity}, Crew={CrewMembers.Count}, Officers={SecurityOfficers.Count}";
    }
}