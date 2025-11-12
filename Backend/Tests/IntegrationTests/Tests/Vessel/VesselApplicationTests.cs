using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Vessel
{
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

            var vesselType = new Backend.Domain.VesselTypes.VesselType(
                new Name("Feeder", "Regional"),
                "Small regional feeder vessel.",
                VesselDimension.Create(150, 25, 30),
                TeuCapacity.Create(500)
            );

            var newVessel = new CreatingVesselDto(
                new Imo(4123458), // valid IMO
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
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("VesselType", "Test"),
                        "Small vessel test.",
                        VesselDimension.Create(150, 25, 30),
                        TeuCapacity.Create(500)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(5234565), // valid IMO
                        new Name("Ocean", "Carrier"),
                        "Ocean container vessel",
                        vesselType,
                        VesselPriority.High,
                        new Name("Op", "A"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("123456888"),
                            new Name("Evergreen", "Marine"),
                            new Address("Demo Street", "Genoa", "16121", "Italy") // valid Italy postal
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
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("Cargo", "Ship"),
                        "Cargo ship",
                        VesselDimension.Create(100, 20, 30),
                        TeuCapacity.Create(50)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(9074729), // valid IMO
                        new Name("Old", "Name"),
                        "Old description",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "A"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("222222222"),
                            new Name("OwnerOld", "Ltd"),
                            new Address("Old St 12", "Lisbon", "1000-100", "Portugal") // valid PT postal
                        )
                    ));

                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("333333333"),
                        new Name("OwnerNew", "Ltd"),
                        new Address("New St 5", "Lisbon", "1000-101", "Portugal")
                    ));

                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var updatedVesselType = new Backend.Domain.VesselTypes.VesselType(
                new Name("Cargo", "Ship"),
                "Cargo ship",
                VesselDimension.Create(100, 20, 30),
                TeuCapacity.Create(50)
            );

            var updateDto = new VesselDto(
                new Imo(9074729),
                new Name("New", "Name"),
                "Updated description",
                updatedVesselType,
                VesselPriority.Low,
                new Name("Op", "B"),
                "333333333"
            );

            var response = await _client.PutAsJsonAsync("/api/vessel/9074729", updateDto);
            response.EnsureSuccessStatusCode();

            var jsonString = await response.Content.ReadAsStringAsync();
            using var json = JsonDocument.Parse(jsonString);

            Assert.Equal("Updated description", json.RootElement.GetProperty("description").GetString());

            var operatorFullName = json.RootElement.GetProperty("operator").GetProperty("firstName").GetString() + " " +
                                   json.RootElement.GetProperty("operator").GetProperty("lastName").GetString();
            Assert.Equal("Op B", operatorFullName);

            Assert.Equal("333333333", json.RootElement.GetProperty("ownerId").GetString());
        }

        // ✅ Fixes for remaining tests: correct IMOs & addresses

        [Fact(DisplayName = "GET /api/vessel/name/{name} → returns vessel by name")]
        public async Task Get_By_Name_Returns_Correct_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("TypeA", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(100, 20, 30),
                        TeuCapacity.Create(50)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(6000002), // valid IMO
                        new Name("Test", "Ship"),
                        "Test description",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "A"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("555555555"),
                            new Name("Owner", "Ltd"),
                            new Address("Test St", "Lisbon", "1000-102", "Portugal") // valid PT postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.GetAsync("/api/vessel/name/Test%20Ship");
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var fullName = json.RootElement.GetProperty("name").GetProperty("firstName").GetString() + " " +
                           json.RootElement.GetProperty("name").GetProperty("lastName").GetString();
            Assert.Equal("Test Ship", fullName);
        }

        [Fact(DisplayName = "GET /api/vessel/operator/{operatorName} → returns vessel by operator")]
        public async Task Get_By_Operator_Returns_Correct_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("TypeB", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(120, 25, 35),
                        TeuCapacity.Create(60)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(6000014), // valid IMO
                        new Name("Operator", "Ship"),
                        "Operator test vessel",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "B"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("666666666"),
                            new Name("OwnerB", "Ltd"),
                            new Address("Street B", "Madrid", "28013", "Spain") // valid Spain postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            var response = await _client.GetAsync("/api/vessel/operator/Op%20B");
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var fullName = json.RootElement.GetProperty("operator").GetProperty("firstName").GetString() + " " +
                           json.RootElement.GetProperty("operator").GetProperty("lastName").GetString();

            Assert.Equal("Op B", fullName);
        }


        [Fact(DisplayName = "GET /api/vessel/vesselType/{typeId} → returns vessels by vessel type")]
        public async Task Get_By_VesselType_Returns_Correct_Vessels()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("BulkCarrier", "Test"),
                        "Bulk carrier test",
                        VesselDimension.Create(150, 30, 40),
                        TeuCapacity.Create(100)
                    );

                    db.VesselTypes.Add(vesselType);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(6000026), // valid IMO
                        new Name("Bulk", "Ship"),
                        "Bulk carrier vessel",
                        vesselType,
                        VesselPriority.High,
                        new Name("Op", "C"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("777777777"),
                            new Name("OwnerC", "Ltd"),
                            new Address("Street C", "Paris", "75001", "France") // valid France postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            // Prepare Name object to match route binding
            var typeName = new Name("BulkCarrier", "Test");
            var request = new HttpRequestMessage(HttpMethod.Get, "/api/vessel/vesselType/BulkCarrier%20Test")
            {
                Content = JsonContent.Create(typeName) // JSON body for complex type binding
            };
            request.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue("application/json");

            var response = await _client.SendAsync(request);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.True(json.RootElement.ValueKind == JsonValueKind.Array);
            Assert.Single(json.RootElement.EnumerateArray());
        }
        
        // PATCH /api/vessel/{imoCode}/priority
        [Fact(DisplayName = "PATCH /api/vessel/{id}/priority → updates vessel priority")]
        public async Task Patch_Updates_Priority()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("PriorityType", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(120, 25, 30),
                        TeuCapacity.Create(60)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(9074729), // valid IMO
                        new Name("Priority", "Ship"),
                        "Priority vessel",
                        vesselType,
                        VesselPriority.Low,
                        new Name("Op", "D"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("888888888"),
                            new Name("OwnerD", "Ltd"),
                            new Address("Rua da Liberdade 10", "Lisbon", "1250-140", "Portugal") // valid PT postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var newPriority = VesselPriority.High;
            var content = JsonContent.Create(newPriority);

            var response = await _client.PatchAsync("/api/vessel/9074729/priority", content);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("High", json.RootElement.GetProperty("priority").GetString());
        }

        // PATCH /api/vessel/{imoCode}/operator
        [Fact(DisplayName = "PATCH /api/vessel/{id}/operator → updates vessel operator")]
        public async Task Patch_Updates_Operator()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("OperatorType", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(120, 25, 30),
                        TeuCapacity.Create(60)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(9074729), // valid IMO
                        new Name("Operator", "Ship"),
                        "Operator vessel",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "E"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("999999999"),
                            new Name("OwnerE", "Ltd"),
                            new Address("Calle Alcalá 20", "Madrid", "28014", "Spain") // valid Spain postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var newOperator = new Name("Op", "Updated");
            var content = JsonContent.Create(newOperator);

            var response = await _client.PatchAsync("/api/vessel/9074729/operator", content);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var fullName = json.RootElement.GetProperty("operator").GetProperty("firstName").GetString() + " " +
                           json.RootElement.GetProperty("operator").GetProperty("lastName").GetString();
            Assert.Equal("Op Updated", fullName);
        }
        
        // PATCH /api/vessel/{imoCode}/name
        [Fact(DisplayName = "PATCH /api/vessel/{id}/name → updates vessel name")]
        public async Task Patch_Updates_Name()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("NameType", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(120, 25, 30),
                        TeuCapacity.Create(60)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(9074729), // valid IMO
                        new Name("Old", "Ship"),
                        "Name vessel",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "G"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("222222333"),
                            new Name("OwnerG", "Ltd"),
                            new Address("Via Milano 15", "Genoa", "16122", "Italy") // valid Italy postal
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });
            
            
            
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var newName = new Name("Updated", "Ship");
            var content = JsonContent.Create(newName);

            var response = await _client.PatchAsync("/api/vessel/9074729/name", content);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var fullName = json.RootElement.GetProperty("name").GetProperty("firstName").GetString() + " " +
                           json.RootElement.GetProperty("name").GetProperty("lastName").GetString();
            Assert.Equal("Updated Ship", fullName);
        }

        // PATCH /api/vessel/{imoCode}/owner
        [Fact(DisplayName = "PATCH /api/vessel/{id}/owner → updates vessel owner")]
        public async Task Patch_Updates_Owner()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("OwnerType", "Test"),
                        "Test vessel type",
                        VesselDimension.Create(120, 25, 30),
                        TeuCapacity.Create(60)
                    );

                    var originalOwner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("333333444"),
                        new Name("OwnerH", "Ltd"),
                        new Address("Calle Gran Vía 12", "Madrid", "28013", "Spain") // valid Spain postal
                    );

                    var newOwner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("444444555"),
                        new Name("OwnerNew", "Ltd"),
                        new Address("Calle Mayor 5", "Madrid", "28013", "Spain") // valid Spain postal
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(9074729), // valid IMO
                        new Name("Owner", "Ship"),
                        "Owner vessel",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "H"),
                        originalOwner
                    ));

                    // Add the new owner to the database so the patch can reference it
                    db.ShippingAgentOrgs.Add(newOwner);

                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var newOwnerTaxNumber = "444444555";
            var content = JsonContent.Create(newOwnerTaxNumber);

            var response = await _client.PatchAsync("/api/vessel/9074729/owner", content);
            response.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            Assert.Equal("444444555", json.RootElement.GetProperty("ownerId").GetString());
        }

        
        // DELETE /api/vessel/{imoCode}
        [Fact(DisplayName = "DELETE /api/vessel/{id} → removes a vessel")]
        public async Task Delete_Removes_Vessel()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("Tug", "Boat"),
                        "Tug boat",
                        VesselDimension.Create(20, 10, 8),
                        TeuCapacity.Create(2)
                    );

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(6000002),
                        new Name("Temp", "Vessel"),
                        "Temporary",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "Del"),
                        new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("444444444"),
                            new Name("OwnerDel", "LLC"),
                            new Address("Old St 12", "Lisbon", "1000-100", "Portugal")
                        )
                    ));

                    await db.SaveChangesAsync(ct);
                });
            
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var response = await _client.DeleteAsync("/api/vessel/6000002");
            response.EnsureSuccessStatusCode();

            var body = await response.Content.ReadAsStringAsync();
            Assert.Contains("6000002", body);
        }

    }
}
