using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Service;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.ShippingAgentRep
{
    public class ShippingAgentRepApplicationTests 
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public ShippingAgentRepApplicationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[ShippingAgentRep/App] AddAsync creates and persists a new representative")]
        public async Task AddAsync_Creates_Representative()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.RemoveRange(db.ShippingAgentOrgs);
                    db.ShippingAgentReps.RemoveRange(db.ShippingAgentReps);
                    await db.SaveChangesAsync(ct);

                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("111111111"),
                        new Name("Main", "Org"),
                        new Address("Rua das Flores 10", "Lisbon", "1000-001", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var service = sp.GetRequiredService<IShippingAgentRepService>();
            var repo = sp.GetRequiredService<IShippingAgentRepRepository>();

            var dto = new CreateShippingAgentRepDto(
                citizenId: "900001111",
                name: new Name("John", "Doe"),
                nationality: "Portugal",
                scalingRequest: new ScalingRequestDto("1", "Initial scaling", Status.InProgress),
                org: "111111111"
            );

            var created = await service.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal("900001111", created.CitizenId);

            var reloaded = await repo.GetByIdAsync(new CitizenId("900001111"));
            Assert.NotNull(reloaded);
            Assert.Equal("John", reloaded.Name.FirstName);
        }

        [Fact(DisplayName = "[ShippingAgentRep/App] AddAsync throws if organization not found")]
        public async Task AddAsync_Throws_If_Org_Not_Found()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<IShippingAgentRepService>();

            var dto = new CreateShippingAgentRepDto(
                citizenId: "900009999",
                name: new Name("Jane", "Smith"),
                nationality: "Spain",
                scalingRequest: new ScalingRequestDto("2", "Scaling Test", Status.Submitted),
                org: "999999999"
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => service.AddAsync(dto));
            Assert.Contains("not found", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "[ShippingAgentRep/App] UpdateAsync persists name and nationality changes")]
        public async Task UpdateAsync_Persists_Changes()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.RemoveRange(db.ShippingAgentOrgs);
                    db.ShippingAgentReps.RemoveRange(db.ShippingAgentReps);
                    await db.SaveChangesAsync(ct);

                    var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("222222222"),
                        new Name("Org", "Base"),
                        new Address("Rua Nova 5", "Porto", "4000-001", "Portugal"));

                    var rep = new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                        new CitizenId("900002222"),
                        new Name("Old", "Name"),
                        "OldCountry",
                        new ScalingRequest(new StringId<ScalingRequest>("3"), "Desc", Status.InProgress),
                        org.Id);

                    db.ShippingAgentOrgs.Add(org);
                    db.ShippingAgentReps.Add(rep);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<IShippingAgentRepService>();
            var repo = sp.GetRequiredService<IShippingAgentRepRepository>();

            var dto = new ShippingAgentRepDto(
                citizenId: "900002222",
                name: new Name("New", "Name"),
                nationality: "NewCountry",
                scalingRequest: new ScalingRequestDto("3", "Updated Scaling", Status.Approved),
                org: new TaxNumber("222222222")
            );

            var updated = await service.UpdateAsync(dto);
            Assert.NotNull(updated);

            using var verifyScope = _factory.Services.CreateScope();
            var verifyRepo = verifyScope.ServiceProvider.GetRequiredService<IShippingAgentRepRepository>();
            var reloaded = await verifyRepo.GetByIdAsync(new CitizenId("900002222"));

            Assert.NotNull(reloaded);
            Assert.Equal("New", reloaded.Name.FirstName);
            Assert.Equal("NewCountry", reloaded.Nationality);
        }

        [Fact(DisplayName = "[ShippingAgentRep/App] DeleteAsync removes representative")]
        public async Task DeleteAsync_Removes_Representative()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.RemoveRange(db.ShippingAgentOrgs);
                    db.ShippingAgentReps.RemoveRange(db.ShippingAgentReps);
                    await db.SaveChangesAsync(ct);

                    var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("333333333"),
                        new Name("Main", "Org"),
                        new Address("Rua Central 9", "Lisbon", "1000-002", "Portugal"));

                    var rep = new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                        new CitizenId("900003333"),
                        new Name("Delete", "Me"),
                        "Portugal",
                        new ScalingRequest(new StringId<ScalingRequest>("4"), "Delete Test", Status.Submitted),
                        org.Id);

                    db.ShippingAgentOrgs.Add(org);
                    db.ShippingAgentReps.Add(rep);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<IShippingAgentRepService>();
            var repo = sp.GetRequiredService<IShippingAgentRepRepository>();

            var deleted = await service.DeleteAsync(new CitizenId("900003333"));
            Assert.NotNull(deleted);

            var reloaded = await repo.GetByIdAsync(new CitizenId("900003333"));
            Assert.Null(reloaded);
        }

        [Fact(DisplayName = "[ShippingAgentRep/App] GetAllAsync returns all persisted representatives")]
        public async Task GetAllAsync_Returns_All()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.RemoveRange(db.ShippingAgentOrgs);
                    db.ShippingAgentReps.RemoveRange(db.ShippingAgentReps);
                    await db.SaveChangesAsync(ct);

                    var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("444444444"),
                        new Name("Global", "Org"),
                        new Address("Rua do Comércio 1", "Lisbon", "1000-003", "Portugal"));

                    db.ShippingAgentOrgs.Add(org);

                    db.ShippingAgentReps.AddRange(
                        new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                            new CitizenId("900004444"),
                            new Name("Alpha", "Rep"),
                            "Portugal",
                            new ScalingRequest(new StringId<ScalingRequest>("5"), "Desc", Status.Approved),
                            org.Id),
                        new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                            new CitizenId("900005555"),
                            new Name("Beta", "Rep"),
                            "Spain",
                            new ScalingRequest(new StringId<ScalingRequest>("6"), "Desc", Status.Submitted),
                            org.Id)
                    );
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<IShippingAgentRepService>();

            var list = await service.GetAllAsync();

            Assert.NotNull(list);
            Assert.True(list.Count >= 2);
            Assert.Contains(list, x => x.CitizenId == "900004444");
            Assert.Contains(list, x => x.CitizenId == "900005555");
        }
    }
}
