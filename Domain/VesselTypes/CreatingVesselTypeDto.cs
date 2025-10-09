using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    public class CreatingVesselTypeDto
    {
        public string FirstName { get; }
        public string LastName { get; }
        public string Description { get; }
        
        public float Length { get; }
        
        public float Width { get; }
        
        public float Height { get; }
        public int MaxCapacity { get; }

        public CreatingVesselTypeDto(string firstName, string lastName, string description, float length, float width, float height, int maxCapacity)
        {
            if (string.IsNullOrWhiteSpace(firstName))
                throw new ArgumentNullException(nameof(firstName));
            if (string.IsNullOrWhiteSpace(lastName))
                throw new ArgumentNullException(nameof(lastName));

            FirstName = firstName;
            LastName = lastName;
            Description = description;
            Length = length;
            Width = width;
            Height = height;
            MaxCapacity = maxCapacity;
        }
    }
}