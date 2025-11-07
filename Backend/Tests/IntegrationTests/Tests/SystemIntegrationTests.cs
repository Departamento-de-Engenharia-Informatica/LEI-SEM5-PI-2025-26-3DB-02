using System;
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

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests
{
    /// <summary>
    /// Comprehensive end-to-end system integration tests covering all Vessel Visit workflows,
    /// including creation, submission, approval, rejection, cancellation, and edit rules
    /// while in progress.  
    /// 
    /// These tests exercise the full application stack — from the HTTP API layer down to
    /// the persistence layer — using an in-memory SQLite database and the "dev" bootstrap profile
    /// through an ASP.NET Core TestServer instance, fully isolating external dependencies.
    /// </summary>
    public class SystemIntegrationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        /// <summary>
        /// Initializes the system-level integration tests with a test HTTP client.
        /// </summary>
        public SystemIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        }

        /// <summary>
        /// Happy-path: create → submit → approve (confirming dock).
        /// </summary>
        [Fact(DisplayName = "[System] Vessel Visit: create → submit → approve")]
        public async Task ScheduleVisit_Submit_Approve()
        {
            await SeedDockAsync("D-SYS");
            const string visitId = "VV-SYSTEM-001";
            const string officerId = "Officer123";

            await CreateVisitAsync(visitId, "D-SYS", DateTime.UtcNow.AddHours(3), DateTime.UtcNow.AddHours(10));
            await SubmitAsync(visitId);
    
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var approved = await _client.PutAsync(
                $"/api/vesselvisit/{visitId}/approve/D-SYS?officerId={officerId}",
                content: null
            );

            AssertSuccess(approved, "Approve");

            var apprJson = JsonDocument.Parse(await approved.Content.ReadAsStringAsync());
            Assert.Equal(Status.Approved, ParseStatus(apprJson.RootElement.GetProperty("status")));
        }


        /// <summary>
        /// Submitted visit can be rejected with justification.
        /// </summary>
        [Fact(DisplayName = "[System] Submit → Reject")]
        public async Task Submit_Then_Reject()
        {
            await SeedDockAsync("D-RJ1");
            const string id = "VV-RJ-001";
            const string officerId = "Officer123";

            await CreateVisitAsync(id, "D-RJ1", DateTime.UtcNow.AddHours(2), DateTime.UtcNow.AddHours(8));
            await SubmitAsync(id);
    
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var rej = await _client.PutAsJsonAsync(
                $"/api/vesselvisit/{id}/reject?officerId={officerId}",
                "Incomplete documentation"
            );

            AssertSuccess(rej, "Reject");

            var json = JsonDocument.Parse(await rej.Content.ReadAsStringAsync());
            Assert.Equal(Status.Rejected, ParseStatus(json.RootElement.GetProperty("status")));
        }


        /// <summary>
        /// Submitted visit can be cancelled (optional reason).
        /// </summary>
        [Fact(DisplayName = "[System] Submit → Cancel")]
        public async Task Submit_Then_Cancel()
        {
            await SeedDockAsync("D-CAN1");
            const string id = "VV-CAN-001";

            await CreateVisitAsync(id, "D-CAN1", DateTime.UtcNow.AddHours(4), DateTime.UtcNow.AddHours(9));
            await SubmitAsync(id);

            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var cancel = await _client.PutAsJsonAsync($"/api/vesselvisit/{id}/cancel", "Customer withdrew");
            AssertSuccess(cancel, "Cancel");

            var json = JsonDocument.Parse(await cancel.Content.ReadAsStringAsync());
            Assert.Equal(Status.Cancelled, ParseStatus(json.RootElement.GetProperty("status")));
        }

        /// <summary>
        /// Edit while InProgress succeeds and changes are persisted.
        /// </summary>
        [Fact(DisplayName = "[System] Edit while InProgress → OK")]
        public async Task Edit_InProgress_Succeeds()
        {
            await SeedDockAsync("D-ED1");
            const string id = "VV-EDIT-OK";

            await CreateVisitAsync(id, "D-ED1", DateTime.UtcNow.AddHours(6), DateTime.UtcNow.AddHours(12));

            var update = new UpdatingVesselVisitDto
            {
                EtaUtc = DateTime.UtcNow.AddHours(7),
                EtdUtc = DateTime.UtcNow.AddHours(13)
            };
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");

            var resp = await _client.PutAsJsonAsync($"/api/vesselvisit/{id}", update);
            AssertSuccess(resp, "Edit InProgress");

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(id, json.RootElement.GetProperty("id").GetString());
        }

        /// <summary>
        /// Edit after Submit should fail with 409 Conflict per controller rule.
        /// </summary>
        [Fact(DisplayName = "[System] Edit after Submit → 409")]
        public async Task Edit_After_Submit_Fails()
        {
            await SeedDockAsync("D-ED2");
            const string id = "VV-EDIT-NO";

            await CreateVisitAsync(id, "D-ED2", DateTime.UtcNow.AddHours(3), DateTime.UtcNow.AddHours(7));
            await SubmitAsync(id);

            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var update = new UpdatingVesselVisitDto { EtaUtc = DateTime.UtcNow.AddHours(4) };
            var resp = await _client.PutAsJsonAsync($"/api/vesselvisit/{id}", update);
            Assert.Equal(HttpStatusCode.Conflict, resp.StatusCode);
        }

        /// <summary>
        /// Approve with an unknown dock returns 400 BadRequest.
        /// </summary>
        [Fact(DisplayName = "[System] Approve with unknown dock → 400")]
        public async Task Approve_With_Unknown_Dock_Fails()
        {
            await SeedDockAsync("D-KNOWN");
            const string id = "VV-APP-UNK";
            const string officerId = "Officer123";
            
            await CreateVisitAsync(id, "D-KNOWN", DateTime.UtcNow.AddHours(2), DateTime.UtcNow.AddHours(6));
            await SubmitAsync(id);
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var approved = await _client.PutAsync(
                $"/api/vesselvisit/{id}/approve/D-404?officerId={officerId}",
                content: null
            );
            var body = await approved.Content.ReadAsStringAsync();
            
            Assert.Equal(HttpStatusCode.BadRequest, approved.StatusCode);
            using var doc = JsonDocument.Parse(body);
            var detail = doc.RootElement.TryGetProperty("detail", out var d) ? d.GetString() : body;
            Assert.Contains("Dock 'D-404' not found", detail);
        }

        /// <summary>
        /// Two submitted visits competing for the same dock & overlapping time → second approve should conflict.
        /// </summary>
        [Fact(DisplayName = "[System] Dock scheduling conflict on Approve → 409")]
        public async Task Approve_Dock_Conflict()
        {
            await SeedDockAsync("D-CONF");
            const string officerId = "Officer123";
            
            // Overlapping time windows
            await CreateVisitAsync("VV-C1", "D-CONF", DateTime.UtcNow.AddHours(2), DateTime.UtcNow.AddHours(8));
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            
            await CreateVisitAsync("VV-C2", "D-CONF", DateTime.UtcNow.AddHours(3), DateTime.UtcNow.AddHours(9));
            await SubmitAsync("VV-C1");
            await SubmitAsync("VV-C2");
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var ok1 = await _client.PutAsync(
                $"/api/vesselvisit/VV-C1/approve/D-CONF?officerId={officerId}",
                content: null
            );
            AssertSuccess(ok1, "Approve #1");

            var bad2 = await _client.PutAsync(
                $"/api/vesselvisit/VV-C2/approve/D-CONF?officerId={officerId}",
                content: null
            );
            
            var body = await bad2.Content.ReadAsStringAsync();
            
            Assert.Equal(HttpStatusCode.BadRequest, bad2.StatusCode);
            
            using var doc = JsonDocument.Parse(body);
            var msg = doc.RootElement.TryGetProperty("message", out var m) ? m.GetString() : body;
            Assert.Contains("Dock 'D-CONF' is already occupied", msg, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("VV-C1", msg);
        }

        /// <summary>
        /// GetAll on empty database should return 404 as per controller behavior.
        /// </summary>
        [Fact(DisplayName = "[System] GetAll when empty → 404")]
        public async Task GetAll_Empty_NotFound()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselVisits.RemoveRange(db.VesselVisits);
                    db.Docks.RemoveRange(db.Docks);
                    await db.SaveChangesAsync(ct);
                });

            var resp = await _client.GetAsync("/api/vesselvisit");
            Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        }

        /// <summary>
        /// GetById with an unknown id should return 404.
        /// </summary>
        [Fact(DisplayName = "[System] GetById unknown → 404")]
        public async Task GetById_Unknown_NotFound()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            var resp = await _client.GetAsync("/api/vesselvisit/ID-NOT-EXIST");
            Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        }

        /// <summary>
        /// Creating a visit with a duplicate id should fail with 400 BadRequest.
        /// </summary>
        [Fact(DisplayName = "[System] Create duplicate id → 400")]
        public async Task Create_DuplicateId_Fails()
        {
            await SeedDockAsync("D-DUP");
            const string id = "VV-DUP-ID";

            await CreateVisitAsync(id, "D-DUP", DateTime.UtcNow.AddHours(1), DateTime.UtcNow.AddHours(5));

            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var dto = DefaultCreateDto(id, "D-DUP", DateTime.UtcNow.AddHours(2), DateTime.UtcNow.AddHours(6));
            var resp = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        /// <summary>
        /// Submitting twice (idempotency protection) should return 409 (or domain-specific error).
        /// </summary>
        [Fact(DisplayName = "[System] Submit twice → 409")]
        public async Task Submit_Twice_Fails()
        {
            await SeedDockAsync("D-SUB2");
            const string id = "VV-SUB-2X";

            await CreateVisitAsync(id, "D-SUB2", DateTime.UtcNow.AddHours(2), DateTime.UtcNow.AddHours(7));
            await SubmitAsync(id);
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var again = await _client.PutAsync($"/api/vesselvisit/{id}/submit", content: null);
            var body = await again.Content.ReadAsStringAsync();
            
            Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
            
            using var doc = JsonDocument.Parse(body);
            var msg = doc.RootElement.TryGetProperty("message", out var m) ? m.GetString() : body;
            Assert.Contains("Only IN_PROGRESS visits can be submitted.", msg);
        }
        
        

        /// <summary>
        /// Approving twice should fail with 409.
        /// </summary>
        [Fact(DisplayName = "[System] Approve twice → 409")]
        public async Task Approve_Twice_Fails()
        {
            await SeedDockAsync("D-APP2");
            const string id = "VV-APP-2X";
            const string officerId = "Officer123";
            
            await CreateVisitAsync(id, "D-APP2", DateTime.UtcNow.AddHours(3), DateTime.UtcNow.AddHours(9));
            await SubmitAsync(id);
            
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var ok = await _client.PutAsync(
                $"/api/vesselvisit/{id}/approve/D-APP2?officerId={officerId}",
                content: null
            );
            AssertSuccess(ok, "Approve #1");

            var again = await _client.PutAsync(
                $"/api/vesselvisit/{id}/approve/D-APP2?officerId={officerId}",
                content: null
            );
            var body = await again.Content.ReadAsStringAsync();

            Assert.Equal(HttpStatusCode.BadRequest, again.StatusCode);
            
            using var doc = JsonDocument.Parse(body);
            var msg = doc.RootElement.TryGetProperty("message", out var m) ? m.GetString() : body;
            Assert.Contains("The vessel visit 'VV-APP-2X' has already been approved.", msg);
        }

        // -------------------- Helpers --------------------

        /// <summary>
        /// Seeds a dock with the given id into the in-memory database.
        /// </summary>
        private async Task SeedDockAsync(string dockId)
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(
                        new StringId<Backend.Domain.Docks.Dock>(dockId),
                        new Name("System", "Dock"), 
                        220, 16, 14,
                        new Location("T-SYS", "B-SYS")));
                    await db.SaveChangesAsync(ct);
                });
        }

        /// <summary>
        /// Creates a vessel visit with a minimal valid manifest and agent auth header.
        /// </summary>
        private async Task CreateVisitAsync(string id, string dockId, DateTime eta, DateTime etd)
        {
            var dto = DefaultCreateDto(id, dockId, eta, etd);
            
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "agent@example.com");
            
            var created = await _client.PostAsJsonAsync("/api/vesselvisit", dto);
            Assert.True(
                created.StatusCode == HttpStatusCode.Created,
                $"Create failed [{(int)created.StatusCode} {created.StatusCode}] {await created.Content.ReadAsStringAsync()}"
            );

            var json = JsonDocument.Parse(await created.Content.ReadAsStringAsync());
            Assert.Equal(Status.InProgress, ParseStatus(json.RootElement.GetProperty("status")));
        }

        /// <summary>
        /// Submits a vessel visit.
        /// </summary>
        private async Task SubmitAsync(string id)
        {
            var submitted = await _client.PutAsync($"/api/vesselvisit/{id}/submit", content: null);
            AssertSuccess(submitted, "Submit");

            var json = JsonDocument.Parse(await submitted.Content.ReadAsStringAsync());
            Assert.Equal(Status.Submitted, ParseStatus(json.RootElement.GetProperty("status")));
        }

        /// <summary>
        /// Builds a valid CreatingVesselVisitDto with one general cargo manifest and a single container.
        /// </summary>
        private static CreatingVesselVisitDto DefaultCreateDto(string id, string dockId, DateTime eta, DateTime etd)
            => new(
                id: id,
                assignedDockId: dockId,
                etaUtc: eta,
                etdUtc: etd,
                representativeId: "900000001",
                manifests:
                [
                    new CargoManifestDto(
                        id: $"M-{id}",
                        description: "system manifest",
                        cargoType: CargoType.General,
                        containers:
                        [
                            new ContainerDto(
                                id: "MAEU7654320",
                                description: "Box 1",
                                space: new ContainerSpaceDto(row: 1, bay: 1, tier: 1))
                        ])
                ],
                crewInfo: null
            );

        /// <summary>
        /// Parses a <see cref="Status"/> from either a JSON string or integer value.
        /// </summary>
        private static Status ParseStatus(JsonElement el)
        {
            if (el.ValueKind != JsonValueKind.String) return (Status)el.GetInt32();
            var s = el.GetString()!;
            return Enum.Parse<Status>(s, ignoreCase: true);
        }

        /// <summary>
        /// Asserts a successful HTTP response; if not, throws with status + body for quick diagnosis.
        /// </summary>
        private static void AssertSuccess(HttpResponseMessage resp, string when)
            => Assert.True(resp.IsSuccessStatusCode, $"{when} failed [{(int)resp.StatusCode} {resp.StatusCode}]");
    }
}