using System;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Xunit;

namespace APBA_PortManagementAPI.Domain.Tests.Vessels
{
    public class VesselTests
    {
        [Fact(DisplayName = "Creates a Vessel with valid data and trims description")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var imo = new Imo(1234567);
            var name = new Name("Test", "Vessel");
            var vesselType = CreateVesselType();
            var priority = VesselPriority.Normal;
            var operatorName = new Name("Operator", "X");
            var owner = new ShippingAgentOrg(
                new TaxNumber("123456789"), // 9 digits
                new Name("OwnerCorp", "LLC"),
                new Address("1 Port Street", "City", "1000-100", "Portugal") // valid postal code
            );
            var description = "A test vessel";

            var vessel = new Vessel(imo, name, description, vesselType, priority, operatorName, owner);

            Assert.Same(imo, vessel.Id);
            Assert.Same(name, vessel.Name);
            Assert.Equal("A test vessel", vessel.Description);
            Assert.Same(vesselType, vessel.VesselType);
            Assert.Equal(priority, vessel.Priority);
            Assert.Same(operatorName, vessel.Operator);
            Assert.Same(owner, vessel.Owner);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when mandatory parameters are null")]
        public void Ctor_NullArguments_Throws()
        {
            var imo = new Imo(1234567);
            var name = new Name("Test", "Vessel");
            var vesselType = CreateVesselType();
            var operatorName = new Name("Operator", "X");
            var owner = new ShippingAgentOrg(
                new TaxNumber("123456789"),
                new Name("OwnerCorp", "LLC"),
                new Address("1 Port Street", "City", "1000-100", "Portugal")
            );

            Assert.Throws<ArgumentNullException>(() => new Vessel(null!, name, "desc", vesselType, VesselPriority.Normal, operatorName, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, null!, "desc", vesselType, VesselPriority.Normal, operatorName, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", null!, VesselPriority.Normal, operatorName, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, null!, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, operatorName, null!));
        }

        [Fact(DisplayName = "Updates vessel description and trims whitespace")]
        public void UpdateDescription_Valid_Updates()
        {
            var vessel = CreateVessel();
            vessel.ChangeDescription("  Updated description  ");

            Assert.Equal("Updated description", vessel.Description);
        }

        [Theory(DisplayName = "Throws ArgumentException when description is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void UpdateDescription_Invalid_Throws(string badDesc)
        {
            var vessel = CreateVessel();

            var ex = Assert.Throws<ArgumentException>(() => vessel.ChangeDescription(badDesc!));
            Assert.Equal("newDescription", ex.ParamName);
        }

        [Fact(DisplayName = "Updates operator successfully when valid Name is provided")]
        public void UpdateOperator_Valid_Updates()
        {
            var vessel = CreateVessel();
            var newOperator = new Name("New", "Operator");

            vessel.ChangeOperator(newOperator);

            Assert.Same(newOperator, vessel.Operator);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new operator is null")]
        public void UpdateOperator_Null_Throws()
        {
            var vessel = CreateVessel();
            var ex = Assert.Throws<ArgumentNullException>(() => vessel.ChangeOperator(null!));
            Assert.Equal("newOperator", ex.ParamName);
        }

        [Fact(DisplayName = "Updates vessel priority successfully")]
        public void UpdatePriority_Valid_Updates()
        {
            var vessel = CreateVessel();
            vessel.ChangePriority(VesselPriority.High);

            Assert.Equal(VesselPriority.High, vessel.Priority);
        }

        // ---------- Helpers ----------

        private static Vessel CreateVessel()
        {
            return new Vessel(
                new Imo(1234567),
                new Name("Test", "Vessel"),
                "Initial description",
                CreateVesselType(),
                VesselPriority.Normal,
                new Name("Operator", "X"),
                new ShippingAgentOrg(
                    new TaxNumber("123456789"), // fixed
                    new Name("OwnerCorp", "LLC"),
                    new Address("1 Port Street", "City", "1000-100", "Portugal") // fixed
                )
            );
        }

        private static VesselType CreateVesselType()
            => new VesselType(new Name("Container Ship"), "Container vessel", new VesselDimension(300, 40, 50), new TeuCapacity(2000));
    }
}
