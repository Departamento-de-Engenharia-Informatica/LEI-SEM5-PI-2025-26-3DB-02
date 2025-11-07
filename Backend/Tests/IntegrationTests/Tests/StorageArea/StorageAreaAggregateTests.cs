using System;
using System.Collections.Generic;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.StorageArea
{
    /// <summary>
    /// Integration tests for the StorageArea aggregate at the **Aggregate level**.
    /// SUT = Aggregate (black-box).
    /// 
    /// Layers involved per test:
    /// StorageAreaService (Application Layer)
    ///   → IStorageAreaRepository / IDockRepository / IUnitOfWork (Infrastructure Abstractions)
    ///     → APBA_PortManagementDbContext (EF Core)
    ///       → Domain Aggregate (StorageArea, Value Objects, association with Dock)
    ///         → SQLite in-memory DB (via IntegrationTestsWebApplicationFactory)
    /// 
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers for the selected profile (e.g., "dev"/"test")
    ///     → Optional manual seeders executed within the same in-memory context
    /// </summary>
    public class StorageAreaAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public StorageAreaAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Create persists with trimmed info")]
        public async Task Create_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<StorageAreaService>();
            var repo = sp.GetRequiredService<IStorageAreaRepository>();

            var dto = BuildCreatingStorageAreaDto(
                id: "SA-1",
                type: StorageType.Yard,
                maxTeu: 500,
                occTeu: 100,
                terminal: "T1",
                berth: "Y1",
                complementaryInfo: "  near reefer  ");

            var created = await app.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal("SA-1", created.Id);

            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-1"));
            Assert.NotNull(reloaded);
            Assert.Equal(StorageType.Yard, reloaded.Type);
            Assert.Equal(500, reloaded.MaximumCapacity.Capacity);
            Assert.Equal(100, reloaded.CurrentOccupancy.Capacity);
            Assert.Equal("near reefer", reloaded.ComplementaryInformation);
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Create with docks links only existing docks")]
        public async Task Create_With_Docks_Resolves()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-10"), new Name("Main","Quay"), 
                        100,12,10, new Location("T1","B1")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-11"), new Name("East","Pier"), 
                        110,13,11, new Location("T1","B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<StorageAreaService>();
            var repo = sp.GetRequiredService<IStorageAreaRepository>();

            var dto = BuildCreatingStorageAreaDtoWithDocks(
                id: "SA-2",
                type: StorageType.Warehouse,
                maxTeu: 800,
                occTeu: 200,
                terminal: "T1",
                berth: "W1",
                complementaryInfo: "ok",
                docks:
                [
                    MinimalDockDto("D-10"),
                    MinimalDockDto("D-11")
                ]);

            var created = await app.AddAsync(dto);
            Assert.NotNull(created);

            var after = await repo.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-2"));
            Assert.NotNull(after);
            Assert.Equal(2, after.Docks.Count);
            Assert.Contains(after.Docks, d => d.Id.AsString() == "D-10");
            Assert.Contains(after.Docks, d => d.Id.AsString() == "D-11");
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Create fails when id already exists")]
        public async Task Create_Duplicate_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-DUP",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(10),
                        location: new Location("T1", "Y1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<StorageAreaService>();

            var duplicate = BuildCreatingStorageAreaDto(
                id: "SA-DUP",
                type: StorageType.Yard,
                maxTeu: 120,
                occTeu: 20,
                terminal: "T1",
                berth: "Y1",
                complementaryInfo: "x");

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(duplicate));
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Update capacity/location/info/type persists changes")]
        public async Task Update_Fields_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-U1",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(10),
                        location: new Location("T1","Y1"),
                        complementaryInformation: "old"));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<StorageAreaService>();
            var repo = sp.GetRequiredService<IStorageAreaRepository>();

            var dto = BuildStorageAreaDto(
                id: "SA-U1",
                type: StorageType.Warehouse,       
                maxTeu: 150,
                occTeu: 25,
                terminal: "T2",
                berth: "W8",
                complementaryInfo: "updated");

            var updated = await app.UpdateAsync(dto);
            Assert.NotNull(updated);

            var after = await repo.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-U1"));
            Assert.NotNull(after);
            Assert.Equal(StorageType.Warehouse, after.Type);
            Assert.Equal(150, after.MaximumCapacity.Capacity);
            Assert.Equal(25,  after.CurrentOccupancy.Capacity);
            Assert.Equal("T2", after.Location.TerminalName);
            Assert.Equal("W8", after.Location.BerthCode);
            Assert.Equal("updated", after.ComplementaryInformation);
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Update occupancy > max throws domain error")]
        public async Task Update_Occupancy_Exceeds_Max_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-UO",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(10),
                        location: new Location("T1", "Y1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<StorageAreaService>();

            var bad = BuildStorageAreaDto(
                id: "SA-UO",
                type: StorageType.Yard,
                maxTeu: 100,
                occTeu: 150,               
                terminal: "T1",
                berth: "Y1",
                complementaryInfo: "x");

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.UpdateAsync(bad));
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Update docks when all exist")]
        public async Task Update_Docks_AllExist_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-21"), new Name("Main","Berth"), 
                        100,12,10, new Location("T1","B1")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-22"), new Name("East","Quay"), 
                        120,14,12, new Location("T2","B3")));
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-U2",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(10),
                        location: new Location("T1", "Y1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp     = scope.ServiceProvider;
            var app    = sp.GetRequiredService<StorageAreaService>();
            var repo   = sp.GetRequiredService<IStorageAreaRepository>();

            var dto = BuildStorageAreaDtoWithDocks(
                id: "SA-U2",
                type: StorageType.Yard,
                maxTeu: 100,
                occTeu: 10,
                terminal: "T1",
                berth: "Y1",
                complementaryInfo: "ok",
                docks: [MinimalDockDto("D-21"), MinimalDockDto("D-22")]);

            var updated = await app.UpdateAsync(dto);
            Assert.NotNull(updated);

            var after = await repo.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-U2"));
            Assert.NotNull(after);
            Assert.Equal(2, after.Docks.Count);
            Assert.Contains(after.Docks, d => d.Id.AsString() == "D-21");
            Assert.Contains(after.Docks, d => d.Id.AsString() == "D-22");
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Update docks fails when some do not exist")]
        public async Task Update_Docks_Missing_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-31"), new Name("Main","Quay"), 100,12,10, new Location("T1","B1")));
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-U3",
                        type: StorageType.Warehouse,
                        maximumCapacity: TeuCapacity.Create(300),
                        currentOccupancy: TeuCapacity.Create(50),
                        location: new Location("T1", "W2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<StorageAreaService>();

            var dto = BuildStorageAreaDtoWithDocks(
                id: "SA-U3",
                type: StorageType.Warehouse,
                maxTeu: 300,
                occTeu: 50,
                terminal: "T1",
                berth: "W2",
                complementaryInfo: "x",
                docks: [MinimalDockDto("D-31"), MinimalDockDto("D-404")]); // D-404 não existe

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => app.UpdateAsync(dto));
            Assert.Contains("do not exist", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "[StorageArea/Aggregate] Delete removes storage area from persistence")]
        public async Task Delete_Removes()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-DEL",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(10),
                        location: new Location("T1", "Y1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<StorageAreaService>();
            var repo = sp.GetRequiredService<IStorageAreaRepository>();

            var deleted = await app.DeleteAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-DEL"));
            Assert.NotNull(deleted);

            var still = await repo.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-DEL"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[StorageArea] GetAllAsync returns persisted areas")]
        public async Task GetAll_Returns()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create("SA-A", StorageType.Yard,      TeuCapacity.Create(100), TeuCapacity.Create(10), new Location("T1","Y1")));
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create("SA-B", StorageType.Warehouse, TeuCapacity.Create(200), TeuCapacity.Create(20), new Location("T2","W2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<StorageAreaService>();

            var list = await app.GetAllAsync();
            Assert.NotNull(list);
            Assert.True(list.Count >= 2);
            Assert.Contains(list, a => a.Id == "SA-A");
            Assert.Contains(list, a => a.Id == "SA-B");
        }

        [Fact(DisplayName = "[StorageArea] GetByIdAsync returns specific area or null")]
        public async Task GetById_Returns_Or_Null()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create("SA-X", StorageType.Yard, TeuCapacity.Create(50), TeuCapacity.Create(5), new Location("T1","Y9")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<StorageAreaService>();

            var found  = await app.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-X"));
            var absent = await app.GetByIdAsync(new StringId<Backend.Domain.StorageAreas.StorageArea>("SA-Z"));

            Assert.NotNull(found);
            Assert.Equal("SA-X", found.Id);
            Assert.Null(absent);
        }

        // ---------- Helpers ----------

        private static CreatingStorageAreaDto BuildCreatingStorageAreaDto(
            string id,
            StorageType type,
            int maxTeu,
            int occTeu,
            string terminal,
            string berth,
            string? complementaryInfo = null)
        {
            return new CreatingStorageAreaDto(
                id: id,
                type: type,
                maximumCapacity: TeuCapacity.Create(maxTeu),
                currentOccupancy: TeuCapacity.Create(occTeu),
                location: new Location(terminal, berth),
                complementaryInformation: complementaryInfo,
                docks: null 
            );
        }

        private static CreatingStorageAreaDto BuildCreatingStorageAreaDtoWithDocks(
            string id,
            StorageType type,
            int maxTeu,
            int occTeu,
            string terminal,
            string berth,
            string? complementaryInfo,
            List<DockDto> docks)
        {
            return new CreatingStorageAreaDto(
                id: id,
                type: type,
                maximumCapacity: TeuCapacity.Create(maxTeu),
                currentOccupancy: TeuCapacity.Create(occTeu),
                location: new Location(terminal, berth),
                complementaryInformation: complementaryInfo,
                docks: docks
            );
        }

        private static StorageAreaDto BuildStorageAreaDto(
            string id,
            StorageType type,
            int maxTeu,
            int occTeu,
            string terminal,
            string berth,
            string? complementaryInfo = null)
        {
            return new StorageAreaDto(
                id: id,
                type: type,
                maximumCapacity: TeuCapacity.Create(maxTeu),
                currentOccupancy: TeuCapacity.Create(occTeu),
                location: new Location(terminal, berth),
                complementaryInformation: complementaryInfo,
                docks: new List<DockDto>()
            );
        }

        private static StorageAreaDto BuildStorageAreaDtoWithDocks(
            string id,
            StorageType type,
            int maxTeu,
            int occTeu,
            string terminal,
            string berth,
            string? complementaryInfo,
            List<DockDto> docks)
        {
            return new StorageAreaDto(
                id: id,
                type: type,
                maximumCapacity: TeuCapacity.Create(maxTeu),
                currentOccupancy: TeuCapacity.Create(occTeu),
                location: new Location(terminal, berth),
                complementaryInformation: complementaryInfo,
                docks: docks
            );
        }

        private static DockDto MinimalDockDto(string id)
            => new(
                id: id,
                name: new Name("n","a"),
                lengthM: 1, depthM: 1, maxDraftM: 1,
                location: new Location("T","B"),
                availability: AvailabilityType.Active,
                unavailability: null,
                resources: new(),
                allowedVesselTypes: new()
            );
    }
}