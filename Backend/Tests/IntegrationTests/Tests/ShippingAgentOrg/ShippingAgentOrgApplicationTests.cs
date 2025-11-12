using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.ShippingAgentOrg
{
    /// <summary>
    /// Application-level integration tests for ShippingAgentOrgController.
    /// Covers controller + service + EF Core end-to-end.
    /// </summary>
    public class ShippingAgentOrgApplicationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public ShippingAgentOrgApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        // ---------------------------------------------------------------------
        // GET ALL
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "GET /api/ShippingAgentOrg → returns data when seeded")]
        public async Task Get_All_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("555555551"),
                    new Name("Evergreen", "Marine"),
                    new Address("Demo Street 1", "Genoa", "16121", "Italy")));
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("555555552"),
                    new Name("MSC", "Shipping"),
                    new Address("Rua da Doca", "Madrid", "28001", "Spain")));
                await db.SaveChangesAsync(ct);
            });

            var resp = await _client.GetAsync("/api/ShippingAgentOrg");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            var json = JsonDocument.Parse(body);

            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            var first = json.RootElement[0];
            Assert.NotNull(first.GetProperty("taxNumber").GetProperty("entityID").GetString());
            Assert.NotNull(first.GetProperty("name").GetProperty("firstName").GetString());
        }

        // ---------------------------------------------------------------------
        // GET BY ID
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "GET /api/ShippingAgentOrg/{taxNumber} → returns single org")]
        public async Task Get_ById_Returns_Single_Org()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("999999001"),
                    new Name("Oceanic", "Lines"),
                    new Address("Rua Azul", "Lisboa", "1000-001", "Portugal")));
                await db.SaveChangesAsync(ct);
            });

            var resp = await _client.GetAsync("/api/ShippingAgentOrg/999999001");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("999999001", json.RootElement.GetProperty("taxNumber").GetProperty("entityID").GetString());
            Assert.Equal("Oceanic", json.RootElement.GetProperty("name").GetProperty("firstName").GetString());
        }

        // ---------------------------------------------------------------------
        // POST
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "POST /api/ShippingAgentOrg → creates organization successfully")]
        public async Task Post_Creates_Organization()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var payload = new
            {
                org = new
                {
                    taxNumber = "454545456",
                    mainName = "apple",
                    alternativeName = "tv",
                    address = new
                    {
                        street = "bigApple",
                        city = "Montecito",
                        postalCode = "4050-107",
                        country = "Portugal"
                    }
                },
                rep = new
                {
                    citizenId = "999999999",
                    name = new { firstName = "stringsr", lastName = "stringfff" },
                    nationality = "Português",
                    scalingRequest = new { id = "4", description = "stringddd", status = "InProgress" },
                    org = "454545456"
                }
            };

            var resp = await _client.PostAsJsonAsync("/api/ShippingAgentOrg", payload);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("454545456", json.RootElement.GetProperty("taxNumber").GetProperty("entityID").GetString());
            Assert.Equal("apple", json.RootElement.GetProperty("name").GetProperty("firstName").GetString());
        }

        [Fact(DisplayName = "POST /api/ShippingAgentOrg → fails when duplicate tax number")]
        public async Task Post_Fails_Duplicate()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("123123123"),
                    new Name("Old", "Agency"),
                    new Address("Rua Velha", "Porto", "4000-100", "Portugal")));
                await db.SaveChangesAsync(ct);
            });

            var payload = new
            {
                org = new
                {
                    taxNumber = "123123123",
                    mainName = "Old",
                    alternativeName = "Agency",
                    address = new
                    {
                        street = "Rua Velha",
                        city = "Porto",
                        postalCode = "4000-100",
                        country = "Portugal"
                    }
                },
                rep = new
                {
                    citizenId = "100000002",
                    name = new { firstName = "Jane", lastName = "Smith" },
                    nationality = "Português",
                    scalingRequest = new { id = "10", description = "Scaling", status = "Submitted" },
                    org = "123123123"
                }
            };

            var resp = await _client.PostAsJsonAsync("/api/ShippingAgentOrg", payload);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        // ---------------------------------------------------------------------
        // PUT (Update)
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "PUT /api/ShippingAgentOrg/{taxNumber} → updates org successfully")]
        public async Task Put_Updates_Organization()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("111111111"),
                    new Name("Old", "Org"),
                    new Address("Rua Antiga", "Lisboa", "1000-111", "Portugal")));
                await db.SaveChangesAsync(ct);
            });

            // ✅ FIXED: send taxNumber as object with entityID to match DTO expectation
            var dto = new
            {
                taxNumber = new { entityID = "111111111" },
                name = new { firstName = "New", lastName = "Org" },
                address = new { street = "Rua Nova", city = "Porto", postalCode = "4000-200", country = "Portugal" }
            };

            var resp = await _client.PutAsJsonAsync("/api/ShippingAgentOrg/111111111", dto);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("New", json.RootElement.GetProperty("name").GetProperty("firstName").GetString());
            Assert.Equal("Porto", json.RootElement.GetProperty("address").GetProperty("city").GetString());
        }

        // ---------------------------------------------------------------------
        // PUT (Mismatch)
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "PUT /api/ShippingAgentOrg/{taxNumber} → fails when id mismatch")]
        public async Task Put_Fails_When_Id_Mismatch()
        {
            var dto = new
            {
                taxNumber = "888888888",
                name = new { firstName = "Mismatch", lastName = "Case" },
                address = new { street = "Rua Nova", city = "Lisboa", postalCode = "1000-100", country = "Portugal" }
            };

            var resp = await _client.PutAsJsonAsync("/api/ShippingAgentOrg/999999999", dto);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        // ---------------------------------------------------------------------
        // DELETE
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "DELETE /api/ShippingAgentOrg/{taxNumber} → removes organization")]
        public async Task Delete_Removes_Org()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("222222222"),
                    new Name("Delete", "Me"),
                    new Address("Rua Excluir", "Faro", "8000-100", "Portugal")));
                await db.SaveChangesAsync(ct);
            });

            var resp = await _client.DeleteAsync("/api/ShippingAgentOrg/222222222");
            resp.EnsureSuccessStatusCode();

            var body = await resp.Content.ReadAsStringAsync();
            Assert.Contains("222222222", body);
        }

        // ---------------------------------------------------------------------
        // GET BY NAME
        // ---------------------------------------------------------------------
        [Fact(DisplayName = "GET /api/ShippingAgentOrg/by-name/{name} → filters correctly")]
        public async Task Get_ByName_Returns_Filtered()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None, async (db, ct) =>
            {
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("333333333"),
                    new Name("Oceanic", "Logistics"),
                    new Address("Rua Nova", "Porto", "4000-100", "Portugal")));
                db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                    new TaxNumber("444444444"),
                    new Name("Atlantic", "Lines"),
                    new Address("Rua do Mar", "Lisboa", "1000-300", "Portugal")));
                await db.SaveChangesAsync(ct);
            });

            var resp = await _client.GetAsync("/api/ShippingAgentOrg/by-name/Oceanic");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Single(json.RootElement.EnumerateArray());
            Assert.Equal("Oceanic", json.RootElement[0].GetProperty("name").GetProperty("firstName").GetString());
        }
    }
}
