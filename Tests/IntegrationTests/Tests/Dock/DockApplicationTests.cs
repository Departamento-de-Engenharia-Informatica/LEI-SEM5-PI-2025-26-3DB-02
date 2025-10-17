using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.AspNetCore.Mvc.Testing;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Docks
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
    public class DockApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public DockApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/dock → returns 200 and JSON")]
        public async Task Get_All_Docks_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var response = await _client.GetAsync("/api/dock");
            response.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8",
                response.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/dock → returns a JSON array (with data when seeded)")]
        public async Task Get_All_Docks_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Dock(new StringId<Dock>("D-1"), new Name("Main", "Berth"), 
                        100, 12, 10, new Location("T1", "B1")));
                    db.Docks.Add(new Dock(new StringId<Dock>("D-2"), new Name("East", "Quay"),  
                        120, 14, 12, new Location("T2", "B3")));
                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.GetAsync("/api/dock");
            response.EnsureSuccessStatusCode();

            var body = await response.Content.ReadAsStringAsync();
            Assert.False(string.IsNullOrWhiteSpace(body));

            var json = JsonDocument.Parse(body);
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            Assert.True(json.RootElement.GetArrayLength() >= 2);
        }

        [Fact(DisplayName = "POST /api/dock → creates a new dock")]
        public async Task Post_Adds_Dock()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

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

            var response = await _client.PostAsJsonAsync("/api/dock", dto);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("D-NEW", json.RootElement.GetProperty("id").GetString());
            Assert.Equal(130, json.RootElement.GetProperty("lengthM").GetInt32());
        }

        [Fact(DisplayName = "GET /api/dock/{id} → returns the correct dock")]
        public async Task Get_By_Id_Returns_Correct_Dock()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Dock(new StringId<Dock>("D-3"), new Name("North", "Pier"), 
                        90, 10, 9, new Location("T1", "B7")));
                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.GetAsync("/api/dock/D-3");
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("D-3", json.RootElement.GetProperty("id").GetString());
            var name = json.RootElement.GetProperty("name");
            Assert.Equal("North", name.GetProperty("firstName").GetString());
            Assert.Equal("Pier",  name.GetProperty("lastName").GetString());
        }

        [Fact(DisplayName = "PUT /api/dock/{id} → updates dimensions")]
        public async Task Put_Updates_Dimensions()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Dock(new StringId<Dock>("D-4"), new Name("Old", "Dock"),
                        100, 12, 10, new Location("T1", "B1")));
                    await db.SaveChangesAsync(ct);
                });

            var updated = new DockDto(
                id: "D-4",
                name: new Name("Old", "Dock"),
                lengthM: 150,
                depthM: 13,
                maxDraftM: 11,
                location: new Location("T1", "B1"),
                availability: AvailabilityType.Active,
                unavailability: null,
                resources: [],
                allowedVesselTypes: []
            );

            var resp = await _client.PutAsJsonAsync("/api/dock/D-4", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(150, json.RootElement.GetProperty("lengthM").GetInt32());
            Assert.Equal(13,  json.RootElement.GetProperty("depthM").GetInt32());
            Assert.Equal(11,  json.RootElement.GetProperty("maxDraftM").GetInt32());
        }

        [Fact(DisplayName = "PUT /api/dock/{id} → updates location")]
        public async Task Put_Updates_Location()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Dock(new StringId<Dock>("D-5"), new Name("Move", "Me"),
                        120, 14, 12, new Location("T1", "B3")));
                    await db.SaveChangesAsync(ct);
                });
            
            var updated = new DockDto(
                id: "D-5",
                name: new Name("Move", "Me"),
                lengthM: 120,
                depthM: 14,
                maxDraftM: 12,
                location: new Location("T2", "B8"),
                availability: AvailabilityType.Active,
                unavailability: null,
                resources: [],
                allowedVesselTypes: []
            );

            var resp = await _client.PutAsJsonAsync("/api/dock/D-5", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var loc = json.RootElement.GetProperty("location");
            
            Assert.Equal("T2", loc.GetProperty("terminalName").GetString());
            Assert.Equal("B8", loc.GetProperty("berthCode").GetString());
        }

        [Fact(DisplayName = "DELETE /api/dock/{id} → removes a dock")]
        public async Task Delete_Removes_Dock()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Dock(new StringId<Dock>("D-DEL"), new Name("To", "Delete"), 
                        80, 9, 8, new Location("T2", "B9")));
                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.DeleteAsync("/api/dock/D-DEL");
            response.EnsureSuccessStatusCode();

            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains("D-DEL", body);
        }
        
        // Helpers
        private static CreatingDockDto BuildCreatingDockDto(
            string id,
            string nameFirst,
            string nameLast,
            string terminal,
            string berth,
            float lengthM,
            float depthM,
            float maxDraftM)
        {
            var name = new Name(nameFirst, nameLast);
            var location = new Location(terminal, berth);

            // Sem unavailability/resources/allowed para o happy-path
            return new CreatingDockDto(
                id: id,
                name: name,
                lengthM: lengthM,
                depthM: depthM,
                maxDraftM: maxDraftM,
                location: location,
                availability: AvailabilityType.Active,
                unavailability: null,
                resources: null,
                allowedVesselTypes: null
            );
        }
    }
}