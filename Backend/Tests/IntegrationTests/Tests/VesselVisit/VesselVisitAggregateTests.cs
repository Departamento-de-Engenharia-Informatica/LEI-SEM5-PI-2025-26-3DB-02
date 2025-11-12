using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.VesselVisit
{
    /// Integration tests for the VesselVisit aggregate at the **Aggregate level**.
    /// SUT = Aggregate (black-box).
    /// 
    /// Layers involved per test:
    /// VesselVisitService (Application)
    ///   → IVesselVisitRepository / IDockRepository / IUnitOfWork (Infra)
    ///     → APBA_PortManagementDbContext (EF Core / SQLite in-memory)
    ///       → Domain (VesselVisit + VOs + Manifests/Crew)
    ///         → SQLite in-memory DB (via IntegrationTestsWebApplicationFactory)
    /// 
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers for the selected profile (e.g., "dev"/"test")
    ///     → Optional manual seeders executed within the same in-memory context
    public class VesselVisitAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public VesselVisitAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create persists with schedule, dock and one manifest")]
        public async Task Create_Persists_Minimal_Valid()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-100"), new Name("Main", "Quay"),
                        300, 16, 14, new Location("T1", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselVisitService>();
            var repo = sp.GetRequiredService<IVesselVisitRepository>();

            var dto = BuildCreatingVisit(
                id: "VV-1",
                dockId: "D-100",
                eta: DateTime.UtcNow.AddHours(6),
                etd: DateTime.UtcNow.AddHours(24),
                manifests: [Manifest("M-1")],
                crew: Crew(2, "123456789", "987654321")
            );

            var created = await app.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal("VV-1", created.Id);
            Assert.Equal(Status.InProgress, created.Status);

            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.VesselVisits.VesselVisit>("VV-1"));
            Assert.NotNull(reloaded);
            Assert.Equal("D-100", reloaded.AssignedDock.AsString());
            Assert.Single(reloaded.CargoManifests);
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create fails when dock does not exist")]
        public async Task Create_Fails_When_Dock_Missing()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselVisitService>();

            var dto = BuildCreatingVisit(
                id: "VV-NODOCK",
                dockId: "D-404",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(10),
                manifests: [Manifest("M-1")],
                crew: Crew(1, "111111111")
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(dto));
            Assert.Contains("does not exist", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create fails with duplicate manifest Ids")]
        public async Task Create_Fails_Duplicate_Manifest_Ids()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-101"), new Name("East", "Pier"),
                        250, 14, 12, new Location("T1", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselVisitService>();

            var dto = BuildCreatingVisit(
                id: "VV-DUPMAN",
                dockId: "D-101",
                eta: DateTime.UtcNow.AddHours(1),
                etd: DateTime.UtcNow.AddHours(5),
                manifests: [Manifest("M-1"), Manifest("M-1")],
                crew: Crew(1, "123456789")
            );

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(dto));
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create fails with duplicate crew and mismatched declared count")]
        public async Task Create_Fails_Duplicate_Crew_And_Mismatch()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-202"), new Name("Crew", "Dock"),
                        220, 13, 11, new Location("T1", "B4")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselVisitService>();

            var crew = new CrewInformationDto(
                captainName: "Captain Nemo",
                crewMembersNumber: 3f,
                crewMembers:
                [
                    CrewMember("555555555"),
                    CrewMember("555555555")
                ]
            );

            var dto = BuildCreatingVisit(
                id: "VV-DUPCREW",
                dockId: "D-202",
                eta: DateTime.UtcNow.AddHours(3),
                etd: DateTime.UtcNow.AddHours(8),
                manifests: [Manifest("M-1")],
                crew: crew
            );

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(dto));
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create fails when any manifest has duplicated container Ids")]
        public async Task Create_Fails_Duplicate_Containers_In_Manifest()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-103"), new Name("South", "Quay"),
                        280, 15, 13, new Location("T2", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselVisitService>();

            // Use a valid ISO 6346 code so this fails due to duplication, not format/check-digit.
            var manifest = Manifest("M-CTN", containers: [Container("MAEU7654320"), Container("MAEU7654320")]);

            var dto = BuildCreatingVisit(
                id: "VV-DUPCTN",
                dockId: "D-103",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(12),
                manifests: [manifest],
                crew: Crew(1, "111222333")
            );

            await Assert.ThrowsAsync<ArgumentException>(() => app.AddAsync(dto));
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create with Dangerous cargo enforces security policy")]
        public async Task Create_With_Dangerous_Cargo_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-201"), new Name("Haz", "Pier"),
                        250, 14, 12, new Location("T1", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselVisitService>();

            var dangerous = Manifest("M-HZ", CargoType.Dangerous, [Container("MAEU7654320")]);

            var dto = BuildCreatingVisit(
                id: "VV-HZ",
                dockId: "D-201",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(10),
                manifests: [dangerous],
                crew: DangerousCrew("123456789")
            );

            var created = await app.AddAsync(dto);
            Assert.NotNull(created);
            Assert.Equal("VV-HZ", created.Id);
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Create fails when registering a Vessel Visit with an existing ID")]
        public async Task AddAsync_Fails_When_Id_Already_Exists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-UNI"),
                        new Name("Uni", "Dock"),
                        lengthM: 200, depthM: 14, maxDraftM: 12,
                        new Location("T1", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselVisitService>();

            var dto1 = BuildDto(
                id: "VV-UNIQ",
                dockId: "D-UNI",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(10)
            );
            var created = await app.AddAsync(dto1);
            Assert.Equal("VV-UNIQ", created.Id);

            var dto2 = BuildDto(
                id: "VV-UNIQ",
                dockId: "D-UNI",
                eta: DateTime.UtcNow.AddHours(3),
                etd: DateTime.UtcNow.AddHours(11)
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(dto2));
            Assert.Contains("already exists", ex.Message, StringComparison.OrdinalIgnoreCase);
            return;

            // Local helper used only inside this test to keep intent clear.
            CreatingVesselVisitDto BuildDto(string id, string dockId, DateTime eta, DateTime etd)
            {
                var manifests = new List<CargoManifestDto>
                {
                    new(
                        id: "M-1",
                        description: "General cargo",
                        cargoType: CargoType.General,
                        containers: []
                    )
                };

                return new CreatingVesselVisitDto(
                    id: id,
                    assignedDockId: dockId,
                    etaUtc: eta,
                    etdUtc: etd,
                    representativeId: "900000001",
                    manifests: manifests,
                    crewInfo: null
                );
            }
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Submit moves InProgress → Submitted")]
        public async Task Submit_Moves_To_Submitted()
        {
            var (app, _) = await SeedVisitAsync("VV-SUB", "D-110");

            var after = await app.SubmitAsync("VV-SUB");
            Assert.NotNull(after);
            Assert.Equal(Status.Submitted, after.Status);
        }

        [Fact(DisplayName = "[VesselVisit/Aggregate] Delete removes visit")]
        public async Task Delete_Removes()
        {
            var (app, repo) = await SeedVisitAsync("VV-DEL", "D-150");
            var deleted = await app.DeleteAsync("VV-DEL");
            Assert.NotNull(deleted);

            var still = await repo.GetByIdAsync(new StringId<Backend.Domain.VesselVisits.VesselVisit>("VV-DEL"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[VesselVisit] GetAll & GetById return data")]
        public async Task GetAll_And_GetById_Work()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-160"), new Name("M", "1"),
                        200, 12, 10, new Location("T1", "B1")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-161"), new Name("M", "2"),
                        200, 12, 10, new Location("T1", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselVisitService>();

            await app.AddAsync(BuildCreatingVisit("VV-G1", "D-160", DateTime.UtcNow.AddHours(1),
                DateTime.UtcNow.AddHours(3),
                [Manifest("M-1")], Crew(1, "111111111")));
            await app.AddAsync(BuildCreatingVisit("VV-G2", "D-161", DateTime.UtcNow.AddHours(2),
                DateTime.UtcNow.AddHours(4),
                [Manifest("M-2")], Crew(1, "222222222")));

            var all = await app.GetAllAsync();
            Assert.True(all.Count >= 2);
            Assert.Contains(all, v => v.Id == "VV-G1");
            Assert.Contains(all, v => v.Id == "VV-G2");

            var one = await app.GetByIdAsync(new StringId<Backend.Domain.VesselVisits.VesselVisit>("VV-G2"));
            Assert.NotNull(one);
            Assert.Equal("VV-G2", one.Id);
        }

        // ---------- Helpers ----------

        private async Task<(VesselVisitService app, IVesselVisitRepository repo)> SeedVisitAsync(
            string id, string dockId)
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>(dockId), new Name("Seed", "Dock"),
                        300, 16, 14, new Location("T1", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselVisitService>();
            var repo = sp.GetRequiredService<IVesselVisitRepository>();

            var dto = BuildCreatingVisit(
                id: id,
                dockId: dockId,
                eta: DateTime.UtcNow.AddHours(6),
                etd: DateTime.UtcNow.AddHours(20),
                manifests: [Manifest("M-S")],
                crew: Crew(1, "123456789")
            );
            await app.AddAsync(dto);

            return (app, repo);
        }

        private static CreatingVesselVisitDto BuildCreatingVisit(
            string id,
            string dockId,
            DateTime eta,
            DateTime etd,
            List<CargoManifestDto> manifests,
            CrewInformationDto crew,
            string representativeId = "900000001")
            => new(
                id: id,
                etaUtc: eta,
                etdUtc: etd,
                assignedDockId: dockId,
                representativeId: representativeId,
                crewInfo: crew,
                manifests: manifests
            );

        private static CargoManifestDto Manifest(
            string id,
            CargoType cargoType = CargoType.General,
            List<ContainerDto>? containers = null)
            => new(
                id: id,
                description: "manifest",
                cargoType: cargoType,
                containers: containers ?? [Container("MAEU7654320")]
            );

        private static ContainerSpaceDto Space(int bay = 1, int row = 1, int tier = 1) => new(bay, row, tier);

        private static ContainerDto Container(string id)
            => new(id: id, description: "container", space: Space());

        private static CrewMemberDto CrewMember(string citizenNumber, string role = "Seaman")
            => new(citizenNumber, new Name("Crew", $"{citizenNumber}"), role);

        private static CrewInformationDto Crew(float declaredCount, params string[] citizenNumbers)
            => new(
                captainName: "Captain Nemo",
                crewMembersNumber: declaredCount,
                crewMembers: citizenNumbers.Select(n => CrewMember(n)).ToList(),
                securityOfficers: null
            );

        private static CrewInformationDto DangerousCrew(params string[] citizenNumbers)
            => new(
                captainName: "Captain Nemo",
                crewMembersNumber: citizenNumbers.Length,
                crewMembers: citizenNumbers.Select(n => CrewMember(n)).ToList(),
                securityOfficers: [new Name("John", "Wick")]
            );
    }
}
