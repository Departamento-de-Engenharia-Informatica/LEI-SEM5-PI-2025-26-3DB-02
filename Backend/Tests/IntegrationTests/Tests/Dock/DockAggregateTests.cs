using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Dock
{
    /// <summary>
    /// Integration tests for the Dock API endpoints at the **Application level**.
    /// SUT = Application (black-box).
    ///
    /// Layers involved per request:
    /// HttpClient (TestServer)
    ///   → ASP.NET Routing
    ///     → DockController (Web/API layer)
    ///       → DockService (Application layer)
    ///         → IDockRepository / IVesselTypeRepository / IUnitOfWork (Infrastructure abstraction)
    ///           → APBA_PortManagementDbContext (EF Core)
    ///             → SQLite in-memory (via IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers (profile "dev"/"test")
    /// </summary>
    public class DockAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public DockAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[Dock/Aggregate] UpdateDimensions persists changes through Service → Repo → EF")]
        public async Task UpdateDimensions_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-1"),
                        new Name("Main", "Berth"),
                        lengthM: 100, depthM: 12, maxDraftM: 10,
                        new Location("T1", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();
            var repo = sp.GetRequiredService<IDockRepository>();

            var updated = await service.UpdateDimensionsAsync("D-1", lengthM: 150, depthM: 13, maxDraftM: 11);

            Assert.NotNull(updated);
            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-1"));
            Assert.NotNull(reloaded);
            Assert.Equal(150, reloaded.LengthM);
            Assert.Equal(13, reloaded.DepthM);
            Assert.Equal(11, reloaded.MaxDraftM);
        }

        [Fact(DisplayName = "[Dock/Aggregate] UpdateLocation changes terminal/berth and is persisted")]
        public async Task UpdateLocation_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-2"),
                        new Name("North", "Pier"),
                        lengthM: 120, depthM: 14, maxDraftM: 12,
                        new Location("T1", "B7")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();
            var repo = sp.GetRequiredService<IDockRepository>();

            var updated = await service.UpdateLocationAsync("D-2", terminal: "T2", berth: "B3");

            Assert.NotNull(updated);
            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-2"));
            Assert.Equal("T2", reloaded!.Location.TerminalName);
            Assert.Equal("B3", reloaded.Location.BerthCode);
        }

        [Fact(DisplayName = "[Dock/Aggregate] SetUnavailability fails when Availability is Active")]
        public async Task SetUnavailability_WhenActive_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-3"),
                        new Name("West", "Dock"),
                        90, 10, 9,
                        new Location("T1", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();

            var window = new UnavailabilityWindowDto(
                DateTime.UtcNow.AddHours(1),
                DateTime.UtcNow.AddHours(5),
                "Maintenance",
                UnavailabilityKind.Maintenance
            );

            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                service.SetUnavailabilityAsync("D-3", window));
        }

        [Fact(DisplayName = "[Dock/Aggregate] GetByVesselType returns docks that allow a given VesselType")]
        public async Task GetByVesselType_Returns_Allowed_Docks()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vt = new Backend.Domain.VesselTypes.VesselType(
                        new Name("Cargo", "Ship"),
                        "General cargo",
                        VesselDimension.Create(200, 32, 40),
                        TeuCapacity.Create(1000));

                    var dock = new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-4"),
                        new Name("East", "Quay"),
                        lengthM: 220, depthM: 15, maxDraftM: 13,
                        new Location("T3", "B1"));

                    dock.AddAllowedVesselType(vt);

                    db.VesselTypes.Add(vt);
                    db.Docks.Add(dock);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();

            var docks = await service.GetByVesselTypeAsync("Cargo Ship");

            Assert.NotNull(docks);
            Assert.NotEmpty(docks);
            Assert.Contains(docks, d => d.Id == "D-4");
        }

        [Fact(DisplayName = "[Dock/Aggregate] Delete removes dock from persistence")]
        public async Task Delete_Removes_Dock()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-5"),
                        new Name("South", "Arm"),
                        lengthM: 80, depthM: 9, maxDraftM: 8,
                        new Location("T2", "B9")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();
            var repo = sp.GetRequiredService<IDockRepository>();

            var deleted = await service.DeleteAsync(new StringId<Backend.Domain.Docks.Dock>("D-5"));

            Assert.NotNull(deleted);
            var still = await repo.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-5"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[Dock] GetAllAsync returns persisted docks")]
        public async Task GetAllAsync_Returns_All_Docks()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-A"), new Name("Main", "Berth"), 100, 12, 10,
                        new Location("T1", "B1")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-B"), new Name("East", "Quay"), 120, 14, 12,
                        new Location("T2", "B3")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<DockService>();

            var list = await service.GetAllAsync();

            Assert.NotNull(list);
            Assert.True(list.Count >= 2);
            Assert.Contains(list, d => d.Id == "D-A");
            Assert.Contains(list, d => d.Id == "D-B");
        }

        [Fact(DisplayName = "[Dock] GetByIdAsync returns specific dock or null")]
        public async Task GetByIdAsync_Returns_Dock_Or_Null()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-C"), new Name("North", "Pier"),
                        90, 10, 9, new Location("T1", "B7")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();

            var found = await service.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-C"));
            var missing = await service.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-404"));

            Assert.NotNull(found);
            Assert.Equal("D-C", found.Id);
            Assert.Null(missing);
        }

        [Fact(DisplayName = "[Dock] AddAsync creates and persists a new dock")]
        public async Task AddAsync_Creates_Dock()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();
            var repo = sp.GetRequiredService<IDockRepository>();

            var dto = BuildCreatingDockDto(
                id: "D-NEW",
                nameFirst: "South",
                nameLast: "Arm",
                terminal: "T3",
                berth: "B9",
                lengthM: 130,
                depthM: 15,
                maxDraftM: 13
            );

            var created = await service.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal("D-NEW", created.Id);
            Assert.Equal(130, created.LengthM);
            Assert.Equal(15, created.DepthM);
            Assert.Equal(13, created.MaxDraftM);

            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-NEW"));
            Assert.NotNull(reloaded);
        }

        [Fact(DisplayName = "[Dock] AddAsync fails when id already exists")]
        public async Task AddAsync_Duplicate_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-DUP"), new Name("West", "Dock"), 80, 9, 8,
                        new Location("T1", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<DockService>();

            var duplicate = BuildCreatingDockDto(
                id: "D-DUP",
                nameFirst: "West",
                nameLast: "Dock",
                terminal: "T1",
                berth: "B2",
                lengthM: 81,
                depthM: 9,
                maxDraftM: 8
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => service.AddAsync(duplicate));
            Assert.Contains("already exists", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "[Dock] AddAsync links allowed VesselTypes when provided")]
        public async Task AddAsync_Adds_Allowed_VesselTypes()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Cargo", "Ship"),
                        "General cargo",
                        VesselDimension.Create(200, 32, 40),
                        TeuCapacity.Create(1000)));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<DockService>();
            var repo = sp.GetRequiredService<IDockRepository>();

            var dto = BuildCreatingDockDtoWithAllowed(
                id: "D-ALLOWED",
                nameFirst: "Allowed",
                nameLast: "Dock",
                terminal: "T9",
                berth: "B9",
                lengthM: 220,
                depthM: 16,
                maxDraftM: 14,
                allowedVesselTypeNames: [new Name("Cargo", "Ship")]
            );

            var created = await service.AddAsync(dto);
            Assert.NotNull(created);

            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.Docks.Dock>("D-ALLOWED"));
            Assert.NotNull(reloaded);
            Assert.Contains(reloaded.AllowedVesselTypes, vt => vt.Id.Equals(new Name("Cargo", "Ship")));
        }

        [Fact(DisplayName = "[Dock] AddAsync fails if an allowed VesselType does not exist")]
        public async Task AddAsync_Unknown_Allowed_VesselType_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<DockService>();

            var dto = BuildCreatingDockDtoWithAllowed(
                id: "D-BADVT",
                nameFirst: "Bad",
                nameLast: "Vt",
                terminal: "T0",
                berth: "B0",
                lengthM: 100,
                depthM: 12,
                maxDraftM: 10,
                allowedVesselTypeNames: [new Name("Not", "Existing")]
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => service.AddAsync(dto));
            Assert.Contains("not found", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        // Helpers (DTO builders)
        private static CreatingDockDto BuildCreatingDockDto(
            string id,
            string nameFirst,
            string nameLast,
            string terminal,
            string berth,
            float lengthM,
            float depthM,
            float maxDraftM,
            AvailabilityType availability = AvailabilityType.Active,
            UnavailabilityWindowDto? unavailability = null,
            List<ResourceDto>? resources = null)
        {
            var name = new Name(nameFirst, nameLast);
            var location = new Location(terminal, berth);

            return new CreatingDockDto(
                id: id,
                name: name,
                lengthM: lengthM,
                depthM: depthM,
                maxDraftM: maxDraftM,
                location: location,
                availability: availability,
                unavailability: unavailability,
                resources: resources,
                allowedVesselTypes: null
            );
        }

        private static CreatingDockDto BuildCreatingDockDtoWithAllowed(
            string id,
            string nameFirst,
            string nameLast,
            string terminal,
            string berth,
            float lengthM,
            float depthM,
            float maxDraftM,
            IEnumerable<Name> allowedVesselTypeNames,
            AvailabilityType availability = AvailabilityType.Active,
            UnavailabilityWindowDto? unavailability = null,
            List<ResourceDto>? resources = null)
        {
            var name = new Name(nameFirst, nameLast);
            var location = new Location(terminal, berth);

            var allowed = allowedVesselTypeNames.Distinct()
                .Select(n =>
                    new VesselTypeDto(
                        id: n,
                        description: "allowed-placeholder",
                        VesselDimension.Create(1, 1, 1),
                        TeuCapacity.Create(1)
                    ))
                .ToList();

            return new CreatingDockDto(
                id: id,
                name: name,
                lengthM: lengthM,
                depthM: depthM,
                maxDraftM: maxDraftM,
                location: location,
                availability: availability,
                unavailability: unavailability,
                resources: resources,
                allowedVesselTypes: allowed
            );
        }
    }
}
