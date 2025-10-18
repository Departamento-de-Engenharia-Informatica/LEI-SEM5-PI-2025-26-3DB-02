using System;
using System.Collections.Generic;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Xunit;

namespace APBA_PortManagementAPI.Domain.Tests.Docks
{
    public class DockTests
    {
        [Fact(DisplayName = "Creates a Dock with valid parameters and default Active availability")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var id = new StringId<Dock>("D1");
            var name = new Name("Main Dock");
            var loc = new Location("Terminal A", "North");
            var dock = new Dock(id, name, 300, 15, 10, loc);

            Assert.Same(id, dock.Id);
            Assert.Same(name, dock.Name);
            Assert.Same(loc, dock.Location);
            Assert.Equal(300, dock.LengthM);
            Assert.Equal(15, dock.DepthM);
            Assert.Equal(10, dock.MaxDraftM);
            Assert.Equal(AvailabilityType.Active, dock.Availability);
            Assert.Null(dock.UnavailabilityWindow);
        }

        [Theory(DisplayName = "Throws ArgumentNullException when any mandatory parameter is null")]
        [InlineData(true, false, false)]
        [InlineData(false, true, false)]
        [InlineData(false, false, true)]
        public void Ctor_NullArguments_Throws(bool nullId, bool nullName, bool nullLoc)
        {
            var id = nullId ? null : new StringId<Dock>("Dock-1");
            var name = nullName ? null : new Name("Main Dock");
            var loc = nullLoc ? null : new Location("Terminal A", "North");

            var ex = Assert.ThrowsAny<ArgumentNullException>(() => new Dock(id!, name!, 100, 10, 8, loc!));
            Assert.Contains(ex.ParamName!, new[] { "id", "name", "location" });
        }

        [Theory(DisplayName = "Throws ArgumentException when length, depth, or draft are invalid")]
        [InlineData(0, 10, 5, "lengthM")]
        [InlineData(100, -5, 3, "depthM")]
        [InlineData(120, 10, -2, "maxDraftM")]
        [InlineData(120, 10, 12, "maxDraftM")]
        public void Ctor_InvalidDimensions_Throws(float length, float depth, float draft, string expectedParam)
        {
            var id = new StringId<Dock>("Dock1");
            var name = new Name("Dock Alpha");
            var loc = new Location("Zone B", "North");

            var ex = Assert.Throws<ArgumentException>(() => new Dock(id, name, length, depth, draft, loc));
            Assert.Equal(expectedParam, ex.ParamName);
        }

