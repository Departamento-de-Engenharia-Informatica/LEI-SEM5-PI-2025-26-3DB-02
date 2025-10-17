using System;
using System.Collections.Generic;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Xunit;

namespace APBA_PortManagementAPI.Domain.Tests.StorageAreas
{
    public class StorageAreaTests
    {

        [Fact(DisplayName = "Creates a StorageArea with valid parameters and trims complementary info")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var id = new StringId<StorageArea>("SA-1");
            var max = new TeuCapacity(1000);
            var occ = new TeuCapacity(100);
            var loc = new Location("Terminal A", "Yard 1");

            var sa = new StorageArea(id, StorageType.Yard, max, occ, loc, "  notes  ");

            Assert.Same(id, sa.Id);
            Assert.Equal(StorageType.Yard, sa.Type);
            Assert.Same(max, sa.MaximumCapacity);
            Assert.Same(occ, sa.CurrentOccupancy);
            Assert.Same(loc, sa.Location);
            Assert.Equal("notes", sa.ComplementaryInformation);
        }

        [Fact(DisplayName = "Factory Create builds instance from raw string ID")]
        public void Create_Factory_BuildsFromStringId()
        {
            var sa = StorageArea.Create("SA-2", StorageType.Warehouse,
                                        new TeuCapacity(500), new TeuCapacity(50),
                                        new Location("Terminal B", "Code C"));

            Assert.Equal("SA-2", sa.Id.AsString());
            Assert.Equal(StorageType.Warehouse, sa.Type);
        }

        [Theory(DisplayName = "Throws ArgumentNullException when required constructor arguments are null")]
        [InlineData(true, false, false, false)]
        [InlineData(false, true, false, false)]
        [InlineData(false, false, true, false)]
        [InlineData(false, false, false, true)]
        public void Ctor_NullArguments_Throws(bool nullId, bool nullMax, bool nullOcc, bool nullLoc)
        {
            var id = nullId ? null : new StringId<StorageArea>("SA-X");
            var max = nullMax ? null : new TeuCapacity(100);
            var occ = nullOcc ? null : new TeuCapacity(10);
            var loc = nullLoc ? null : new Location("Somewhere", "Else");

            var ex = Assert.ThrowsAny<ArgumentNullException>(() =>
                new StorageArea(id!, StorageType.Yard, max!, occ!, loc!));

            Assert.Contains(ex.ParamName!, new[] { "id", "maximumCapacity", "currentOccupancy", "location" });
        }

        [Fact(DisplayName = "Throws InvalidOperationException when occupancy exceeds maximum in constructor")]
        public void Ctor_OccupancyExceedsMax_Throws()
        {
            var id = new StringId<StorageArea>("SA-3");
            var max = new TeuCapacity(100);
            var occ = new TeuCapacity(150); // > max
            var loc = new Location("Terminal C", "Berth C");

            var ex = Assert.Throws<InvalidOperationException>(() =>
                new StorageArea(id, StorageType.Yard, max, occ, loc));

            Assert.Contains("exceed", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "UpdateMaximumCapacity accepts higher capacity and preserves invariants")]
        public void UpdateMaximumCapacity_Valid_Increases()
        {
            var sa = CreateStorageArea(max: 200, occ: 50);

            sa.UpdateMaximumCapacity(new TeuCapacity(500));

            Assert.Equal(500, sa.MaximumCapacity.Capacity);
            Assert.Equal(50, sa.CurrentOccupancy.Capacity);
        }

