using System;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using Xunit;

namespace APBA_PortManagementAPI.Tests.UnitTests
{
    public class VesselTypeTests
    {

        [Fact(DisplayName = "Creates a VesselType with valid data and trims description")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var id = CreateName("Container Ship");
            var dimension = CreateDimension(400, 60, 70);
            var capacity = CreateCapacity(20000);

            var vt = new VesselType(id, "  Large container vessel  ", dimension, capacity);

            Assert.Same(id, vt.Id);
            Assert.Equal("Large container vessel", vt.Description);
            Assert.Same(dimension, vt.Dimension);
            Assert.Same(capacity, vt.MaxCapacity);
        }

        [Fact(DisplayName = "Factory method creates identical VesselType as constructor")]
        public void Create_Factory_ProducesSameAsCtor()
        {
            var id = CreateName("Oil Tanker");
            var dim = CreateDimension(330, 58, 65);
            var cap = CreateCapacity(15000);

            var viaCtor = new VesselType(id, "Crude oil tanker", dim, cap);
            var viaFactory = VesselType.Create(id, "Crude oil tanker", dim, cap);

            Assert.Equal(viaCtor.Id, viaFactory.Id);
            Assert.Equal(viaCtor.Description, viaFactory.Description);
            Assert.Equal(viaCtor.Dimension, viaFactory.Dimension);
            Assert.Equal(viaCtor.MaxCapacity, viaFactory.MaxCapacity);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when Id is null")]
        public void Ctor_NullId_Throws()
        {
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VesselType(null!, "desc", CreateDimension(), CreateCapacity()));
            Assert.Equal("id", ex.ParamName);
        }

        [Theory(DisplayName = "Throws ArgumentException when description is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   \t\r\n   ")]
        public void Ctor_NullOrWhitespaceDescription_Throws(string badDesc)
        {
            var ex = Assert.Throws<ArgumentException>(() =>
                new VesselType(CreateName(), badDesc, CreateDimension(), CreateCapacity()));
            Assert.Equal("description", ex.ParamName);
            Assert.Contains("Description", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when Dimension is null")]
        public void Ctor_NullDimension_Throws()
        {
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VesselType(CreateName(), "desc", null!, CreateCapacity()));
            Assert.Equal("dimension", ex.ParamName);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when MaxCapacity is null")]
        public void Ctor_NullMaxCapacity_Throws()
        {
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VesselType(CreateName(), "desc", CreateDimension(), null!));
            Assert.Equal("maxCapacity", ex.ParamName);
        }

        [Fact(DisplayName = "Updates description and trims whitespace when valid text is provided")]
        public void UpdateDescription_WithValidText_UpdatesAndTrims()
        {
            var vt = CreateVesselType();

            vt.UpdateDescription("   New description  ");

            Assert.Equal("New description", vt.Description);
        }

        [Theory(DisplayName = "Throws ArgumentException when new description is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData(" \t ")]
        public void UpdateDescription_NullOrWhitespace_Throws(string bad)
        {
            var vt = CreateVesselType();

            var ex = Assert.Throws<ArgumentException>(() => vt.UpdateDescription(bad));
            Assert.Equal("newDescription", ex.ParamName);
            Assert.Contains("Description", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "Replaces current dimension when a valid new dimension is provided")]
        public void UpdateDimension_WithValidDimension_ReplacesReference()
        {
            var vt = CreateVesselType();
            var newDim = CreateDimension(410, 61, 71);

            vt.UpdateDimension(newDim);

            Assert.Same(newDim, vt.Dimension);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new dimension is null")]
        public void UpdateDimension_Null_Throws()
        {
            var vt = CreateVesselType();

            var ex = Assert.Throws<ArgumentNullException>(() => vt.UpdateDimension(null!));
            Assert.Equal("newDimension", ex.ParamName);
        }

        [Fact(DisplayName = "Replaces current capacity when a valid capacity is provided")]
        public void UpdateMaxCapacity_WithValidCapacity_Updates()
        {
            var vt = CreateVesselType();
            var newCap = CreateCapacity(18000);

            vt.UpdateMaxCapacity(newCap);

            Assert.Same(newCap, vt.MaxCapacity);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new capacity is null")]
        public void UpdateMaxCapacity_Null_Throws()
        {
            var vt = CreateVesselType();

            var ex = Assert.Throws<ArgumentNullException>(() => vt.UpdateMaxCapacity(null!));
            Assert.Equal("newCapacity", ex.ParamName);
        }

        [Fact(DisplayName = "Updates MaxCapacity successfully with a valid TeuCapacity instance")]
        public void UpdateMaxCapacity_Valid_Replaces()
        {
            var vt = CreateVesselType();
            var newCap = new TeuCapacity(18000);

            vt.UpdateMaxCapacity(newCap);

            Assert.Same(newCap, vt.MaxCapacity);
        }

        [Theory(DisplayName = "Throws ArgumentException when TeuCapacity constructor receives non-positive values")]
        [InlineData(0)]
        [InlineData(-1)]
        [InlineData(-100)]
        public void TeuCapacity_Ctor_NonPositive_Throws(float bad)
        {
            var ex = Assert.Throws<ArgumentException>(() => new TeuCapacity(bad));
            Assert.Equal("capacity", ex.ParamName);
            Assert.Contains("positive", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "ToString output includes key fields such as Id and Description")]
        public void ToString_IncludesKeyFields()
        {
            var id = CreateName("Ro Ro");
            var vt = new VesselType(id, "Roll-on/roll-off", CreateDimension(180, 25, 35), CreateCapacity(3000));

            var s = vt.ToString();

            Assert.Contains("Ro Ro", s);
            Assert.Contains("Roll-on/roll-off", s);
        }

        [Fact(DisplayName = "Documents that Id property is currently mutable by design")]
        public void Id_IsCurrentlyMutable_DocumentBehavior()
        {
            var vt = CreateVesselType();
            var newId = CreateName("Updated Name");

            vt.Id = newId;

            Assert.Same(newId, vt.Id);
        }

        // ---------- Helpers ----------

        private static VesselType CreateVesselType()
            => new VesselType(CreateName("Container Ship"), "Container carrier",
                CreateDimension(400, 60, 70), CreateCapacity(22000));

        private static Name CreateName(string value = "Valid Name")
            => new Name(value);

        private static VesselDimension CreateDimension(int length = 100, int width = 20, int height = 30)
            => new VesselDimension(length, width, height);

        private static TeuCapacity CreateCapacity(int cap = 1000)
            => new TeuCapacity(cap);
    }
}