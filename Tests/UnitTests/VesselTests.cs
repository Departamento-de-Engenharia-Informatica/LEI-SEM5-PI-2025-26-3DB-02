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
        // ---------- Constructor ----------

        [Fact(DisplayName = "Creates a Vessel with valid data and trims description")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var vessel = CreateVessel();

            Assert.Equal(1234567, vessel.Id.Number);
            Assert.Equal("Test", vessel.Name.FirstName);
            Assert.Equal("Vessel", vessel.Name.LastName);
            Assert.Equal("Initial description", vessel.Description);
            Assert.Equal(300, vessel.VesselType.Dimension.Length);
            Assert.Equal(VesselPriority.Normal, vessel.Priority);
            Assert.Equal("Operator", vessel.Operator.FirstName);
            Assert.Equal("OwnerCorp", vessel.Owner.Name.FirstName);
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
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, null!, vesselType, VesselPriority.Normal, operatorName, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", null!, VesselPriority.Normal, operatorName, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, null!, owner));
            Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, operatorName, null!));
        }

        // ---------- Description ----------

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

        // ---------- Name ----------

        [Fact(DisplayName = "Updates vessel name successfully")]
        public void UpdateName_Valid_Updates()
        {
            var vessel = CreateVessel();
            var newName = new Name("Updated", "Vessel");

            vessel.ChangeName(newName);

            Assert.Same(newName, vessel.Name);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new name is null")]
        public void UpdateName_Null_Throws()
        {
            var vessel = CreateVessel();
            var ex = Assert.Throws<ArgumentNullException>(() => vessel.ChangeName(null!));
            Assert.Equal("newName", ex.ParamName);
        }

        // ---------- Operator ----------

        [Fact(DisplayName = "Updates vessel operator successfully")]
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

        // ---------- Priority ----------

        [Fact(DisplayName = "Updates vessel priority successfully")]
        public void UpdatePriority_Valid_Updates()
        {
            var vessel = CreateVessel();
            vessel.ChangePriority(VesselPriority.High);

            Assert.Equal(VesselPriority.High, vessel.Priority);
        }

        // ---------- VesselType ----------

        [Fact(DisplayName = "Updates vessel type successfully")]
        public void UpdateVesselType_Valid_Updates()
        {
            var vessel = CreateVessel();
            var newType = new VesselType(new Name("Bulk Carrier"), "Bulk vessel", new VesselDimension(200, 30, 40), new TeuCapacity(1500));

            vessel.ChangeVesselType(newType);

            Assert.Same(newType, vessel.VesselType);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when vessel type is null")]
        public void UpdateVesselType_Null_Throws()
        {
            var vessel = CreateVessel();
            var ex = Assert.Throws<ArgumentNullException>(() => vessel.ChangeVesselType(null!));
            Assert.Equal("newVesselType", ex.ParamName);
        }

        // ---------- Owner ----------

        [Fact(DisplayName = "Updates vessel owner successfully")]
        public void UpdateOwner_Valid_Updates()
        {
            var vessel = CreateVessel();
            var newOwner = new ShippingAgentOrg(
                new TaxNumber("987654321"),
                new Name("NewOwner", "Ltd"),
                new Address("New Street", "City", "2000-200", "Portugal")
            );

            vessel.ChangeOwner(newOwner);

            Assert.Same(newOwner, vessel.Owner);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new owner is null")]
        public void UpdateOwner_Null_Throws()
        {
            var vessel = CreateVessel();
            var ex = Assert.Throws<ArgumentNullException>(() => vessel.ChangeOwner(null!));
            Assert.Equal("newOwner", ex.ParamName);
        }

        // ---------- ToString ----------

        [Fact(DisplayName = "ToString returns formatted string with IMO and owner tax number")]
        public void ToString_ReturnsFormattedString()
        {
            var vessel = CreateVessel();
            var str = vessel.ToString();

            Assert.Contains("Test", str);
            Assert.Contains("Vessel", str);
            Assert.Contains("Initial description", str);
            Assert.Contains("Container vessel", str);
            Assert.Contains("Normal", str);
            Assert.Contains("Operator", str);
            Assert.Contains(vessel.Owner.Id.ToString(), str);
        }
        
        [Fact(DisplayName = "Throws ArgumentNullException when IMO is null")]
        public void Ctor_NullImo_Throws()
        {
            var name = new Name("Test", "Vessel");
            var vesselType = CreateVesselType();
            var op = new Name("Operator", "X");
            var owner = CreateOwner();

            var ex = Assert.Throws<ArgumentNullException>(() => new Vessel(null!, name, "desc", vesselType, VesselPriority.Normal, op, owner));
            Assert.Equal("imo", ex.ParamName);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when Name is null")]
        public void Ctor_NullName_Throws()
        {
            var imo = new Imo(1234567);
            var vesselType = CreateVesselType();
            var op = new Name("Operator", "X");
            var owner = CreateOwner();

            var ex = Assert.Throws<ArgumentNullException>(() => new Vessel(imo, null!, "desc", vesselType, VesselPriority.Normal, op, owner));
            Assert.Equal("name", ex.ParamName);
        }
        
        [Fact(DisplayName = "Throws ArgumentNullException when VesselType is null")]
        public void Ctor_NullVesselType_Throws()
        {
            var imo = new Imo(1234567);
            var name = new Name("Test", "Vessel");
            var op = new Name("Operator", "X");
            var owner = CreateOwner();

            var ex = Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", null!, VesselPriority.Normal, op, owner));
            Assert.Equal("vesselType", ex.ParamName);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when Operator is null")]
        public void Ctor_NullOperator_Throws()
        {
            var imo = new Imo(1234567);
            var name = new Name("Test", "Vessel");
            var vesselType = CreateVesselType();
            var owner = CreateOwner();

            var ex = Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, null!, owner));
            Assert.Equal("op", ex.ParamName);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when Owner is null")]
        public void Ctor_NullOwner_Throws()
        {
            var imo = new Imo(1234567);
            var name = new Name("Test", "Vessel");
            var vesselType = CreateVesselType();
            var op = new Name("Operator", "X");

            var ex = Assert.Throws<ArgumentNullException>(() => new Vessel(imo, name, "desc", vesselType, VesselPriority.Normal, op, null!));
            Assert.Equal("owner", ex.ParamName);
        }

        // ---------- Helpers ----------
        private static ShippingAgentOrg CreateOwner()
            => new ShippingAgentOrg(
                new TaxNumber("123456789"),
                new Name("OwnerCorp", "LLC"),
                new Address("1 Port Street", "City", "1000-100", "Portugal"));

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
                    new TaxNumber("123456789"),
                    new Name("OwnerCorp", "LLC"),
                    new Address("1 Port Street", "City", "1000-100", "Portugal")
                )
            );
        }

        private static VesselType CreateVesselType()
            => new VesselType(new Name("Container Ship"), "Container vessel", new VesselDimension(300, 40, 50), new TeuCapacity(2000));
    }
}
