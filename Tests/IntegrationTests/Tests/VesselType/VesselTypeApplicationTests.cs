using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.AspNetCore.Mvc.Testing;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.VesselTypes
{
    /// <summary>
    /// Integration tests for the VesselType API endpoints at the **Application level**.
    /// SUT = Application (black-box).
    /// 
    /// Layers involved per request:
    /// HttpClient (TestServer)
    ///   → ASP.NET Routing
    ///     → VesselTypeController (Web/API layer)
    ///       → VesselTypeService (Application layer)
    ///         → IVesselTypeRepository / IUnitOfWork (Infrastructure abstraction)
    ///           → APBA_PortManagementDbContext (EF Core)
    ///             → SQLite in-memory (via IntegrationTestsWebApplicationFactory)
    /// 
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers (profile "dev"/"test")
    /// </summary>
    public class VesselTypeApplicationTests 
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public VesselTypeApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/vesseltype → returns 200 and JSON")]
        public async Task Get_All_VesselTypes_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            var response = await _client.GetAsync("/api/vesseltype");
            
            response.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8", 
                response.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/vesseltype → returns a non-empty JSON array")]
        public async Task Get_All_VesselTypes_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            
            var response = await _client.GetAsync("/api/vesseltype");
            response.EnsureSuccessStatusCode();
            
            var body = await response.Content.ReadAsStringAsync();
            Assert.False(string.IsNullOrWhiteSpace(body));

            var json = JsonDocument.Parse(body);
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            Assert.NotEmpty(json.RootElement.EnumerateArray());
        }

        [Fact(DisplayName = "POST /api/vesseltype → creates a new vessel type")]
        public async Task Post_Adds_VesselType()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            
            var newType = new CreatingVesselTypeDto(
                new Name("Tug", "boat"),
                "Small powerful vessel used for towing",
                VesselDimension.Create(21, 22, 23),
                TeuCapacity.Create(24));

            var content = JsonContent.Create(newType);
            var response = await _client.PostAsync("/api/vesseltype", content);
            
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var idElement = json.RootElement.GetProperty("id");
            var firstName = idElement.GetProperty("firstName").GetString();
            var lastName = idElement.GetProperty("lastName").GetString();
            
            Assert.Equal("Tug", firstName);
            Assert.Equal("boat", lastName);
        }

        [Fact(DisplayName = "GET /api/vesseltype/{id} → returns the correct vessel type")]
        public async Task Get_By_Id_Returns_Correct_VesselType()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new VesselType(
                        new Name("Cargo", "Ship"),
                        "Large vessel for transporting goods",
                        VesselDimension.Create(21, 22, 23),
                        TeuCapacity.Create(24)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });
            
            var response = await _client.GetAsync("/api/vesseltype/Cargo Ship");
            
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var idElement = json.RootElement.GetProperty("id");
            var firstName = idElement.GetProperty("firstName").GetString();
            var lastName = idElement.GetProperty("lastName").GetString();

            Assert.Equal("Cargo", firstName);
            Assert.Equal("Ship", lastName);
        }
        
        [Fact(DisplayName = "PUT /api/vesseltype/{id} → updates an existing vessel type")]
        public async Task Put_Updates_VesselType()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new VesselType(
                        new Name("Old", "Tug"),
                        "Old description",
                        VesselDimension.Create(10, 20, 30),
                        TeuCapacity.Create(5)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });
            
            var updated = new VesselTypeDto(
                new Name("Old", "Tug"),
                "Updated description",
                VesselDimension.Create(10, 20, 30),
                TeuCapacity.Create(5)
            );
            
            var response = await _client.PutAsJsonAsync("/api/vesseltype/Old Tug", updated);
            
            response.EnsureSuccessStatusCode();
            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("Updated description", json.RootElement.GetProperty("description").GetString());
        }

        [Fact(DisplayName = "DELETE /api/vesseltype/{id} → removes a vessel type")]
        public async Task Delete_Removes_VesselType()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new VesselType(
                        new Name("To", "Delete"),
                        "Temporary vessel",
                        VesselDimension.Create(5, 5, 5),
                        TeuCapacity.Create(1)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });
            
            var response = await _client.DeleteAsync("/api/vesseltype/To Delete");
            
            response.EnsureSuccessStatusCode();
            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains("To Delete", body);
        }
    }
}