using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Qualifications;
using Microsoft.AspNetCore.Mvc.Testing;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Qualifications
{

    /// <summary>
    /// Integration tests for the Qualification API endpoints at the **Application level**.
    /// SUT = Application (black-box).
    ///
    /// Request path:
    /// HttpClient (TestServer)
    ///   → Routing
    ///     → QualificationController (Web/API)
    ///       → QualificationService (Application)
    ///         → IQualificationRepository / IOperationalStaffRepository / IUnitOfWork (Infra)
    ///           → APBA_PortManagementDbContext (EF Core)
    ///             → SQLite in-memory (via IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup via Utilities.Initialize/ReinitializeDbForTestsAsync + bootstrap profile "dev".
    /// </summary>
    public class QualificationApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public QualificationApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        [Fact(DisplayName = "GET /api/qualification → 200 & JSON")]
        public async Task Get_All_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            var resp = await _client.GetAsync("/api/qualification");
            resp.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8",
                resp.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/qualification → returns non-empty array (bootstrap)")]
        public async Task Get_All_Returns_Data()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            var resp = await _client.GetAsync("/api/qualification");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal(JsonValueKind.Array, json.RootElement.ValueKind);
            Assert.NotEmpty(json.RootElement.EnumerateArray());
        }

        [Fact(DisplayName = "POST /api/qualification → creates new qualification and trims description")]
        public async Task Post_Creates_And_Trims()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var payload = new { description = "   Reefer Electrical Specialist   " };

            var resp = await _client.PostAsJsonAsync("/api/qualification", payload);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var id = json.RootElement.GetProperty("id").GetString();
            var desc = json.RootElement.GetProperty("description").GetString();

            Assert.False(string.IsNullOrWhiteSpace(id));
            Assert.Equal("Reefer Electrical Specialist", desc);
        }

        [Fact(DisplayName = "POST /api/qualification → fails on duplicate description (bootstrap)")]
        public async Task Post_Fails_When_Duplicate_Description()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            // "STS Crane Operator" vem do bootstrap dev
            var payload = new { description = "STS Crane Operator" };

            var resp = await _client.PostAsJsonAsync("/api/qualification", payload);
            Assert.Equal(HttpStatusCode.Conflict, resp.StatusCode);
        }

        [Fact(DisplayName = "GET /api/qualification/{id} → returns correct qualification (bootstrap)")]
        public async Task Get_By_Id_Returns_Correct()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            var resp = await _client.GetAsync("/api/qualification/Q-RTG-OP");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("Q-RTG-OP", json.RootElement.GetProperty("id").GetString());
            Assert.Equal("RTG Crane Operator", json.RootElement.GetProperty("description").GetString());
        }

        [Fact(DisplayName = "PUT /api/qualification/{id} → updates and trims description")]
        public async Task Put_Updates_And_Trims()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            // Atualizar Q-IMDG para texto único
            var dto = new QualificationDto(id: "Q-IMDG", description: "   IMDG Dangerous Goods Handling (TEST)   ");

            var resp = await _client.PutAsJsonAsync("/api/qualification/Q-IMDG", dto);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("IMDG Dangerous Goods Handling (TEST)",
                json.RootElement.GetProperty("description").GetString());
        }

        [Fact(DisplayName = "PUT /api/qualification/{id} → fails when target description duplicates existing")]
        public async Task Put_Fails_When_Duplicate_Target_Description()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            // Tentar pôr Q-REACH-OP com descrição já existente no bootstrap
            var dto = new QualificationDto(id: "Q-REACH-OP", description: "STS Crane Operator");

            var resp = await _client.PutAsJsonAsync("/api/qualification/Q-REACH-OP", dto);
            Assert.Equal(HttpStatusCode.Conflict, resp.StatusCode);
        }

        [Fact(DisplayName = "DELETE /api/qualification/{id} → removes a qualification not in use")]
        public async Task Delete_Removes_When_Not_In_Use()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            // 1) Criar via API
            var create = await _client.PostAsJsonAsync("/api/qualification",
                new { description = "Temp Qual For Delete (TEST)" });
            Assert.Equal(HttpStatusCode.Created, create.StatusCode);
            var created = JsonDocument.Parse(await create.Content.ReadAsStringAsync());
            var id = created.RootElement.GetProperty("id").GetString();

            // 2) Remover via API
            var del = await _client.DeleteAsync($"/api/qualification/{id}");
            del.EnsureSuccessStatusCode();

            // 3) Confirmar que já não existe
            var get = await _client.GetAsync($"/api/qualification/{id}");
            Assert.Equal(HttpStatusCode.NotFound, get.StatusCode);
        }

        [Fact(DisplayName = "DELETE /api/qualification/{id} → fails when qualification is in use by staff (bootstrap)")]
        public async Task Delete_Fails_When_In_Use()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            // Q-STS-OP está atribuída a staff no bootstrap de OperationalStaff
            var resp = await _client.DeleteAsync("/api/qualification/Q-STS-OP");
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "POST /api/qualification → fails when body is malformed")]
        public async Task Post_Fails_When_Bad_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var bad = new StringContent("{ bad-json ", System.Text.Encoding.UTF8, "application/json");
            var resp = await _client.PostAsync("/api/qualification", bad);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        [Fact(DisplayName = "PUT /api/qualification/{id} → returns 404 when unknown id")]
        public async Task Put_Returns_NotFound_When_Unknown()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "officer@example.com");

            var dto = new QualificationDto(id: "Q-404", description: "Something");
            var resp = await _client.PutAsJsonAsync("/api/qualification/Q-404", dto);
            Assert.Equal(HttpStatusCode.NotFound, resp.StatusCode);
        }
    }

}