        [Fact(DisplayName = "Updates dock name successfully when a valid Name is provided")]
        public void UpdateName_Valid_Updates()
        {
            var dock = CreateDock();
            var newName = new Name("Updated Dock Name");

            dock.UpdateName(newName);

            Assert.Same(newName, dock.Name);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new name is null")]
        public void UpdateName_Null_Throws()
        {
            var dock = CreateDock();
            var ex = Assert.Throws<ArgumentNullException>(() => dock.UpdateName(null!));
            Assert.Equal("newName", ex.ParamName);
        }

        [Fact(DisplayName = "Updates dimensions correctly when valid values are provided")]
        public void UpdateDimensions_Valid_Updates()
        {
            var dock = CreateDock();

            dock.UpdateDimensions(400, 20, 12);

            Assert.Equal(400, dock.LengthM);
            Assert.Equal(20, dock.DepthM);
            Assert.Equal(12, dock.MaxDraftM);
        }

        [Theory(DisplayName = "Throws ArgumentException when updating with invalid dimensions")]
        [InlineData(0, 10, 5, "lengthM")]
        [InlineData(100, 0, 5, "depthM")]
        [InlineData(100, 10, -5, "maxDraftM")]
        [InlineData(100, 10, 20, "maxDraftM")]
        public void UpdateDimensions_Invalid_Throws(float length, float depth, float draft, string expectedParam)
        {
            var dock = CreateDock();
            var ex = Assert.Throws<ArgumentException>(() => dock.UpdateDimensions(length, depth, draft));
            Assert.Equal(expectedParam, ex.ParamName);
        }

        [Fact(DisplayName = "Updates location successfully when valid Location is provided")]
        public void UpdateLocation_Valid_Updates()
        {
            var dock = CreateDock();
            var newLoc = new Location("Terminal B","West");

            dock.UpdateLocation(newLoc);

            Assert.Same(newLoc, dock.Location);
        }

        [Fact(DisplayName = "Throws ArgumentNullException when new location is null")]
        public void UpdateLocation_Null_Throws()
        {
            var dock = CreateDock();
            var ex = Assert.Throws<ArgumentNullException>(() => dock.UpdateLocation(null!));
            Assert.Equal("newLocation", ex.ParamName);
        }

        [Fact(DisplayName = "Setting Active availability clears any existing UnavailabilityWindow")]
        public void SetAvailability_Active_ClearsWindow()
        {
            var dock = CreateDock();
            dock.SetAvailability(AvailabilityType.Unavailable);
            dock.SetUnavailabilityWindow(new UnavailabilityWindow(
                DateTime.Today, DateTime.Today.AddDays(2), "We need to test the program", UnavailabilityKind.Other));

            dock.SetAvailability(AvailabilityType.Active);

            Assert.Null(dock.UnavailabilityWindow);
            Assert.Equal(AvailabilityType.Active, dock.Availability);
        }

        [Fact(DisplayName = "Allows setting UnavailabilityWindow only if dock is Unavailable or OutOfService")]
        public void SetUnavailabilityWindow_ValidAvailability_Succeeds()
        {
            var dock = CreateDock();
            dock.SetAvailability(AvailabilityType.Unavailable);
            var window = new UnavailabilityWindow(
                DateTime.Today, DateTime.Today.AddDays(1), "We need to test the program", UnavailabilityKind.Other);

            dock.SetUnavailabilityWindow(window);

            Assert.Same(window, dock.UnavailabilityWindow);
        }

        [Fact(DisplayName = "Throws InvalidOperationException when setting UnavailabilityWindow in Active state")]
        public void SetUnavailabilityWindow_InvalidAvailability_Throws()
        {
            var dock = CreateDock();
            dock.SetAvailability(AvailabilityType.Active);
            var window = new UnavailabilityWindow(
                DateTime.Today, DateTime.Today.AddDays(2), "We need to test the program", UnavailabilityKind.Other);

            var ex = Assert.Throws<InvalidOperationException>(() => dock.SetUnavailabilityWindow(window));
            Assert.Contains("Cannot set an unavailability window", ex.Message);
        }

        [Fact(DisplayName = "Adds a VesselType to the allowed list if not already present")]
        public void AddAllowedVesselType_AddsUnique()
        {
            var dock = CreateDock();
            var vt = CreateVesselType("Container Ship");

            dock.AddAllowedVesselType(vt);

            Assert.Single(dock.AllowedVesselTypes);
            Assert.Contains(vt, dock.AllowedVesselTypes);
        }

        [Fact(DisplayName = "Does not add a duplicate VesselType with the same Id")]
        public void AddAllowedVesselType_Duplicate_NoEffect()
        {
            var dock = CreateDock();
            var vt = CreateVesselType("Container Ship");
            dock.AddAllowedVesselType(vt);
            dock.AddAllowedVesselType(vt);

            Assert.Single(dock.AllowedVesselTypes);
        }

        [Fact(DisplayName = "Removes a VesselType correctly when present")]
        public void RemoveAllowedVesselType_Removes()
        {
            var dock = CreateDock();
            var vt = CreateVesselType("Container Ship");
            dock.AddAllowedVesselType(vt);

            dock.RemoveAllowedVesselType(vt);

            Assert.Empty(dock.AllowedVesselTypes);
        }

        [Fact(DisplayName = "Replaces allowed VesselType list with new unique entries")]
        public void ReplaceAllowedVesselTypes_Replaces()
        {
            var dock = CreateDock();
            var types = new List<VesselType> { CreateVesselType("A"), CreateVesselType("B") };

            dock.ReplaceAllowedVesselTypes(types);

            Assert.Equal(2, dock.AllowedVesselTypes.Count);
        }

        [Fact(DisplayName = "Throws ArgumentException when ReplaceAllowedVesselTypes receives null elements")]
        public void ReplaceAllowedVesselTypes_NullElement_Throws()
        {
            var dock = CreateDock();
            var types = new List<VesselType?> { CreateVesselType("A"), null! };

            var ex = Assert.Throws<ArgumentException>(() => dock.ReplaceAllowedVesselTypes(types!));
            Assert.Equal("types", ex.ParamName);
        }

        [Fact(DisplayName = "CanAccommodate returns true when a VesselType is allowed")]
        public void CanAccommodate_ReturnsTrue_WhenAllowed()
        {
            var dock = CreateDock();
            var vt = CreateVesselType("Container Ship");
            dock.AddAllowedVesselType(vt);

            Assert.True(dock.CanAccommodate(vt));
        }

        [Fact(DisplayName = "CanAccommodate returns false when VesselType is not allowed")]
        public void CanAccommodate_ReturnsFalse_WhenNotAllowed()
        {
            var dock = CreateDock();
            var vt = CreateVesselType("Bulk Carrier");

            Assert.False(dock.CanAccommodate(vt));
        }

        // -------- Resources (atualizados para o novo modelo) --------

        [Fact(DisplayName = "Adds a new Resource if not already present")]
        public void AddResource_AddsUnique()
        {
            var dock = CreateDock();
            var res = CreateResource(ResourceType.STS_Crane, name: "Crane #1");

            dock.AddResource(res);

            Assert.Single(dock.Resources);
            Assert.Contains(res, dock.Resources);
        }

        [Fact(DisplayName = "Does not add duplicate Resources with same Id")]
        public void AddResource_Duplicate_NoEffect()
        {
            var dock = CreateDock();

            var res = CreateResource(ResourceType.STS_Crane, id: "RES-1", name: "Crane #1");
            dock.AddResource(res);
            dock.AddResource(res);

            Assert.Single(dock.Resources);
        }

        [Fact(DisplayName = "Replaces Resource list with new unique valid resources")]
        public void ReplaceResources_ReplacesSuccessfully()
        {
            var dock = CreateDock();
            var res1 = CreateResource(ResourceType.STS_Crane, name: "Crane #1");
            var res2 = CreateResource(ResourceType.Truck,    name: "Truck #1");

            dock.ReplaceResources(new List<Resource> { res1, res2 });

            Assert.Equal(2, dock.Resources.Count);
        }

        [Fact(DisplayName = "Throws ArgumentException when ReplaceResources receives null elements")]
        public void ReplaceResources_NullElement_Throws()
        {
            var dock = CreateDock();
            var res1 = CreateResource(ResourceType.STS_Crane, name: "Crane #1");
            var resList = new List<Resource?> { res1, null! };

            var ex = Assert.Throws<ArgumentException>(() => dock.ReplaceResources(resList!));
            Assert.Equal("resources", ex.ParamName);
        }

        [Fact(DisplayName = "Throws ArgumentException when ReplaceResources receives duplicates")]
        public void ReplaceResources_Duplicates_Throws()
        {
            var dock = CreateDock();

            // dois resources com o MESMO Id para forçar duplicado
            var sameId = "RES-X";
            var res1 = CreateResource(ResourceType.STS_Crane, id: sameId, name: "Crane #1");
            var res2 = CreateResource(ResourceType.Truck,    id: sameId, name: "Truck #1");

            var list = new List<Resource> { res1, res2 };

            var ex = Assert.Throws<ArgumentException>(() => dock.ReplaceResources(list));
            Assert.Equal("resources", ex.ParamName);
        }

        [Fact(DisplayName = "Removes resources by type successfully")]
        public void RemoveResource_ByType_Removes()
        {
            var dock = CreateDock();
            var res = CreateResource(ResourceType.STS_Crane, name: "Crane #1");
            dock.AddResource(res);

            // requer Dock.RemoveResource(ResourceType)
            dock.RemoveResource(ResourceType.STS_Crane);

            Assert.Empty(dock.Resources);
        }

        [Fact(DisplayName = "ToString includes key properties and availability state")]
        public void ToString_IncludesKeyFields()
        {
            var dock = CreateDock();
            var str = dock.ToString();

            Assert.Contains("Dock", str);
            Assert.Contains(dock.Name.ToString(), str);
            Assert.Contains(dock.Availability.ToString(), str);
        }

        // ---------- Helpers ----------

        private static Dock CreateDock()
            => new(new StringId<Dock>("Dock1"),
                   new Name("Main Dock"),
                   300, 15, 10,
                   new Location("Terminal A", "North"));

        private static VesselType CreateVesselType(string name)
            => new(new Name($"{name} Vessel"), $"{name} Description",
                   new VesselDimension(100, 20, 30), new TeuCapacity(2000));

        /// <summary>
        /// Helper para criar Resource alinhado com o novo modelo.
        /// </summary>
        private static Resource CreateResource(
            ResourceType type = ResourceType.STS_Crane,
            string? id = null,
            string? name = null,
            AvailabilityType availability = AvailabilityType.Active,
            bool active = true)
        {
            return new Resource(
                id: id ?? Guid.NewGuid().ToString("N"),
                name: new Name(name ?? "Resource"),
                resourceType: type,
                setup: null,
                capacity: null,
                availabilityType: availability,
                active: active);
        }
    }
}
