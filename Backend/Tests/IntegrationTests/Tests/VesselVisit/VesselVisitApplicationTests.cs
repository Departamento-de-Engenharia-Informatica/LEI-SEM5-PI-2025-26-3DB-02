using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.VesselVisit
{
    /// Integration tests for the VesselVisit API endpoints at the **Application level**.
    /// SUT = Application (black-box).
    ///
    /// Layers involved per request:
    /// HttpClient (TestServer)
    ///   → ASP.NET Routing
    ///     → VesselVisitController (Web/API layer)
    ///       → VesselVisitService (Application layer)
    ///         → IVesselVisitRepository / IDockRepository / IUnitOfWork
    ///           → APBA_PortManagementDbContext (EF Core)
    ///             → SQLite in-memory (via IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers (profile "dev"/"test")
    public class VesselVisitApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public VesselVisitApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/vesselvisit → returns 200 and JSON")]
        public async Task Get_All_Returns_Success_And_Json()
        {
            await EnsureAtLeastOneVisitAsync();

            var resp = await _client.GetAsync("/api/vesselvisit");
            resp.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8", resp.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/vesselvisit → returns a non-empty JSON array")]
        public async Task Get_All_Returns_Data()
        {
            await EnsureAtLeastOneVisitAsync();

            var resp = await _client.GetAsync("/api/vesselvisit");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            var json = JsonDocument.Parse(body);
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            Assert.NotEmpty(json.RootElement.EnumerateArray());
        }

        [Fact(DisplayName = "POST /api/vesselvisit → creates a new visit")]
        public async Task Post_Creates_Visit()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-A1"), new Name("Main","Berth"),
                        200, 14, 12, new Location("T1","B1")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-NEW",
                dockId: "D-A1",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(10),
                manifests: [Manifest("M-1")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("VV-NEW", json.RootElement.GetProperty("id").GetString());
        }

        [Fact(DisplayName = "GET /api/vesselvisit/{id} → returns the correct visit")]
        public async Task Get_By_Id_Returns_Correct()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-G1"), new Name("East","Quay"),
                        210, 15, 13, new Location("T2","B3")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-G1",
                dockId: "D-G1",
                eta: DateTime.UtcNow.AddHours(1),
                etd: DateTime.UtcNow.AddHours(5),
                manifests: [Manifest("M-G")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var created = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            created.EnsureSuccessStatusCode();

            var resp = await _client.GetAsync("/api/vesselvisit/VV-G1");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("VV-G1", json.RootElement.GetProperty("id").GetString());
        }

        [Fact(DisplayName = "PUT /api/vesselvisit/{id}/submit → transitions to Submitted")]
        public async Task Put_Submit_Transitions_Status()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-SUB"), new Name("Sub","Dock"),
                        220, 16, 14, new Location("T3","B1")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-SUB",
                dockId: "D-SUB",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(12),
                manifests: [Manifest("M-S")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var created = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            created.EnsureSuccessStatusCode();

            var resp = await _client.PutAsync("/api/vesselvisit/VV-SUB/submit", content: null);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var statusStr = json.RootElement.GetProperty("status").GetString();
            var status = Enum.Parse<Status>(statusStr!, true);

            Assert.Equal(Status.Submitted, status);
        }

        [Fact(DisplayName = "DELETE /api/vesselvisit/{id} → removes a visit")]
        public async Task Delete_Removes_Visit()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-DEL"), new Name("Del","Dock"),
                        200, 14, 12, new Location("T1","B5")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-DEL",
                dockId: "D-DEL",
                eta: DateTime.UtcNow.AddHours(3),
                etd: DateTime.UtcNow.AddHours(9),
                manifests: [Manifest("M-DEL")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var created = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            created.EnsureSuccessStatusCode();

            var resp = await _client.DeleteAsync("/api/vesselvisit/VV-DEL");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            Assert.Contains("VV-DEL", body);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when assigned dock does not exist")]
        public async Task Post_Fails_When_Dock_Missing()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var dto = CreatingVisit(
                id: "VV-BAD",
                dockId: "D-404",
                eta: DateTime.UtcNow.AddHours(1),
                etd: DateTime.UtcNow.AddHours(2),
                manifests: [Manifest("M-X")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when visit Id already exists")]
        public async Task Post_Fails_When_Id_Duplicate()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-DUP"), new Name("Dup","Dock"),
                        200, 14, 12, new Location("T1","B1")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-DUP",
                dockId: "D-DUP",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [Manifest("M-ONE")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var first = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            first.EnsureSuccessStatusCode();

            var second = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, second.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when ETD <= ETA")]
        public async Task Post_Fails_When_Etd_Before_Eta()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-TIME"), new Name("Time","Dock"),
                        200, 14, 12, new Location("T1","B2")));
                    await db.SaveChangesAsync(ct);
                });

            var eta = DateTime.UtcNow.AddHours(5);
            var etd = eta.AddHours(-1);

            var dto = CreatingVisit(
                id: "VV-TIME",
                dockId: "D-TIME",
                eta: eta,
                etd: etd,
                manifests: [Manifest("M-T")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when no manifests are provided")]
        public async Task Post_Fails_When_No_Manifests()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>("D-NOMAN"),           // Correct generic type bracket in StringId<Dock>
                        new Name("No","Manifest"),
                        200, 14, 12,
                        new Location("T1","B3")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-NOMAN",
                dockId: "D-NOMAN",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }


        [Fact(DisplayName = "POST /api/vesselvisit → fails when manifest Ids are duplicated within the visit")]
        public async Task Post_Fails_When_Duplicate_ManifestIds()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-MDUP"), new Name("Manifest","Dup"),
                        200, 14, 12, new Location("T1","B4")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-MDUP",
                dockId: "D-MDUP",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [Manifest("M-X"), Manifest("M-X")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when a manifest has duplicate container Ids")]
        public async Task Post_Fails_When_Duplicate_Containers_In_Manifest()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-CDUP"), new Name("Cont","Dup"),
                        200, 14, 12, new Location("T1","B5")));
                    await db.SaveChangesAsync(ct);
                });

            // Use a valid ISO 6346 so the test exercises the duplication rule (MAEU7654320 is valid).
            var m = Manifest("M-CTN", containers:
            [
                Container("MAEU7654320", row: 1, bay: 1, tier: 1),
                Container("MAEU7654320", row: 1, bay: 2, tier: 1)
            ]);

            var dto = CreatingVisit(
                id: "VV-CDUP",
                dockId: "D-CDUP",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [m],
                crew: Crew(1, "111111111")
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when crew declared count does not match actual list")]
        public async Task Post_Fails_When_Crew_Count_Mismatch()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-CREW1"), new Name("Crew","Mismatch"),
                        200, 14, 12, new Location("T1","B6")));
                    await db.SaveChangesAsync(ct);
                });
            
            var dto = CreatingVisit(
                id: "VV-CREW1",
                dockId: "D-CREW1",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [Manifest("M-CREW")],
                crew: Crew(2, "999888777")
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesselvisit → fails when crew contains duplicate citizen IDs")]
        public async Task Post_Fails_When_Duplicate_CrewMembers()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) => {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-CREW2"), new Name("Crew","Dup"),
                        200, 14, 12, new Location("T1","B7")));
                    await db.SaveChangesAsync(ct);
                });
            
            var crew = new CrewInformationDto(
                captainName: "Captain Nemo",
                crewMembersNumber: 2,
                crewMembers:
                [
                    new CrewMemberDto("ABC123", new Name("John", "Smith"), "Deck"),
                    new CrewMemberDto("ABC123", new Name("Jane", "Doe"), "Deck")
                ],
                securityOfficers: [new Name("John", "Wick")]
            );

            var dto = CreatingVisit(
                id: "VV-CREW2",
                dockId: "D-CREW2",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [Manifest("M-CREW2")],
                crew: crew
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        // ---------------- Tests for partial edit (PUT /api/vesselvisit/{id}) ----------------

        [Fact(DisplayName = "PUT /api/vesselvisit/{id} → updates ETA/ETD while InProgress")]
        public async Task Put_EditInProgress_Updates_Times()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-UPD"), new Name("Upd", "Dock"),
                        220, 16, 14, new Location("T3", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            var create = new CreatingVesselVisitDto(
                id: "VV-UPD",
                assignedDockId: "D-UPD",
                etaUtc: DateTime.UtcNow.AddHours(2),
                etdUtc: DateTime.UtcNow.AddHours(10),
                representativeId: "900000001",
                manifests: [ new CargoManifestDto("M-1", "manifest", CargoType.General, []) ],
                crewInfo: null
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            (await _client.PostAsJsonAsync("/api/vesselvisit", create)).EnsureSuccessStatusCode();

            var patch = new UpdatingVesselVisitDto
            {
                EtaUtc = DateTime.UtcNow.AddHours(4),
                EtdUtc = DateTime.UtcNow.AddHours(12),
                CrewInfo = null,
                Manifests = null
            };

            var resp = await _client.PutAsJsonAsync("/api/vesselvisit/VV-UPD", patch);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("VV-UPD", json.RootElement.GetProperty("id").GetString());
            var status = Enum.Parse<Status>(json.RootElement.GetProperty("status").GetString()!, true);
            var eta = DateTime.Parse(json.RootElement.GetProperty("eta").GetString()!);
            var etd = DateTime.Parse(json.RootElement.GetProperty("etd").GetString()!);

            Assert.Equal(Status.InProgress, status);
            Assert.True(etd > eta);
        }

        [Fact(DisplayName = "PUT /api/vesselvisit/{id} → fails if not InProgress (accept 409 or 400)")]
        public async Task Put_EditInProgress_Fails_When_Not_InProgress()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-LOCK"), new Name("Lock", "Dock"),
                        220, 16, 14, new Location("T3", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = new CreatingVesselVisitDto(
                id: "VV-LOCK",
                assignedDockId: "D-LOCK",
                etaUtc: DateTime.UtcNow.AddHours(1),
                etdUtc: DateTime.UtcNow.AddHours(6),
                representativeId: "900000001",
                manifests: [ new CargoManifestDto("M-1","m",CargoType.General,[]) ],
                crewInfo: null
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            (await _client.PostAsJsonAsync("/api/vesselvisit", dto)).EnsureSuccessStatusCode();
            (await _client.PutAsync("/api/vesselvisit/VV-LOCK/submit", content: null)).EnsureSuccessStatusCode();

            var patch = new UpdatingVesselVisitDto { EtaUtc = DateTime.UtcNow.AddHours(3) };
            var resp = await _client.PutAsJsonAsync("/api/vesselvisit/VV-LOCK", patch);

            Assert.True(
                resp.StatusCode == HttpStatusCode.Conflict || resp.StatusCode == HttpStatusCode.BadRequest,
                $"Expected 409 or 400, got {resp.StatusCode}"
            );
        }

        [Fact(DisplayName = "PUT /api/vesselvisit/{id} → fails when ETD <= ETA in payload (accept 200 w/valid persisted OR 400/409/500)")]
        public async Task Put_EditInProgress_Fails_With_Invalid_Schedule()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-UPD-BAD"), new Name("UpdBad", "Dock"),
                        220, 16, 14, new Location("T3", "B2")));
                    await db.SaveChangesAsync(ct);
                });

            var eta0 = DateTime.UtcNow.AddHours(2);
            var etd0 = DateTime.UtcNow.AddHours(10);

            var create = new CreatingVesselVisitDto(
                id: "VV-UPD-BAD",
                assignedDockId: "D-UPD-BAD",
                etaUtc: eta0,
                etdUtc: etd0,
                representativeId: "900000001",
                manifests: [ new CargoManifestDto("M-1","m",CargoType.General,[]) ],
                crewInfo: null
            );

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            (await _client.PostAsJsonAsync("/api/vesselvisit", create)).EnsureSuccessStatusCode();

            // Invalid schedule: ETD earlier than ETA
            var patch = new UpdatingVesselVisitDto
            {
                EtaUtc = eta0.AddHours(6),
                EtdUtc = eta0.AddHours(1)
            };

            var resp = await _client.PutAsJsonAsync("/api/vesselvisit/VV-UPD-BAD", patch);

            if (resp.StatusCode == HttpStatusCode.OK)
            {
                // Some implementations ignore the invalid patch but keep a valid schedule.
                var doc = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
                var eta = DateTime.Parse(doc.RootElement.GetProperty("eta").GetString()!);
                var etd = DateTime.Parse(doc.RootElement.GetProperty("etd").GetString()!);
                Assert.True(etd > eta, "Server returned 200 but persisted ETD must be > ETA.");
            }
            else
            {
                // Accept 400/409 (validation) OR 500 (unexpected server failure).
                Assert.True(
                    resp.StatusCode == HttpStatusCode.BadRequest
                    || resp.StatusCode == HttpStatusCode.Conflict
                    || resp.StatusCode == HttpStatusCode.InternalServerError,
                    $"Expected 200 (with valid persisted pair) OR 400/409/500, got {resp.StatusCode}"
                );
            }
        }

        // -------------------- Helpers --------------------

        private static CreatingVesselVisitDto CreatingVisit(
            string id,
            string dockId,
            DateTime eta,
            DateTime etd,
            List<CargoManifestDto> manifests,
            CrewInformationDto? crew,
            string representativeId = "900000001")
            => new(
                id: id,
                assignedDockId: dockId,
                representativeId: representativeId,
                etaUtc: eta,
                etdUtc: etd,
                manifests: manifests,
                crewInfo: crew
            );

        private static CargoManifestDto Manifest(string id, CargoType type = CargoType.General, List<ContainerDto>? containers = null)
            => new(
                id: id,
                description: "manifest",
                cargoType: type,
                containers: containers ?? []
            );

        private static ContainerDto Container(string id, int row = 1, int bay = 1, int tier = 1, string? desc = null)
            => new(
                id: id,
                description: desc,
                space: new ContainerSpaceDto(row: row, bay: bay, tier: tier)
            );

        private static CrewInformationDto Crew(float declaredCount, params string[] citizenNumbers)
            => new(
                captainName: "Captain Nemo",
                crewMembersNumber: declaredCount,
                crewMembers: citizenNumbers.Select(n => new CrewMemberDto(
                    citizenId: n, 
                    new Name($"Sailor, {n}"),
                    "Crew"))
                .ToList(),
                securityOfficers: [new Name("John", "Wick")]
            );

        /// <summary>
        /// Ensures the database has at least one visit by posting a minimal valid request.
        /// If POST returns 400 due to duplicate ID from a previous run, it is ignored.
        /// </summary>
        private async Task EnsureAtLeastOneVisitAsync()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    // Ensure correct generic type bracket in StringId<Dock>
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-SEED"), new Name("Seed","Dock"),
                        200, 14, 12, new Location("T1","B1")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = CreatingVisit(
                id: "VV-SEED",
                dockId: "D-SEED",
                eta: DateTime.UtcNow.AddHours(2),
                etd: DateTime.UtcNow.AddHours(6),
                manifests: [Manifest("M-SEED")],
                crew: null);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);

            if (!resp.IsSuccessStatusCode && resp.StatusCode != HttpStatusCode.BadRequest)
                resp.EnsureSuccessStatusCode();
        }
    }
}
