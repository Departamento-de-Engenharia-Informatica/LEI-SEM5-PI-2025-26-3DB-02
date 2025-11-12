using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.OperationalStaffs
{
    /// <summary>
    /// Integration tests for OperationalStaff API at the **Application level**.
    /// SUT = ASP.NET API + Application layer (caixa-preta).
    ///
    /// Fluxo por pedido:
    /// HttpClient → Routing → OperationalStaffController → OperationalStaffService
    ///   → IOperationalStaffRepository / IQualificationRepository / IUnitOfWork (Infra)
    ///     → APBA_PortManagementDbContext (EF Core) → SQLite in-memory (factory)
    ///
    /// Setup de dados:
    /// Utilities.ReinitializeDbForTestsAsync (corre bootstraps do perfil indicado)
    /// </summary>
    public class OperationalStaffApplicationTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;
        private readonly HttpClient _client;

        public OperationalStaffApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = _factory.CreateClient(new WebApplicationFactoryClientOptions
            {
                AllowAutoRedirect = false
            });
        }

        // -------------------- GETs básicos --------------------

        [Fact(DisplayName = "GET /api/operationalstaff → 200 + JSON")]
        public async Task Get_All_Returns_Success_And_Json()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var resp = await _client.GetAsync("/api/operationalstaff");
            resp.EnsureSuccessStatusCode();
            Assert.Equal("application/json; charset=utf-8",
                resp.Content.Headers.ContentType?.ToString());
        }

        [Fact(DisplayName = "GET /api/operationalstaff/{id} → devolve o staff correto")]
        public async Task Get_By_Id_Returns_Staff()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000101"),
                        new Name("Get", "Me"),
                        PhoneNumber.Create("+351910001001"),
                        Email.Create("get.me@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            var resp = await _client.GetAsync("/api/operationalstaff/0000000101");
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("0000000101", ReadId(json.RootElement));

            Assert.Equal("Get", ReadFirstName(json.RootElement));
            Assert.Equal("Me", ReadLastName(json.RootElement));
        }

        // -------------------- POST Create --------------------

        [Fact(DisplayName = "POST /api/operationalstaff → cria um staff")]
        public async Task Post_Creates_Staff()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            var body = new
            {
                id = "0000000200",
                firstName = "Alice",
                lastName = "Ops",
                email = "alice.ops@example.com",
                phoneNumber = "+351910002000",
                availability = "Active",
                qualificationIds = (string[]?)null
            };

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PostAsJsonAsync("/api/operationalstaff", body);
            Assert.Equal(HttpStatusCode.Created, resp.StatusCode);

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            Assert.Equal("0000000200", ReadId(json.RootElement));

            Assert.Equal("Alice", ReadFirstName(json.RootElement));
            Assert.Equal("Ops", ReadLastName(json.RootElement));
        }

        [Fact(DisplayName = "POST /api/operationalstaff → falha quando ID já existe (BadRequest)")]
        public async Task Post_Fails_When_Duplicate_Id()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000201"),
                        new Name("Dup", "Guy"),
                        PhoneNumber.Create("+351910002001"),
                        Email.Create("dup@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            var dup = new
            {
                id = "0000000201",
                firstName = "Dup",
                lastName = "Guy",
                email = "dup@example.com",
                phoneNumber = "+351910002001",
                availability = "Active"
            };

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PostAsJsonAsync("/api/operationalstaff", dup);
            Assert.Equal(HttpStatusCode.BadRequest, resp.StatusCode);
        }

        // -------------------- PUT Contact --------------------

        [Fact(DisplayName =
            "PATCH /api/operationalstaff/{id}/contact → atualiza email/phone parcialmente e mantém o nome")]
        public async Task Patch_Contact_Updates_Email_And_Phone_Only()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000300"),
                        new Name("Old", "Name"),
                        PhoneNumber.Create("+351910003000"),
                        Email.Create("old@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            // body APENAS com os campos parciais permitidos
            var body = new
            {
                email = "new@example.com",
                phoneNumber = "+351919993000"
            };

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var req = new HttpRequestMessage(HttpMethod.Patch, "/api/operationalstaff/0000000300/contact")
            {
                Content = JsonContent.Create(body)
            };
            var resp = await _client.SendAsync(req);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());

            // Nome mantém-se (não é alterado por este PATCH)
            Assert.Equal("Old", ReadFirstName(json.RootElement));
            Assert.Equal("Name", ReadLastName(json.RootElement));

            // Contactos são atualizados
            Assert.Equal("new@example.com", ReadEmail(json.RootElement));
            Assert.Equal("+351919993000", ReadPhone(json.RootElement));
        }

        // -------------------- PUT Availability --------------------

        [Fact(DisplayName =
            "PATCH /api/operationalstaff/{id}/availability → Active limpa janelas; OutOfService sem janela dá 400")]
        public async Task Patch_Availability_Rules()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000400"),
                        new Name("Avail", "Test"),
                        PhoneNumber.Create("+351910004000"),
                        Email.Create("avail@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            // Unavailable com janela
            var reqUnavail = new
            {
                availability = "Unavailable",
                window = new
                {
                    start = DateTime.UtcNow.Date.AddDays(1).AddHours(8),
                    end = DateTime.UtcNow.Date.AddDays(1).AddHours(12),
                    reason = "Leave",
                    kind = "Leave"
                }
            };

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            // PATCH #1: Unavailable + window
            var r1 = await _client.SendAsync(
                new HttpRequestMessage(HttpMethod.Patch, "/api/operationalstaff/0000000400/availability")
                {
                    Content = JsonContent.Create(reqUnavail)
                });
            r1.EnsureSuccessStatusCode();

            // PATCH #2: Active → limpa janelas
            var r2 = await _client.SendAsync(
                new HttpRequestMessage(HttpMethod.Patch, "/api/operationalstaff/0000000400/availability")
                {
                    Content = JsonContent.Create(new { availability = "Active", window = (object?)null })
                });
            r2.EnsureSuccessStatusCode();

            // PATCH #3: OutOfService sem janela → 400
            var r3 = await _client.SendAsync(
                new HttpRequestMessage(HttpMethod.Patch, "/api/operationalstaff/0000000400/availability")
                {
                    Content = JsonContent.Create(new { availability = "OutOfService", window = (object?)null })
                });
            Assert.Equal(HttpStatusCode.BadRequest, r3.StatusCode);
        }

        // -------------------- Activate / Deactivate --------------------

        [Fact(DisplayName = "POST /api/operationalstaff/{id}/deactivate e /activate → alterna estado")]
        public async Task Post_Deactivate_Then_Activate_Toggles()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000500"),
                        new Name("Act", "Toggle"),
                        PhoneNumber.Create("+351910005000"),
                        Email.Create("toggle@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var d = await _client.PostAsync("/api/operationalstaff/0000000500/deactivate", content: null);
            d.EnsureSuccessStatusCode();
            var jd = JsonDocument.Parse(await d.Content.ReadAsStringAsync());
            Assert.False(jd.RootElement.GetProperty("active").GetBoolean());

            var a = await _client.PostAsync("/api/operationalstaff/0000000500/activate", content: null);
            a.EnsureSuccessStatusCode();
            var ja = JsonDocument.Parse(await a.Content.ReadAsStringAsync());
            Assert.True(ja.RootElement.GetProperty("active").GetBoolean());
        }

        // -------------------- Qualifications --------------------

        [Fact(DisplayName = "POST /api/operationalstaff/{id}/qualifications/{qid} → atribui qual (usa bootstrap)")]
        public async Task Post_AddQualification_Wires_With_Bootstrap()
        {
            // perfil dev garante Q-STS-OP/Q-RTG-OP, etc.
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000600"),
                        new Name("Qual", "Add"),
                        PhoneNumber.Create("+351910006000"),
                        Email.Create("qual.add@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            var resp = await _client.PostAsync("/api/operationalstaff/0000000600/qualifications/Q-STS-OP",
                content: null);
            resp.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
            var quals = json.RootElement.GetProperty("qualifications");
            Assert.Contains(quals.EnumerateArray(), q => ReadId(q) == "Q-STS-OP");
        }

        [Fact(DisplayName = "DELETE /api/operationalstaff/{id}/qualifications/{qid} → remove qual")]
        public async Task Delete_RemoveQualification_Unlinks()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    // usaremos o service/repo via controller, por isso só seed do staff
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000601"),
                        new Name("Qual", "Del"),
                        PhoneNumber.Create("+351910006001"),
                        Email.Create("qual.del@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            // add
            var add = await _client.PostAsync("/api/operationalstaff/0000000601/qualifications/Q-RTG-OP",
                content: null);
            add.EnsureSuccessStatusCode();

            // remove
            var del = await _client.DeleteAsync("/api/operationalstaff/0000000601/qualifications/Q-RTG-OP");
            del.EnsureSuccessStatusCode();

            var json = JsonDocument.Parse(await del.Content.ReadAsStringAsync());
            var quals = json.RootElement.GetProperty("qualifications");
            Assert.DoesNotContain(quals.EnumerateArray(), q => ReadId(q) == "Q-RTG-OP");
        }

        // -------------------- Shifts --------------------

        [Fact(DisplayName = "POST /api/operationalstaff/{id}/shifts → adiciona; DELETE → remove; overlap → 400")]
        public async Task Shifts_Add_Remove_And_Overlap()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000700"),
                        new Name("Shift", "Guy"),
                        PhoneNumber.Create("+351910007000"),
                        Email.Create("shift@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            var s1 = new
            {
                start = DateTime.UtcNow.Date.AddDays(1).AddHours(6),
                end = DateTime.UtcNow.Date.AddDays(1).AddHours(14),
                until = (DateTime?)null,
                recurrence = "None"
            };

            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com");

            // Add
            var addResp = await _client.PostAsJsonAsync("/api/operationalstaff/0000000700/shifts", s1);
            addResp.EnsureSuccessStatusCode();

            // Overlap → 400
            var s2 = new
            {
                start = DateTime.UtcNow.Date.AddDays(1).AddHours(13),
                end = DateTime.UtcNow.Date.AddDays(1).AddHours(16),
                until = (DateTime?)null,
                recurrence = "None"
            };
            var overlap = await _client.PostAsJsonAsync("/api/operationalstaff/0000000700/shifts", s2);
            Assert.Equal(HttpStatusCode.BadRequest, overlap.StatusCode);

            // Remove com body num DELETE
            var removeReq = new HttpRequestMessage(HttpMethod.Delete, "/api/operationalstaff/0000000700/shifts")
            {
                Content = JsonContent.Create(s1 with { until = null, recurrence = "None" })
            };
            var del = await _client.SendAsync(removeReq);
            del.EnsureSuccessStatusCode();

            // Confirma via GET
            var get = await _client.GetAsync("/api/operationalstaff/0000000700");
            get.EnsureSuccessStatusCode();
            var json = JsonDocument.Parse(await get.Content.ReadAsStringAsync());
            var shifts = json.RootElement.GetProperty("shifts");
            Assert.Equal(0, shifts.GetArrayLength());
        }

        // -------------------- Search --------------------

        [Fact(DisplayName = "GET /api/operationalstaff/search → filtra por nome/ativo/qualificação")]
        public async Task Search_Filters()
        {
            // Vamos precisar de uma qual existente (perfil dev) e 2 staff
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000801"),
                        new Name("Mario", "Rossi"),
                        PhoneNumber.Create("+351910008001"),
                        Email.Create("mario@example.com"),
                        true, AvailabilityType.Active));

                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000802"),
                        new Name("Maria", "Silva"),
                        PhoneNumber.Create("+351910008002"),
                        Email.Create("maria@example.com"),
                        true, AvailabilityType.Active));

                    await db.SaveChangesAsync(ct);
                });

            // 🔐 garantir role certa para endpoints protegidos
            _client.DefaultRequestHeaders.Remove("Authorization");
            _client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "operator@example.com"); // LogisticsOperator
            
            // atribui qual a um deles via API (e confirma sucesso)
            var addQual = await _client.PostAsync("/api/operationalstaff/0000000802/qualifications/Q-STS-OP", content: null);
            addQual.EnsureSuccessStatusCode();
            
            // by name contains "Mar"
            var byName = await _client.GetAsync("/api/operationalstaff/search?name=Mar");
            byName.EnsureSuccessStatusCode();
            var j1 = JsonDocument.Parse(await byName.Content.ReadAsStringAsync());
            Assert.True(j1.RootElement.GetArrayLength() >= 2);

            // by qualification
            var byQual = await _client.GetAsync("/api/operationalstaff/search?qualificationId=Q-STS-OP");
            byQual.EnsureSuccessStatusCode();
            var j2 = JsonDocument.Parse(await byQual.Content.ReadAsStringAsync());
            Assert.Contains(j2.RootElement.EnumerateArray(),
                e => ReadId(e) == "0000000802");

            // by active=false (deactivate um e procura)
            var deact = await _client.PostAsync("/api/operationalstaff/0000000801/deactivate", content: null);
            deact.EnsureSuccessStatusCode();

            var inactive = await _client.GetAsync("/api/operationalstaff/search?active=false");
            inactive.EnsureSuccessStatusCode();
            var j3 = JsonDocument.Parse(await inactive.Content.ReadAsStringAsync());
            Assert.Contains(j3.RootElement.EnumerateArray(),
                e => ReadId(e) == "0000000801");
        }

        // -------------------- Helpers para JSON dynâmico --------------------

        private static string? ReadId(JsonElement root)
        {
            if (!root.TryGetProperty("id", out var idEl)) return null;

            if (idEl.ValueKind == JsonValueKind.String)
                return idEl.GetString();

            if (idEl.ValueKind == JsonValueKind.Object)
            {
                if (idEl.TryGetProperty("entityID", out var e)) return e.GetString();
                if (idEl.TryGetProperty("value", out var v)) return v.GetString();
                if (idEl.TryGetProperty("asString", out var a)) return a.GetString();
                foreach (var p in idEl.EnumerateObject())
                    if (p.Value.ValueKind == JsonValueKind.String)
                        return p.Value.GetString();
            }

            return null;
        }

        private static string? ReadEmail(JsonElement root)
        {
            if (!root.TryGetProperty("email", out var el)) return null;

            if (el.ValueKind == JsonValueKind.String)
                return el.GetString();

            if (el.ValueKind == JsonValueKind.Object)
            {
                if (el.TryGetProperty("address", out var a)) return a.GetString();
                if (el.TryGetProperty("value", out var v)) return v.GetString();
                foreach (var p in el.EnumerateObject())
                    if (p.Value.ValueKind == JsonValueKind.String)
                        return p.Value.GetString();
            }

            return null;
        }

        private static string? ReadPhone(JsonElement root)
        {
            // alguns DTOs podem chamar "phoneNumber" ou "phone"
            if (!root.TryGetProperty("phoneNumber", out var el))
            {
                if (!root.TryGetProperty("phone", out el))
                    return null;
            }

            if (el.ValueKind == JsonValueKind.String)
                return el.GetString();

            if (el.ValueKind == JsonValueKind.Object)
            {
                if (el.TryGetProperty("number", out var n)) return n.GetString();
                if (el.TryGetProperty("value", out var v)) return v.GetString();
                foreach (var p in el.EnumerateObject())
                    if (p.Value.ValueKind == JsonValueKind.String)
                        return p.Value.GetString();
            }

            return null;
        }

        private static string? ReadFirstName(JsonElement root)
        {
            if (root.TryGetProperty("name", out var nameEl) && nameEl.ValueKind == JsonValueKind.Object)
                if (nameEl.TryGetProperty("firstName", out var fn))
                    return fn.GetString();

            if (root.TryGetProperty("firstName", out var flatFn) && flatFn.ValueKind == JsonValueKind.String)
                return flatFn.GetString();

            // fallback se vier como "name": "Get Me"
            if (root.TryGetProperty("name", out var nameStr) && nameStr.ValueKind == JsonValueKind.String)
                return nameStr.GetString()?.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();

            return null;
        }

        private static string? ReadLastName(JsonElement root)
        {
            if (root.TryGetProperty("name", out var nameEl) && nameEl.ValueKind == JsonValueKind.Object)
                if (nameEl.TryGetProperty("lastName", out var ln))
                    return ln.GetString();

            if (root.TryGetProperty("lastName", out var flatLn) && flatLn.ValueKind == JsonValueKind.String)
                return flatLn.GetString();

            // fallback se vier como "name": "Get Me"
            if (root.TryGetProperty("name", out var nameStr) && nameStr.ValueKind == JsonValueKind.String)
            {
                var parts = nameStr.GetString()?.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                if (parts is { Length: >= 2 }) return parts[^1];
            }

            return null;
        }
    }
}