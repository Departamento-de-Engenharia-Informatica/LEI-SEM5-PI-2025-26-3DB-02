using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// DTO that represents a single crew member.
    /// </summary>
    public class CrewMemberDto
    {
        /// <summary>Crew member ID (CitizenId as string).</summary>
        public string CitizenId { get; set; }

        /// <summary>Full name.</summary>
        public Name Name { get; set; }

        /// <summary>Nationality (ISO code or text).</summary>
        public string Nationality { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CrewMemberDto"/> class.
        /// </summary>
        /// <param name="citizenId"></param>
        /// <param name="name"></param>
        /// <param name="nationality"></param>
        public CrewMemberDto(string citizenId, Name name, string nationality)
        {
            CitizenId = citizenId;
            Name = name;
            Nationality = nationality;
        }
    }
}