        [Fact(DisplayName = "UpdateMaximumCapacity throws when new maximum is below current occupancy")]
        public void UpdateMaximumCapacity_BelowCurrent_Throws()
        {
            var sa = CreateStorageArea(max: 200, occ: 150);

            var ex = Assert.Throws<InvalidOperationException>(() =>
                sa.UpdateMaximumCapacity(new TeuCapacity(120))); // < 150

            Assert.Contains("exceed", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "UpdateMaximumCapacity throws ArgumentNullException when new maximum is null")]
        public void UpdateMaximumCapacity_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.UpdateMaximumCapacity(null!));
            Assert.Equal("newMax", ex.ParamName);
        }

        [Fact(DisplayName = "UpdateOccupancy accepts occupancy <= maximum and preserves invariants")]
        public void UpdateOccupancy_Valid_Updates()
        {
            var sa = CreateStorageArea(max: 300, occ: 100);

            sa.UpdateOccupancy(new TeuCapacity(250));

            Assert.Equal(250, sa.CurrentOccupancy.Capacity);
        }

        [Fact(DisplayName = "UpdateOccupancy throws when new occupancy exceeds maximum capacity")]
        public void UpdateOccupancy_ExceedsMax_Throws()
        {
            var sa = CreateStorageArea(max: 300, occ: 100);

            var ex = Assert.Throws<InvalidOperationException>(() =>
                sa.UpdateOccupancy(new TeuCapacity(400)));

            Assert.Contains("exceed", ex.Message, StringComparison.InvariantCultureIgnoreCase);
        }

        [Fact(DisplayName = "UpdateOccupancy throws ArgumentNullException when new occupancy is null")]
        public void UpdateOccupancy_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.UpdateOccupancy(null!));
            Assert.Equal("newOcc", ex.ParamName);
        }

        [Fact(DisplayName = "UpdateLocation replaces location when a valid value is provided")]
        public void UpdateLocation_Valid_Updates()
        {
            var sa = CreateStorageArea(terminal: "Terminal A", berthCode: "Yard 1");
            var newLoc = new Location("Terminal D", "Warehouse 2");

            sa.UpdateLocation(newLoc);

            Assert.Same(newLoc, sa.Location);
        }

        [Fact(DisplayName = "UpdateLocation throws ArgumentNullException when new location is null")]
        public void UpdateLocation_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.UpdateLocation(null!));
            Assert.Equal("newLocation", ex.ParamName);
        }

        [Theory(DisplayName = "UpdateComplementaryInformation trims whitespace and stores null for empty input")]
        [InlineData("   Important notes   ", "Important notes")]
        [InlineData("", null)]
        [InlineData("   ", null)]
        [InlineData(null, null)]
        public void UpdateComplementaryInformation_TrimsOrNull(string? input, string? expected)
        {
            var sa = CreateStorageArea(info: "initial");

            sa.UpdateComplementaryInformation(input);

            Assert.Equal(expected, sa.ComplementaryInformation);
        }

        [Fact(DisplayName = "UpdateType replaces storage type successfully")]
        public void UpdateType_Updates()
        {
            var sa = CreateStorageArea(type: StorageType.Yard);
            sa.UpdateType(StorageType.Warehouse);
            Assert.Equal(StorageType.Warehouse, sa.Type);
        }

        [Fact(DisplayName = "AddDock adds dock when not already present")]
        public void AddDock_AddsUnique()
        {
            var sa = CreateStorageArea();
            var dock = CreateDock("D1");

            sa.AddDock(dock);

            Assert.Single(sa.Docks);
            Assert.Contains(dock, sa.Docks);
        }

        [Fact(DisplayName = "AddDock does not add duplicates with same Id")]
        public void AddDock_Duplicate_NoEffect()
        {
            var sa = CreateStorageArea();
            var dock1 = CreateDock("D1");
            var dock2SameId = CreateDock("D1"); // different instance, same ID

            sa.AddDock(dock1);
            sa.AddDock(dock2SameId);

            Assert.Single(sa.Docks);
        }

        [Fact(DisplayName = "AddDock throws ArgumentNullException when dock is null")]
        public void AddDock_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.AddDock(null!));
            Assert.Equal("dock", ex.ParamName);
        }

        [Fact(DisplayName = "RemoveDock returns true when dock instance is removed; false otherwise")]
        public void RemoveDock_RemovesByInstance()
        {
            var sa = CreateStorageArea();
            var dock = CreateDock("D1");
            sa.AddDock(dock);

            var removed = sa.RemoveDock(dock);
            var removedAgain = sa.RemoveDock(dock);

            Assert.True(removed);
            Assert.False(removedAgain);
            Assert.Empty(sa.Docks);
        }

        [Fact(DisplayName = "RemoveDock throws ArgumentNullException when dock is null")]
        public void RemoveDock_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.RemoveDock(null!));
            Assert.Equal("dock", ex.ParamName);
        }

        [Fact(DisplayName = "SetDocks replaces the entire docks list")]
        public void SetDocks_ReplacesList()
        {
            var sa = CreateStorageArea();
            var d1 = CreateDock("D1");
            var d2 = CreateDock("D2");

            sa.SetDocks([d1, d2]);

            Assert.Equal(2, sa.Docks.Count);
            Assert.Contains(d1, sa.Docks);
            Assert.Contains(d2, sa.Docks);
        }

        [Fact(DisplayName = "SetDocks throws ArgumentNullException when list is null")]
        public void SetDocks_Null_Throws()
        {
            var sa = CreateStorageArea();
            var ex = Assert.Throws<ArgumentNullException>(() => sa.SetDocks(null!));
            Assert.Equal("docks", ex.ParamName);
        }

        [Fact(DisplayName = "ToString includes Id, Type, Location and occupancy summary")]
        public void ToString_IncludesKeyFields()
        {
            var sa = CreateStorageArea(id: "SA-T", type: StorageType.Warehouse, max: 300, occ: 123, "Terminal Z", 
                "West", info: "info");
            var s = sa.ToString();

            Assert.Contains("SA-T", s);
            Assert.Contains(nameof(StorageType.Warehouse), s);
            Assert.Contains("Terminal Z", s);
            Assert.Contains("123", s);
            Assert.Contains("300", s);
        }

        // ---------- Helpers ----------

        private static StorageArea CreateStorageArea(
            string id = "SA-DEF",
            StorageType type = StorageType.Yard,
            int max = 500,
            int occ = 50,
            string terminal = "Terminal A", 
            string berthCode = "North",
            string? info = null)
        {
            return new StorageArea(new StringId<StorageArea>(id),
                type,
                new TeuCapacity(max),
                new TeuCapacity(occ),
                new Location(terminal, berthCode),
                info);
        }

        private static Dock CreateDock(string id)
        {
            return new Dock(new StringId<Dock>(id),
                            new Name("Dock Name"),
                            lengthM: 200,
                            depthM: 12,
                            maxDraftM: 10,
                            location: new Location("Somewhere", "Else"));
        }
    }
}
