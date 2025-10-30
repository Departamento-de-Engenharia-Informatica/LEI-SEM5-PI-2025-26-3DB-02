using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// DTO that represents crew information for a vessel visit.
    /// </summary>
    public class CrewInformationDto
    {
        /// <summary>Captain’s full name.</summary>
        public string CaptainName { get; set; }

        /// <summary>Declared crew size (spec requires float).</summary>
        public float CrewMembersNumber { get; set; }

        /// <summary>Registered crew members.</summary>
        public List<CrewMemberDto> CrewMembers { get; set; } = new();

        /// <summary>Optional list of security officer names.</summary>
        public List<Name>? SecurityOfficers { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CrewInformationDto"/> class.
        /// </summary>
        /// <param name="captainName"></param>
        /// <param name="crewMembersNumber"></param>
        /// <param name="crewMembers"></param>
        /// <param name="securityOfficers"></param>
        public CrewInformationDto(
            string captainName,
            float crewMembersNumber,
            List<CrewMemberDto> crewMembers,
            List<Name>? securityOfficers = null)
        {
            CaptainName = captainName;
            CrewMembersNumber = crewMembersNumber;
            CrewMembers = crewMembers ?? new();
            SecurityOfficers = securityOfficers;
        }
    }
}