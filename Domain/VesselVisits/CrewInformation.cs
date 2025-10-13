using System;
using System.Collections.Generic;
using System.Linq;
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
        public string CaptainName { get; }
        public float CrewMembersNumber { get; }
        public List<CrewMember> CrewMembers { get; }
        public List<Name> SecurityOfficers { get; }
        
        private CrewInformation() { }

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

        public static CrewInformation Create(
            string captainName,
            float crewMembersNumber,
            List<CrewMember> crewMembers,
            List<Name>? securityOfficers = null)
            => new(captainName, crewMembersNumber, crewMembers, securityOfficers);

        public void EnsureSecurityPolicy(bool cargoIsDangerous)
        {
            if (cargoIsDangerous && SecurityOfficers.Count == 0)
                throw new InvalidOperationException("Dangerous cargo requires at least one security officer.");
        }

        public CrewInformation WithCaptainName(string newCaptainName)
            => new(newCaptainName, CrewMembersNumber, new List<CrewMember>(CrewMembers), new List<Name>(SecurityOfficers));

        public CrewInformation WithCrewMembersNumber(float newCrewMembersNumber)
            => new(CaptainName, newCrewMembersNumber, new List<CrewMember>(CrewMembers), new List<Name>(SecurityOfficers));

        public CrewInformation WithAddedMember(CrewMember newMember)
        {
            ArgumentNullException.ThrowIfNull(newMember);

            var list = new List<CrewMember>(CrewMembers);
            var idx = list.FindIndex(m => m.Id == newMember.Id);
            if (idx >= 0) list[idx] = newMember;
            else list.Add(newMember);

            return new CrewInformation(CaptainName, CrewMembersNumber, list, new List<Name>(SecurityOfficers));
        }

        public CrewInformation WithRemovedMember(CitizenId memberId)
        {
            ArgumentNullException.ThrowIfNull(memberId);

            var list = CrewMembers.Where(m => m.Id != memberId).ToList();
            return new CrewInformation(CaptainName, CrewMembersNumber, list, new List<Name>(SecurityOfficers));
        }

        public CrewInformation WithReplacedCrew(List<CrewMember> newCrew)
            => new(CaptainName, CrewMembersNumber, newCrew, new List<Name>(SecurityOfficers));

        public CrewInformation WithSecurityOfficers(List<Name>? officers)
            => new(CaptainName, CrewMembersNumber, new List<CrewMember>(CrewMembers), officers ?? new List<Name>());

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

        public bool Equals(IValueObject? other)
            => other is CrewInformation ci && Equals(ci);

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

        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        public override int GetHashCode()
            => GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        public static bool operator ==(CrewInformation? left, CrewInformation? right) => Equals(left, right);
        public static bool operator !=(CrewInformation? left, CrewInformation? right) => !Equals(left, right);

        public override string ToString()
            => $"Captain='{CaptainName}', Crew={CrewMembers.Count}, Officers={SecurityOfficers.Count}";
    }
}
