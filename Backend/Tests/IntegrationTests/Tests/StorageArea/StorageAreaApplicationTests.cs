using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.StorageArea
{
    /// <summary>
    /// Integration tests for the StorageArea API endpoints at the **Application level**.
    /// SUT = Application (black-box).
    ///
    /// Layers involved per request:
    /// HttpClient (TestServer)
    ///   → ASP.NET Routing
    ///     → StorageAreaController (Web/API layer)
    ///       → StorageAreaService (Application layer)
    ///         → IStorageAreaRepository / IDockRepository / IVesselTypeRepository / IUnitOfWork
    ///           → APBA_PortManagementDbContext (EF Core)
    ///             → SQLite in-memory (via IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers (profile "dev"/"test")
    /// </summary>
    public class StorageAreaApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public StorageAreaApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/storagearea → returns 200 and JSON")]
        public async Task Get_All_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            var resp = await _client.GetAsync("/api/storagearea");
            if (resp.StatusCode == HttpStatusCode.NotFound)
            {
                await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                    async (db, ct) =>
                    {
                        db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                            id: "SA-1",
                            type: StorageType.Yard,
                            maximumCapacity: TeuCapacity.Create(100),
                            currentOccupancy: TeuCapacity.Create(10),
                            location: new Location("T1", "Y1"),
                            complementaryInformation: "seed"));
                        await db.SaveChangesAsync(ct);
                    });
                resp = await _client.GetAsync("/api/storagearea");
            }

            resp.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8", resp.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/storagearea → returns a non-empty JSON array")]
        public async Task Get_All_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-2",
                        type: StorageType.Warehouse,
                        maximumCapacity: TeuCapacity.Create(200),
                        currentOccupancy: TeuCapacity.Create(50),
                        location: new Location("T2", "W1"),
                        complementaryInformation: "seed 2"));
                    await db.SaveChangesAsync(ct);
                });

            var resp = await _client.GetAsync("/api/storagearea");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            var json = JsonDocument.Parse(body);
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            Assert.NotEmpty(json.RootElement.EnumerateArray());
        }

        [Fact(DisplayName = "POST /api/storagearea → creates a new storage area")]
        public async Task Post_Creates_StorageArea()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var dto = BuildCreatingStorageAreaDto(
                id: "SA-NEW",
                type: StorageType.Yard,
                maxTeu: 300,
                occTeu: 20,
                terminal: "T3",
                berth: "Y9",
                complementaryInfo: "brand new area");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PostAsJsonAsync("/api/storagearea", dto);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("SA-NEW", json.RootElement.GetProperty("id").GetString());
            Assert.Equal("T3", json.RootElement.GetProperty("location").GetProperty("terminalName").GetString());
        }

        [Fact(DisplayName = "GET /api/storagearea/{id} → returns the correct storage area")]
        public async Task Get_By_Id_Returns_Correct()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-3",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(500),
                        currentOccupancy: TeuCapacity.Create(125),
                        location: new Location("T4", "Y4"),
                        complementaryInformation: "seed 3"));
                    await db.SaveChangesAsync(ct);
                });

            var resp = await _client.GetAsync("/api/storagearea/SA-3");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("SA-3", json.RootElement.GetProperty("id").GetString());
            var typeEl = json.RootElement.GetProperty("type");
            var type = typeEl.ValueKind == JsonValueKind.String
                ? Enum.Parse<StorageType>(typeEl.GetString()!, true)
                : (StorageType)typeEl.GetInt32();

            Assert.Equal(StorageType.Yard, type);
        }

        [Fact(DisplayName = "PUT /api/storagearea/{id} → updates capacity and info")]
        public async Task Put_Updates_Capacity_And_Info()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-4",
                        type: StorageType.Warehouse,
                        maximumCapacity: TeuCapacity.Create(100),
                        currentOccupancy: TeuCapacity.Create(20),
                        location: new Location("T1", "W2"),
                        complementaryInformation: "old"));
                    await db.SaveChangesAsync(ct);
                });

            var updated = BuildStorageAreaDto(
                id: "SA-4",
                type: StorageType.Warehouse,
                maxTeu: 150,
                occTeu: 25,
                terminal: "T1",
                berth: "W2",
                complementaryInfo: "updated info");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PutAsJsonAsync("/api/storagearea/SA-4", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(150, json.RootElement.GetProperty("maximumCapacity").GetProperty("capacity").GetInt32());
            Assert.Equal("updated info", json.RootElement.GetProperty("complementaryInformation").GetString());
        }

        [Fact(DisplayName = "DELETE /api/storagearea/{id} → removes a storage area")]
        public async Task Delete_Removes()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-DEL",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(50),
                        currentOccupancy: TeuCapacity.Create(5),
                        location: new Location("T2", "Y2"),
                        complementaryInformation: null));
                    await db.SaveChangesAsync(ct);
                });

            var resp = await _client.DeleteAsync("/api/storagearea/SA-DEL");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            Assert.Contains("SA-DEL", body);
        }

        [Fact(DisplayName = "POST /api/storagearea (with docks) → links existing docks")]
        public async Task Post_With_Docks_Links_Docks()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-10"), new Name("Main", "Berth"), 
                        120, 14, 12, new Location("T1", "B3")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-11"), new Name("East", "Quay"),  
                        150, 16, 14, new Location("T2", "B7")));
                    await db.SaveChangesAsync(ct);
                });

            var dto = BuildCreatingStorageAreaDtoWithDocks(
                id: "SA-DOCKS",
                type: StorageType.Yard,
                maxTeu: 400,
                occTeu: 20,
                terminal: "T5",
                berth: "Y5",
                dockIds: ["D-10", "D-11"],
                complementaryInfo: "serves two docks");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PostAsJsonAsync("/api/storagearea", dto);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var docks = json.RootElement.GetProperty("docks");
            Assert.True(docks.GetArrayLength() >= 2);
        }
        
        [Fact(DisplayName = "PUT /api/storagearea/{id} → updates location")]
        public async Task Put_Updates_Location()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-7",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(200),
                        currentOccupancy: TeuCapacity.Create(40),
                        location: new Location("T1", "Y1")));
                    await db.SaveChangesAsync(ct);
                });

            var updated = BuildStorageAreaDto(
                id: "SA-7",
                type: StorageType.Yard,
                maxTeu: 200,
                occTeu: 40,
                terminal: "T2",
                berth: "Y5",
                complementaryInfo: "same info");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PutAsJsonAsync("/api/storagearea/SA-7", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var loc = json.RootElement.GetProperty("location");
            Assert.Equal("T2", loc.GetProperty("terminalName").GetString());
            Assert.Equal("Y5", loc.GetProperty("berthCode").GetString());
        }

        [Fact(DisplayName = "PUT /api/storagearea/{id} → updates type and maximum capacity")]
        public async Task Put_Updates_Type_And_MaxCapacity()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-8",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(80),
                        currentOccupancy: TeuCapacity.Create(30),
                        location: new Location("T1", "Y2"),
                        complementaryInformation: "old"));
                    await db.SaveChangesAsync(ct);
                });

            var updated = BuildStorageAreaDto(
                id: "SA-8",
                type: StorageType.Warehouse,
                maxTeu: 120,
                occTeu: 30,
                terminal: "T1",
                berth: "Y2",
                complementaryInfo: "old");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PutAsJsonAsync("/api/storagearea/SA-8", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var typeEl = json.RootElement.GetProperty("type");
            var type = typeEl.ValueKind == JsonValueKind.String
                ? Enum.Parse<StorageType>(typeEl.GetString()!, true)
                : (StorageType)typeEl.GetInt32();
            Assert.Equal(StorageType.Warehouse, type);
            Assert.Equal(120, json.RootElement.GetProperty("maximumCapacity").GetProperty("capacity").GetInt32());
        }

        [Fact(DisplayName = "PUT /api/storagearea/{id} → updates docks association")]
        public async Task Put_Updates_Docks_Association()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-31"), new Name("Main", "Quay"), 100, 12, 10, new Location("T1", "B1")));
                    db.Docks.Add(new Backend.Domain.Docks.Dock(new StringId<Backend.Domain.Docks.Dock>("D-32"), new Name("East", "Pier"), 110, 13, 11, new Location("T1", "B2")));
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-9",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(300),
                        currentOccupancy: TeuCapacity.Create(50),
                        location: new Location("T1", "Y4")));
                    await db.SaveChangesAsync(ct);
                });

            var updated = BuildStorageAreaDtoWithDocks(
                id: "SA-9",
                type: StorageType.Yard,
                maxTeu: 300,
                occTeu: 50,
                terminal: "T1",
                berth: "Y4",
                complementaryInfo: "linked docks",
                docks:
                [
                    new DockDto("D-31", new Name("Main", "Quay"), 100, 12, 10, new Location("T1", "B1"),
                        AvailabilityType.Active, null, new(), new()),

                    new DockDto("D-32", new Name("East", "Pier"), 110, 13, 11, new Location("T1", "B2"),
                        AvailabilityType.Active, null, new(), new())
                ]);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var resp = await _client.PutAsJsonAsync("/api/storagearea/SA-9", updated);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var docksArray = json.RootElement.GetProperty("docks").EnumerateArray().ToList();

            Assert.Equal(2, docksArray.Count);
            Assert.Contains(docksArray, d => d.GetProperty("id").GetString() == "D-31");
            Assert.Contains(docksArray, d => d.GetProperty("id").GetString() == "D-32");
        }

        [Fact(DisplayName = "PUT /api/storagearea/{id} → fails when dock does not exist")]
        public async Task Put_Fails_When_Dock_Missing()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.StorageAreas.Add(Backend.Domain.StorageAreas.StorageArea.Create(
                        id: "SA-10",
                        type: StorageType.Yard,
                        maximumCapacity: TeuCapacity.Create(400),
                        currentOccupancy: TeuCapacity.Create(100),
                        location: new Location("T1", "Y6")));
                    await db.SaveChangesAsync(ct);
                });

            var updated = new
            {
                id = "SA-10",
                type = "Yard",
                maximumCapacity = new { capacity = 400 },
                currentOccupancy = new { capacity = 100 },
                location = new { terminal = "T1", berth = "Y6" },
                complementaryInformation = "bad docks",
                docks = new[] { new { id = "D-404" } }
            };

            var resp = await _client.PutAsJsonAsync("/api/storagearea/SA-10", updated);
            Assert.False(resp.IsSuccessStatusCode);
        }
        
        // Helpers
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
            IEnumerable<string> dockIds,
            string? complementaryInfo = null)
        {
            var docks = dockIds.Select(dockId => new DockDto(id: dockId, 
                name: new Name("Dummy", "Dock"), lengthM: 1, depthM: 1, maxDraftM: 1, 
                location: new Location("X", "Y"), 
                availability: AvailabilityType.Active, unavailability: null, 
                resources: [], allowedVesselTypes: [])).ToList();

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
                docks: []
            );
        }
        
        private static StorageAreaDto BuildStorageAreaDtoWithDocks(
            string id,
            StorageType type,
            int maxTeu,
            int occTeu,
            string terminal,
            string berth,
            List<DockDto> docks,
            string? complementaryInfo = null)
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
    }
}