using System;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Xunit;

namespace APBA_PortManagementAPI.Tests.UnitTests
{
    
    
    
    public class ShippingAgentRepTests
    {
        private static ShippingAgentRep CreateValidRep()
        {
            var id = new CitizenId("123456789");
            var name = new Name("John", "Doe");
            var scaling = new ScalingRequest(
                new StringId<ScalingRequest>("REQ1"),
                "Docking at terminal 1",
                Status.InProgress);
            var org = new TaxNumber("123456789");
            return new ShippingAgentRep(id, name, "Portuguese", scaling, org);
        }

        [Fact(DisplayName = "[Rep] Ctor_ValidParameters_CreatesInstance")]
        public void Ctor_ValidParameters_CreatesInstance()
        {
            var id = new CitizenId("123456789");
            var name = new Name("John", "Doe");
            var scaling = new ScalingRequest(
                new StringId<ScalingRequest>("REQ1"),
                "Docking at terminal 1",
                Status.InProgress);
            var org = new TaxNumber("987654321");

            var rep = new ShippingAgentRep(id, name, "Portuguese", scaling, org);

            Assert.Equal(id, rep.Id);
            Assert.Equal(name, rep.Name);
            Assert.Equal("Portuguese", rep.Nationality);
            Assert.Equal(scaling, rep.ScalingRequest);
            Assert.Equal(org, rep.OrgTaxNumber);
        }

        [Theory(DisplayName = "[Rep] Ctor_InvalidParameters_Throws")]
        [InlineData(null, "John", "Doe", "Portuguese", "REQ1", "Desc", Status.InProgress, "123456789")]
        [InlineData("123456789", null, "Doe", "Portuguese", "REQ1", "Desc", Status.InProgress, "123456789")]
        [InlineData("123456789", "John", "Doe", "", "REQ1", "Desc", Status.InProgress, "123456789")]
        [InlineData("123456789", "John", "Doe", "   ", "REQ1", "Desc", Status.InProgress, "123456789")]
        [InlineData("123456789", "John", "Doe", "Portuguese", null, "Desc", Status.InProgress, "123456789")]
        [InlineData("123456789", "John", "Doe", "Portuguese", "REQ1", "Desc", Status.InProgress, null)]
        public void Ctor_InvalidParameters_Throws(
            string? citizenId,
            string? firstName,
            string? lastName,
            string? nationality,
            string? reqId,
            string? reqDesc,
            Status status,
            string? taxNum)
        {
            // Arrange
            var id = citizenId is null ? null : new CitizenId(citizenId);
            var name = firstName is null ? null : new Name(firstName, lastName ?? "Doe");
            var scaling = reqId is null ? null :
                new ScalingRequest(new StringId<ScalingRequest>(reqId), reqDesc!, status);
            var org = taxNum is null ? null : new TaxNumber(taxNum);

            // Act / Assert
            Assert.ThrowsAny<ArgumentException>(() =>
                new ShippingAgentRep(id!, name!, nationality!, scaling!, org!)
            );
        }

        [Fact(DisplayName = "[Rep] ToString_ReturnsExpectedFormat")]
        public void ToString_ReturnsExpectedFormat()
        {
            var rep = CreateValidRep();
            var result = rep.ToString();

            Assert.Contains("John Doe", result);
            Assert.Contains("Portuguese", result);
            Assert.Contains("Citizen ID: 123456789", result);
        }

        [Fact(DisplayName = "[Rep] ScalingRequest_CanBeUpdated")]
        public void ScalingRequest_CanBeUpdated()
        {
            var rep = CreateValidRep();

            var newRequest = new ScalingRequest(
                new StringId<ScalingRequest>("REQ2"),
                "Updated request",
                Status.Approved);
            rep.ScalingRequest = newRequest;

            Assert.Equal(newRequest, rep.ScalingRequest);
            Assert.Equal(Status.Approved, rep.ScalingRequest.Status);
        }

        [Fact(DisplayName = "[Rep] Nationality_Trimmed")]
        public void Nationality_IsTrimmed()
        {
            var id = new CitizenId("123456789");
            var name = new Name("John", "Doe");
            var scaling = new ScalingRequest(
                new StringId<ScalingRequest>("REQ1"),
                "Docking",
                Status.InProgress);
            var org = new TaxNumber("123456789");

            var rep = new ShippingAgentRep(id, name, "  Portuguese  ", scaling, org);

            Assert.Equal("Portuguese", rep.Nationality);
        }
    }
}
