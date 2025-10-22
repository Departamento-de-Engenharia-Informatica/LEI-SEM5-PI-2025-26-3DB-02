using System;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Xunit;

namespace APBA_PortManagementAPI.Domain.Tests.Resources
{
    public class ResourceTests
    {
        // ------------------------------------------------------------
        // Ctor
        // ------------------------------------------------------------

        [Fact(DisplayName = "Creates a Resource with full data (Setup + Capacity)")]
        public void Ctor_WithFullData_CreatesInstance()
        {
            var r = new Resource(
                id: "RES-STS-1",
                name: new Name("STS", "Crane01"),
                resourceType: ResourceType.STS_Crane,
                setup: new SetupTime(15, "Power up and checks"),
                capacity: new OperationalCapacity(30, 1, null),
                availabilityType: AvailabilityType.Active,
                active: true
            );

            Assert.Equal("RES-STS-1", r.Id.AsString());
            Assert.Equal(ResourceType.STS_Crane, r.ResourceType);
            Assert.NotNull(r.Setup);
            Assert.NotNull(r.Capacity);
            Assert.True(r.Active);
            Assert.Equal(AvailabilityType.Active, r.AvailabilityType);
            Assert.Null(r.Unavailability);
        }

        [Fact(DisplayName = "Creates a Resource without optional VOs (Setup/Capacity)")]
        public void Ctor_WithoutOptionalVOs_AllowsNulls()
        {
            var r = new Resource(
                id: "RES-TRK-1",
                name: new Name("Internal", "Fleet12"), // corrigido: sem '#'
                resourceType: ResourceType.Truck,
                setup: null,
                capacity: null,
                availabilityType: AvailabilityType.Active,
                active: true
            );

            Assert.Equal("RES-TRK-1", r.Id.AsString());
            Assert.Equal(ResourceType.Truck, r.ResourceType);
            Assert.Null(r.Setup);
            Assert.Null(r.Capacity);
            Assert.Null(r.Unavailability);
        }

        [Theory(DisplayName = "Ctor: bad id (null/empty/whitespace) lança ArgumentNullException")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Ctor_BadId_Throws(string badId)
        {
            var validName = new Name("Any", "Name");
            Assert.Throws<ArgumentNullException>(() => new Resource(badId!, validName, ResourceType.Truck));
        }

        // ------------------------------------------------------------
        // Active flag
        // ------------------------------------------------------------

        [Fact(DisplayName = "Activate/Deactivate alteram o estado Active")]
        public void Activate_Deactivate_Toggle()
        {
            var r = CreateResource(initiallyActive: false);
            r.Activate();
            Assert.True(r.Active);
            r.Deactivate();
            Assert.False(r.Active);
        }

        // ------------------------------------------------------------
        // Name / Type
        // ------------------------------------------------------------

        [Fact(DisplayName = "UpdateName substitui o VO Name")]
        public void UpdateName_Updates()
        {
            var r = CreateResource();
            var newName = new Name("Terminal", "Tractor03");
            r.UpdateName(newName);
            Assert.Same(newName, r.Name);
        }

        [Fact(DisplayName = "UpdateName com null lança ArgumentNullException")]
        public void UpdateName_Null_Throws()
        {
            var r = CreateResource();
            Assert.Throws<ArgumentNullException>(() => r.UpdateName(null!));
        }

        [Fact(DisplayName = "ChangeType altera o ResourceType")]
        public void ChangeType_Updates()
        {
            var r = CreateResource(type: ResourceType.Truck);
            r.ChangeType(ResourceType.Yard_Crane);
            Assert.Equal(ResourceType.Yard_Crane, r.ResourceType);
        }

        // ------------------------------------------------------------
        // Setup / Capacity
        // ------------------------------------------------------------

        [Fact(DisplayName = "PutSetup aceita null ou VO válido")]
        public void PutSetup_SetsOrClears()
        {
            var r = CreateResource();
            r.PutSetup(new SetupTime(10, "Warmup"));
            Assert.NotNull(r.Setup);
            r.PutSetup(null);
            Assert.Null(r.Setup);
        }

        [Fact(DisplayName = "PutCapacity aceita null ou VO válido")]
        public void PutCapacity_SetsOrClears()
        {
            var r = CreateResource();
            r.PutCapacity(new OperationalCapacity(25, 1, null));
            Assert.NotNull(r.Capacity);
            r.PutCapacity(null);
            Assert.Null(r.Capacity);
        }

        // ------------------------------------------------------------
        // Availability + Unavailability
        // ------------------------------------------------------------

        [Fact(DisplayName = "SetAvailability: ao passar para Active remove Unavailability")]
        public void SetAvailability_Active_ClearsUnavailability()
        {
            var r = CreateResource(initialAvailability: AvailabilityType.Unavailable);
            var win = NewWindow();
            r.PutUnavailability(win);
            Assert.NotNull(r.Unavailability);

            r.SetAvailability(AvailabilityType.Active);

            Assert.Equal(AvailabilityType.Active, r.AvailabilityType);
            Assert.Null(r.Unavailability);
        }

        [Fact(DisplayName = "PutUnavailability: só é permitido quando Unavailable/OutOfService")]
        public void PutUnavailability_WhenNotActive_Succeeds()
        {
            var r = CreateResource(initialAvailability: AvailabilityType.Unavailable);
            var win = NewWindow();
            r.PutUnavailability(win);

            Assert.NotNull(r.Unavailability);
            Assert.Same(win, r.Unavailability);
        }

        [Fact(DisplayName = "PutUnavailability: limpar (null) é sempre permitido")]
        public void PutUnavailability_Clear_WithNull_AlwaysAllowed()
        {
            var r = CreateResource(initialAvailability: AvailabilityType.Active);
            r.PutUnavailability(null);
            Assert.Null(r.Unavailability);
        }

        [Fact(DisplayName = "PutUnavailability: em Active lança InvalidOperationException")]
        public void PutUnavailability_WhileActive_Throws()
        {
            var r = CreateResource(initialAvailability: AvailabilityType.Active);
            var win = NewWindow();
            Assert.Throws<InvalidOperationException>(() => r.PutUnavailability(win));
        }

        // ------------------------------------------------------------
        // ToString
        // ------------------------------------------------------------

        [Fact(DisplayName = "ToString contém Id, Name, Type e Availability")]
        public void ToString_Includes_KeyFields()
        {
            var r = CreateResource(id: "RES-YRD-1", type: ResourceType.Yard_Crane, initialAvailability: AvailabilityType.Unavailable);
            var s = r.ToString();
            Assert.Contains("RES-YRD-1", s);
            Assert.Contains(nameof(ResourceType.Yard_Crane), s);
            Assert.Contains(nameof(AvailabilityType.Unavailable), s);
        }

        // ------------------------------------------------------------
        // Helpers
        // ------------------------------------------------------------

        private static Resource CreateResource(
            string id = "RES-DEF-1",
            ResourceType type = ResourceType.Terminal_Tractor,
            bool initiallyActive = true,
            AvailabilityType initialAvailability = AvailabilityType.Active)
        {
            return new Resource(
                id: id,
                name: new Name("Tractor", "Link03"), // corrigido: sem '#'
                resourceType: type,
                setup: null,
                capacity: null,
                availabilityType: initialAvailability,
                active: initiallyActive
            );
        }

        private static UnavailabilityWindow NewWindow()
        {
            var start = DateTime.UtcNow.AddHours(1);
            var end = start.AddHours(2);
            return new UnavailabilityWindow(start, end, "Maintenance", UnavailabilityKind.Maintenance);
        }
    }
}
