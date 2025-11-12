using System;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Xunit;

namespace APBA_PortManagementAPI.Tests.UnitTests
{
    /// <summary>
    /// Unit tests for the ShippingAgentOrg aggregate root (domain level only).
    /// Verifies constructor invariants and update methods.
    /// </summary>
    public class ShippingAgentOrgTests
    {
        [Fact(DisplayName = "[ShippingAgentOrg] Ctor with valid parameters creates instance")]
        public void Ctor_ValidParameters_CreatesInstance()
        {
            // Arrange
            var id = new TaxNumber("500000001");
            var name = new Name("Atlantic", "Shipping");
            var address = new Address("Rua Marítima 1", "Lisboa", "1000-200", "Portugal");

            // Act
            var org = new ShippingAgentOrg(id, name, address);

            // Assert
            Assert.Equal(id, org.Id);
            Assert.Equal(name, org.Name);
            Assert.Equal(address, org.Address);
            Assert.Equal("Atlantic", org.MainName);
            Assert.Equal("Shipping", org.AlternativeName);
        }

        [Theory(DisplayName = "[ShippingAgentOrg] Ctor throws when parameters are null")]
        [InlineData(null, "Atlantic", "Shipping", "Rua Marítima 1", "Lisboa", "1000-200", "Portugal")]
        [InlineData("500000001", null, "Shipping", "Rua Marítima 1", "Lisboa", "1000-200", "Portugal")]
        [InlineData("500000001", "Atlantic", "Shipping", null, "Lisboa", "1000-200", "Portugal")]
        public void Ctor_NullParameters_Throws(
            string? taxNumber,
            string? firstName,
            string? lastName,
            string? street,
            string? city,
            string? postal,
            string? country)
        {
            // Arrange
            TaxNumber? id = taxNumber != null ? new TaxNumber(taxNumber) : null;
            Name? name = firstName != null && lastName != null ? new Name(firstName, lastName) : null;
            Address? address = street != null ? new Address(street, city!, postal!, country!) : null;

            // Act & Assert
            Assert.ThrowsAny<ArgumentNullException>(() =>
            {
                _ = new ShippingAgentOrg(id!, name!, address!);
            });
        }

        [Fact(DisplayName = "[ShippingAgentOrg] UpdateName with valid name updates correctly")]
        public void UpdateName_Valid_Updates()
        {
            // Arrange
            var org = CreateOrg();
            var newName = new Name("Oceanic", "Logistics");

            // Act
            org.UpdateName(newName);

            // Assert
            Assert.Equal("Oceanic", org.MainName);
            Assert.Equal("Logistics", org.AlternativeName);
        }

        [Fact(DisplayName = "[ShippingAgentOrg] UpdateName throws when null")]
        public void UpdateName_Null_Throws()
        {
            // Arrange
            var org = CreateOrg();

            // Act & Assert
            Assert.Throws<ArgumentNullException>(() => org.UpdateName(null!));
        }

        [Theory(DisplayName = "[ShippingAgentOrg] UpdateName throws when invalid fields")]
        [InlineData("", "Valid")]
        [InlineData("  ", "Valid")]
        [InlineData("Valid", "")]
        [InlineData("Valid", "   ")]
        public void UpdateName_InvalidFields_Throws(string main, string alt)
        {
            // Arrange
            var org = CreateOrg();
            var invalidName = new Name(main == "" ? "X" : "A", alt == "" ? "B" : "Y"); // placeholder just to instantiate

            // Act & Assert
            Assert.ThrowsAny<ArgumentException>(() =>
            {
                org.UpdateName(new Name(main, alt));
            });
        }

        [Fact(DisplayName = "[ShippingAgentOrg] UpdateAddress with valid address updates correctly")]
        public void UpdateAddress_Valid_Updates()
        {
            // Arrange
            var org = CreateOrg();
            var newAddress = new Address("Rua Nova", "Porto", "4000-100", "Portugal");

            // Act
            org.UpdateAddress(newAddress);

            // Assert
            Assert.Equal("Rua Nova", org.Address.Street);
            Assert.Equal("Porto", org.Address.City);
        }

        [Fact(DisplayName = "[ShippingAgentOrg] UpdateAddress throws when null")]
        public void UpdateAddress_Null_Throws()
        {
            // Arrange
            var org = CreateOrg();

            // Act & Assert
            Assert.Throws<ArgumentNullException>(() => org.UpdateAddress(null!));
        }

        // ---------------------------------------------------------------------
        // Helper
        // ---------------------------------------------------------------------
        private static ShippingAgentOrg CreateOrg()
        {
            var id = new TaxNumber("500000001");
            var name = new Name("Atlantic", "Shipping");
            var address = new Address("Rua Marítima 1", "Lisboa", "1000-200", "Portugal");
            return new ShippingAgentOrg(id, name, address);
        }
    }
}
