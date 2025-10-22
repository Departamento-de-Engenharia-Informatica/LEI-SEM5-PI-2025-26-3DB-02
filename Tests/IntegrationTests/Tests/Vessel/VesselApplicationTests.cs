using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.AspNetCore.Mvc.Testing;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Vessels
{
    /// <summary>
    /// Integration tests for Vessel API endpoints at the application level.
    /// SUT = API + Application layer.
    /// </summary>
    public class VesselApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public VesselApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/vessel → returns 200 and JSON")]
        public async Task Get_All_Vessels_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            var response = await _client.GetAsync("/api/vessel");

            response.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8",
                response.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/vessel → returns a non-empty JSON array")]
        public async Task Get_All_Vessels_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var response = await _client.GetAsync("/api/vessel");
            response.EnsureSuccessStatusCode();

            var body = await response.Content.ReadAsStringAsync();
            Assert.False(string.IsNullOrWhiteSpace(body));

            var json = JsonDocument.Parse(body);
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
        }

        [Fact(DisplayName = "POST /api/vessel → creates a new vessel")]
        public async Task Post_Adds_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var vesselType = new VesselType(
                new Name("Feeder", "Regional"),
                "Small regional feeder vessel.",
                VesselDimension.Create(150, 25, 30),
                TeuCapacity.Create(500)
            );

            var newVessel = new CreatingVesselDto(
                new Imo(4123458),
                new Name("Sea", "Explorer"),
                "Vessel for testing",
                vesselType,
                VesselPriority.Normal,
                new Name("Operator", "X"),
                ownerId: "123456789"
            );

            var response = await _client.PostAsJsonAsync("/api/vessel", newVessel);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal(4123458, json.RootElement.GetProperty("id").GetProperty("number").GetInt32());
            Assert.Equal("Vessel for testing", json.RootElement.GetProperty("description").GetString());
            Assert.Equal("123456789", json.RootElement.GetProperty("ownerId").GetString());
        }

        [Fact(DisplayName = "GET /api/vessel/{id} → returns the correct vessel")]
        public async Task Get_By_Id_Returns_Correct_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new VesselType(
                        new Name("VesselType", "Test"),
                        "Small vessel test.",
                        VesselDimension.Create(150, 25, 30),
                        TeuCapacity.Create(500)
                    );

                    db.Vessels.Add(new Vessel(
                        new Imo(5234565),
                        new Name("Ocean", "Carrier"),
                        "Ocean container vessel",
                        vesselType,
                        VesselPriority.High,
                        new Name("Op", "A"),
                        new ShippingAgentOrg(
                            new TaxNumber("123456888"),
                            new Name("Evergreen", "Marine"),
                            new Address("Demo Street", "Genoa", "16121", "Italy")
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.GetAsync("/api/vessel/5234565");
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal(5234565, json.RootElement.GetProperty("id").GetProperty("number").GetInt32());
            Assert.Equal("Ocean Carrier",
                json.RootElement.GetProperty("name").GetProperty("firstName").GetString() + " " +
                json.RootElement.GetProperty("name").GetProperty("lastName").GetString());
        }

        [Fact(DisplayName = "PUT /api/vessel/{id} → updates an existing vessel")]
        public async Task Put_Updates_Vessel()
        {
            // Reinitialize DB with both the original vessel and the new owner
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    // Vessel type
                    var vesselType = new VesselType(
                        new Name("Cargo", "Ship"),
                        "Cargo ship",
                        VesselDimension.Create(100, 20, 30),
                        TeuCapacity.Create(50)
                    );

                    // Original vessel
                    db.Vessels.Add(new Vessel(
                        new Imo(9074729),
                        new Name("Old", "Name"),
                        "Old description",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "A"),
                        new ShippingAgentOrg(
                            new TaxNumber("222222222"),
                            new Name("OwnerOld", "Ltd"),
                            new Address("Old St 12", "Lisbon", "1000-100", "Portugal")
                        )
                    ));

                    // ✅ Add new owner so the PUT can update to this owner
                    db.ShippingAgentOrgs.Add(new ShippingAgentOrg(
                        new TaxNumber("333333333"),
                        new Name("OwnerNew", "Ltd"),
                        new Address("New St 5", "Lisbon", "1000-101", "Portugal")
                    ));

                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            // Updated vessel type (same as original in this case)
            var updatedVesselType = new VesselType(
                new Name("Cargo", "Ship"),
                "Cargo ship",
                VesselDimension.Create(100, 20, 30),
                TeuCapacity.Create(50)
            );

            // PUT DTO with updated name, description, operator, priority, and new ownerId
            var updateDto = new VesselDto(
                new Imo(9074729),
                new Name("New", "Name"),
                "Updated description",
                updatedVesselType,
                VesselPriority.Low,
                new Name("Op", "B"),
                "333333333"
            );

            // Send PUT request
            var response = await _client.PutAsJsonAsync("/api/vessel/9074729", updateDto);
            response.EnsureSuccessStatusCode();

            // Parse JSON response
            var jsonString = await response.Content.ReadAsStringAsync();
            using var json = JsonDocument.Parse(jsonString);

            // Assert description updated
            Assert.Equal("Updated description", json.RootElement.GetProperty("description").GetString());

            // Assert operator updated
            var operatorFullName = json.RootElement.GetProperty("operator").GetProperty("firstName").GetString() + " " +
                                   json.RootElement.GetProperty("operator").GetProperty("lastName").GetString();
            Assert.Equal("Op B", operatorFullName);

            // Assert owner updated
            Assert.Equal("333333333", json.RootElement.GetProperty("ownerId").GetString());
        }


        [Fact(DisplayName = "PATCH /api/vessel/{id}/owner → updates vessel owner")]
        public async Task Patch_Updates_Owner()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var newOwner = "123456789";
            var content = JsonContent.Create(newOwner);

            var response = await _client.PatchAsync("/api/vessel/1234567/owner", content);
            response.EnsureSuccessStatusCode();

            //var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var jsonString = await response.Content.ReadAsStringAsync();
            using var jsonDoc = JsonDocument.Parse(jsonString);
            Assert.Equal("123456789", jsonDoc.RootElement.GetProperty("ownerId").GetString());
        }

        [Fact(DisplayName = "DELETE /api/vessel/{id} → removes a vessel")]
        public async Task Delete_Removes_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new VesselType(
                        new Name("Tug", "Boat"),
                        "Tug boat",
                        VesselDimension.Create(20, 10, 8),
                        TeuCapacity.Create(2)
                    );

                    db.Vessels.Add(new Vessel(
                        new Imo(9074729),
                        new Name("Temp", "Vessel"),
                        "Temporary",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "Del"),
                        new ShippingAgentOrg(
                            new TaxNumber("444444444"),
                            new Name("OwnerDel", "LLC"),
                            new Address("Old St 12", "Lisbon", "1000-100", "Portugal")
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.DeleteAsync("/api/vessel/9074729");
            response.EnsureSuccessStatusCode();

            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains("9074729", body);
        }
    }
}
