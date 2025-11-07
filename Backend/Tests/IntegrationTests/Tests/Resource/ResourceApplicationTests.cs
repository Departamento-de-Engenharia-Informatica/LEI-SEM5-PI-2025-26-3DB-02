using System;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Resource
{
    /// <summary>
    /// Integration tests for Resource HTTP endpoints (Application level over HTTP).
    /// <para>
    /// <b>SUT</b>: Application (black-box) exposed via HTTP.
    /// </para>
    /// <para>
    /// Request path:
    /// HttpClient (TestServer)
    ///   → ASP.NET Routing
    ///     → ResourceController (Web/API)
    ///       → ResourceService (Application)
    ///         → IResourceRepository / IUnitOfWork (Infrastructure)
    ///           → APBA_PortManagementDbContext (EF Core, SQLite in-memory)
    /// </para>
    /// <para>
    /// <b>Authorization pattern (como Dock/VesselVisit)</b>:
    /// - GET/DELETE → anónimo (sem header)
    /// - POST/PUT   → requer LogisticsOperator (header "Authorization: operator@example.com")
    /// </para>
    /// <para>
    /// <b>Data setup</b>: <see cref="Utilities.ReinitializeDbForTestsAsync"/> resets the DB and may run bootstrappers.
    /// We use profile "dev" whenever a test depends on baseline qualifications.
    /// </para>
    /// </summary>
    public class ResourceApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public ResourceApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/resource → returns 200 and JSON")]
        public async Task Get_All_Resources_Returns_Success_And_Json()
        {
            // Ensure DB contains at least one Resource before testing the GET endpoint
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    if (!await db.Resources.AnyAsync(ct))
                    {
                        db.Resources.Add(SampleResource("RES-" + Guid.NewGuid().ToString("N"),
                            new Name("STS", "Crane01"), ResourceType.STS_Crane));
                        await db.SaveChangesAsync(ct);
                    }
                });

            // GET is anonymous
            _client.DefaultRequestHeaders.Remove("Authorization");

            var response = await _client.GetAsync("/api/resource");
            response.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/resource → returns a JSON array (can be empty if no seed)")]
        public async Task Get_All_Resources_Returns_Array()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            // GET is anonymous
            _client.DefaultRequestHeaders.Remove("Authorization");

            var resp = await _client.GetAsync("/api/resource");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
        }

        [Fact(DisplayName = "GET /api/resource/{id} → returns the correct resource")]
        public async Task Get_ById_Returns_Entity()
        {
            var fixedId = "RES-GET-" + Guid.NewGuid().ToString("N")[..8];

            // Seed a single known Resource
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    if (!await db.Resources.AnyAsync(r => r.Id.Equals(new StringId<Backend.Domain.Resources.Resource>(fixedId)), ct))
                    {
                        db.Resources.Add(SampleResource(fixedId, new Name("Terminal", "Tractor12"),
                            ResourceType.Terminal_Tractor));
                        await db.SaveChangesAsync(ct);
                    }
                });

            // GET is anonymous
            _client.DefaultRequestHeaders.Remove("Authorization");

            var resp = await _client.GetAsync($"/api/resource/{fixedId}");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(fixedId, json.RootElement.GetProperty("id").GetString());
            Assert.Equal("Terminal Tractor12", json.RootElement.GetProperty("name").GetString());
        }

        [Fact(DisplayName = "POST /api/resource → creates a new resource")]
        public async Task Post_Adds_Resource()
        {
            // Use "dev" to ensure baseline qualifications exist.
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev");

            var dto = new
            {
                name = "Truck Internal12",
                resourceType = "Truck",
                availability = "Active",
                active = true,
                containersPerTrip = 1,
                avgSpeedKmPerHour = 35,

                // New: pass at least one qualification in the request payload.
                qualifications = new[]
                {
                    new { id = "Q-TRK-DRV", description = "Truck Driver" }
                }
            };

            // POST requires LogisticsOperator
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PostAsJsonAsync("/api/resource", dto);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.False(string.IsNullOrWhiteSpace(json.RootElement.GetProperty("id").GetString()));
            Assert.Equal("Truck Internal12", json.RootElement.GetProperty("name").GetString());
            Assert.Equal("Truck", json.RootElement.GetProperty("resourceType").GetString());
            Assert.Equal("Active", json.RootElement.GetProperty("availability").GetString());
        }

        [Fact(DisplayName = "POST /api/resource → fails when Name is blank (400)")]
        public async Task Post_Fails_When_Name_Blank()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev");

            var dto = new
            {
                name = "   ",
                resourceType = "Truck",
                // Even with a qualification, blank name must fail.
                qualifications = new[] { new { id = "Q-TRK-DRV", description = "Truck Driver" } }
            };

            // POST requires LogisticsOperator
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PostAsJsonAsync("/api/resource", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "PUT /api/resource/{id} → updates and sets Unavailability when Availability != Active")]
        public async Task Put_Updates_And_Sets_Unavailability_When_NotActive()
        {
            var rid = "RES-UPD-" + Guid.NewGuid().ToString("N")[..8];

            // Seed a Resource for updating (created directly in DB).
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    if (!await db.Resources.AnyAsync(r => r.Id.Equals(new StringId<Backend.Domain.Resources.Resource>(rid)), ct))
                    {
                        db.Resources.Add(SampleResource(rid, new Name("Yard", "CraneB"), ResourceType.Yard_Crane));
                        await db.SaveChangesAsync(ct);
                    }
                });

            var update = new ResourceDto
            {
                Id = rid,
                Name = "Yard CraneB",
                Active = true,
                Availability = "Unavailable",
                ResourceType = "Yard_Crane",
                SetupMinutes = 10,
                SetupDescription = "Hydraulic warm-up",
                ContainersPerHour = 22,
                ContainersPerTrip = 1,
                AvgSpeedKmPerHour = null,
                UnavailStartUtc = DateTime.UtcNow.AddHours(1),
                UnavailEndUtc = DateTime.UtcNow.AddHours(3),
                UnavailReason = "Inspection"
            };

            // PUT requires LogisticsOperator
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PutAsJsonAsync($"/api/resource/{rid}", update);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("Unavailable", json.RootElement.GetProperty("availability").GetString());
            Assert.NotNull(json.RootElement.GetProperty("unavailStartUtc").GetDateTime());
            Assert.NotNull(json.RootElement.GetProperty("unavailEndUtc").GetDateTime());
            Assert.Equal("Inspection", json.RootElement.GetProperty("unavailReason").GetString());
        }

        [Fact(DisplayName = "PUT /api/resource/{id} → clears Unavailability when Availability=Active")]
        public async Task Put_Clears_Unavailability_When_Active()
        {
            var rid = "RES-CLR-" + Guid.NewGuid().ToString("N")[..8];

            // Seed an Unavailable Resource with a window
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    if (!await db.Resources.AnyAsync(r => r.Id.Equals(new StringId<Backend.Domain.Resources.Resource>(rid)), ct))
                    {
                        var res = SampleResource(rid, new Name("Terminal", "Tractor01"), ResourceType.Terminal_Tractor);
                        res.SetAvailability(AvailabilityType.Unavailable);
                        res.PutUnavailability(new UnavailabilityWindow(
                            DateTime.UtcNow, DateTime.UtcNow.AddHours(2), "Maintenance"));
                        db.Resources.Add(res);
                        await db.SaveChangesAsync(ct);
                    }
                });

            var update = new ResourceDto
            {
                Id = rid,
                Name = "Terminal Tractor01",
                Active = true,
                Availability = "Active",
                ResourceType = "Terminal_Tractor",
                UnavailStartUtc = null,
                UnavailEndUtc = null,
                UnavailReason = null
            };

            // PUT requires LogisticsOperator
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PutAsJsonAsync($"/api/resource/{rid}", update);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("Active", json.RootElement.GetProperty("availability").GetString());
            Assert.True(json.RootElement.GetProperty("unavailStartUtc").ValueKind == JsonValueKind.Null);
            Assert.True(json.RootElement.GetProperty("unavailEndUtc").ValueKind == JsonValueKind.Null);
            Assert.True(json.RootElement.GetProperty("unavailReason").ValueKind == JsonValueKind.Null);
        }

        [Fact(DisplayName = "PUT /api/resource/{id} → returns 404 when resource does not exist")]
        public async Task Put_Returns_NotFound_When_Unknown()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var unknownId = "RES-UNKNOWN-" + Guid.NewGuid().ToString("N")[..8];
            var dto = new ResourceDto
            {
                Id = unknownId,
                Name = "Truck Internal34",
                Active = true,
                Availability = "Active",
                ResourceType = "Truck"
            };

            // PUT requires LogisticsOperator
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PutAsJsonAsync($"/api/resource/{unknownId}", dto);
            Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        }

        [Fact(DisplayName = "DELETE /api/resource/{id} → removes resource")]
        public async Task Delete_Removes_Resource()
        {
            var rid = "RES-DEL-" + Guid.NewGuid().ToString("N")[..8];

            // Seed a Resource to be deleted
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    if (!await db.Resources.AnyAsync(r => r.Id.Equals(new StringId<Backend.Domain.Resources.Resource>(rid)), ct))
                    {
                        db.Resources.Add(SampleResource(rid, new Name("Truck", "Internal12"), ResourceType.Truck));
                        await db.SaveChangesAsync(ct);
                    }
                });

            // DELETE is anonymous
            _client.DefaultRequestHeaders.Remove("Authorization");

            var resp = await _client.DeleteAsync($"/api/resource/{rid}");
            resp.EnsureSuccessStatusCode();

            var get = await _client.GetAsync($"/api/resource/{rid}");
            Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        }

        /// <summary>
        /// Helper to build a sample <see cref="Resource"/> for direct seeding,
        /// with a capacity that matches the resource type.
        /// </summary>
        private static Backend.Domain.Resources.Resource SampleResource(string id, Name name, ResourceType type)
        {
            var res = new Backend.Domain.Resources.Resource(
                id: id,
                name: name,
                resourceType: type,
                setup: null,
                capacity: type switch
                {
                    ResourceType.STS_Crane        => new OperationalCapacity(30, 1, null),
                    ResourceType.Yard_Crane       => new OperationalCapacity(22, 1, null),
                    ResourceType.Terminal_Tractor => new OperationalCapacity(null, 1, 28),
                    ResourceType.Truck            => new OperationalCapacity(null, 1, 35),
                    _                             => null
                },
                availabilityType: AvailabilityType.Active,
                active: true
            );

            return res;
        }
    }
}
