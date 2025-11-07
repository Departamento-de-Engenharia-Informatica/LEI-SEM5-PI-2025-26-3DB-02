using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.VesselType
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

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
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
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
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
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Old", "Tug"),
                        "Old description",
                        VesselDimension.Create(10, 20, 30),
                        TeuCapacity.Create(5)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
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
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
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

        [Fact(DisplayName = "POST /api/vesseltype → fails when Id already exists (duplicate)")]
        public async Task Post_Fails_When_Duplicate()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Repeat", "Type"),
                        "seed",
                        VesselDimension.Create(100, 20, 30),
                        TeuCapacity.Create(10)));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var dto = new CreatingVesselTypeDto(
                new Name("Repeat", "Type"),
                "another",
                VesselDimension.Create(101, 21, 31),
                TeuCapacity.Create(11));

            var resp = await _client.PostAsJsonAsync("/api/vesseltype", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesseltype → fails when description is blank")]
        public async Task Post_Fails_When_Description_Blank()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var dto = new CreatingVesselTypeDto(
                new Name("Blank", "Desc"),
                "   ",
                VesselDimension.Create(10, 2, 3),
                TeuCapacity.Create(1));

            var resp = await _client.PostAsJsonAsync("/api/vesseltype", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "PUT /api/vesseltype/{id} → returns 404 when vessel type does not exist")]
        public async Task Put_Returns_NotFound_When_Unknown()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var dto = new VesselTypeDto(
                new Name("Ghost", "Type"),
                "desc",
                VesselDimension.Create(10, 10, 10),
                TeuCapacity.Create(1));

            var resp = await _client.PutAsJsonAsync("/api/vesseltype/Ghost Type", dto);
            Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        }

        [Fact(DisplayName = "PUT /api/vesseltype/{id} → trims description and persists")]
        public async Task Put_Trims_Description_And_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Trim", "Me"),
                        "old",
                        VesselDimension.Create(50, 10, 15),
                        TeuCapacity.Create(5)));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var dto = new VesselTypeDto(
                new Name("Trim", "Me"),
                "   new desc   ",
                VesselDimension.Create(50, 10, 15),
                TeuCapacity.Create(5));

            var resp = await _client.PutAsJsonAsync("/api/vesseltype/Trim Me", dto);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("new desc", json.RootElement.GetProperty("description").GetString());
        }

        [Fact(DisplayName = "PUT /api/vesseltype/{id} → updates dimension and capacity")]
        public async Task Put_Updates_Dimension_And_Capacity()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Update", "Dims"),
                        "before",
                        VesselDimension.Create(200, 30, 40),
                        TeuCapacity.Create(500)));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var dto = new VesselTypeDto(
                new Name("Update", "Dims"),
                "after",
                VesselDimension.Create(210, 31, 41),
                TeuCapacity.Create(600));

            var resp = await _client.PutAsJsonAsync("/api/vesseltype/Update Dims", dto);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var dim = json.RootElement.GetProperty("dimension");
            Assert.Equal(210, dim.GetProperty("length").GetInt32());
            Assert.Equal(31, dim.GetProperty("width").GetInt32());
            Assert.Equal(41, dim.GetProperty("height").GetInt32());
            Assert.Equal(600, json.RootElement.GetProperty("maxCapacity").GetProperty("capacity").GetInt32());
        }

        [Fact(DisplayName = "PUT /api/vesseltype/{id} → fails when description is blank")]
        public async Task Put_Fails_When_Description_Blank()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Bad", "Update"),
                        "ok",
                        VesselDimension.Create(10, 10, 10),
                        TeuCapacity.Create(1)));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var dto = new VesselTypeDto(
                new Name("Bad", "Update"),
                "   ",
                VesselDimension.Create(10, 10, 10),
                TeuCapacity.Create(1));

            var resp = await _client.PutAsJsonAsync("/api/vesseltype/Bad Update", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/vesseltype → accepts large but valid dimension and capacity")]
        public async Task Post_Allows_Large_But_Valid()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");
            
            var dto = new CreatingVesselTypeDto(
                new Name("Ultra", "Large"),
                "ULCV",
                VesselDimension.Create(399, 58, 72),
                TeuCapacity.Create(24000));

            var resp = await _client.PostAsJsonAsync("/api/vesseltype", dto);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(24000, json.RootElement.GetProperty("maxCapacity").GetProperty("capacity").GetInt32());
            var dim = json.RootElement.GetProperty("dimension");
            Assert.Equal(399, dim.GetProperty("length").GetInt32());
        }
    }
}