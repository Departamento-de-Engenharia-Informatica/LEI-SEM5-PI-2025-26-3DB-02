using System;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using Xunit;

namespace APBA_PortManagementAPI.Domain.Tests.Qualifications
{


    public class QualificationTests
    {
        [Fact(DisplayName = "Create factory sets Id and trims Description")]
        public void Create_WithValidData_CreatesInstance()
        {
            var q = Qualification.Create("Q-STS-OP", "   STS Crane Operator   ");

            Assert.NotNull(q);
            Assert.Equal("Q-STS-OP", q.Id.EntityID);
            Assert.Equal("Q-STS-OP", q.Id.AsString());
            Assert.Equal("STS Crane Operator", q.Description);
        }

        [Theory(DisplayName = "Create throws when Id is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   \t\r\n   ")]
        public void Create_NullOrWhitespace_Id_Throws(string badId)
        {
            // StringId<Qualification> validation is triggered by the factory
            var ex = Assert.ThrowsAny<ArgumentException>(() => Qualification.Create(badId!, "Some Description"));
            Assert.NotNull(ex);
        }

        [Theory(DisplayName = "Create throws when Description is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Create_NullOrWhitespace_Description_Throws(string badDesc)
        {
            var ex = Assert.Throws<ArgumentException>(() => Qualification.Create("Q-ANY", badDesc!));
            Assert.Equal("description", ex.ParamName);
            Assert.Contains("Description", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "UpdateDescription accepts valid text and trims it")]
        public void UpdateDescription_WithValidText_UpdatesAndTrims()
        {
            var q = Qualification.Create("Q-IMDG", "IMDG Dangerous Goods");
            
            q.UpdateDescription("   Updated IMDG Handling   ");

            Assert.Equal("Updated IMDG Handling", q.Description);
        }

        [Theory(DisplayName = "UpdateDescription throws when newDescription is null or whitespace")]
        [InlineData(null)]
        [InlineData("")]
        [InlineData(" \t ")]
        public void UpdateDescription_NullOrWhitespace_Throws(string bad)
        {
            var q = Qualification.Create("Q-TRK-DRV", "Truck Driver");

            var ex = Assert.Throws<ArgumentException>(() => q.UpdateDescription(bad!));
            Assert.Equal("newDescription", ex.ParamName);
            Assert.Contains("Description", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "ToString includes Id and Description")]
        public void ToString_Includes_Id_And_Description()
        {
            var q = Qualification.Create("Q-RTG-OP", "RTG Crane Operator");

            var s = q.ToString();

            Assert.Contains("Q-RTG-OP", s, StringComparison.Ordinal);
            Assert.Contains("RTG Crane Operator", s, StringComparison.Ordinal);
            // also ensure the formatting "Id - Description"
            Assert.Equal("Q-RTG-OP - RTG Crane Operator", s);
        }

        [Fact(DisplayName = "Id is a strongly-typed StringId and matches the original string")]
        public void Id_IsStronglyTyped_And_Matches()
        {
            var q = Qualification.Create("Q-FST-AID1", "First Aid Level 1");

            Assert.IsType<StringId<Qualification>>(q.Id);
            Assert.Equal("Q-FST-AID1", q.Id.AsString());
            Assert.Equal("Q-FST-AID1", q.Id.EntityID);
        }
    }

}