namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{

    /// <summary>
    /// Maps between OperationalStaff domain object and its DTOs.
    /// </summary>
    public static class OperationalStaffMapper
    {
        // ---------- Domain -> DTO ----------

        public static OperationalStaffDto ToDto(this OperationalStaff s)
        {
            return new OperationalStaffDto(
                s.Id,
                s.Name,
                s.Email,
                s.PhoneNumber,
                s.Active,
                s.Availability,
                s.Qualifications,   // IEnumerable<Qualification>
                s.Shifts,           // IEnumerable<Shift>
                s.UnavailabilityWindows // IEnumerable<UnavailabilityWindow>
            );
        }

        public static List<OperationalStaffDto> ToDtoList(this IEnumerable<OperationalStaff> list)
            => list.Select(ToDto).ToList();

        // ---------- DTOs -> Domain (creation) ----------

        public static OperationalStaff ToDomain(this CreatingOperationalStaffDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            return new OperationalStaff(
                dto.Id,
                dto.Name,
                dto.PhoneNumber,
                dto.Email,
                active: true,
                availability: dto.Availability
            );
        }
    }

}