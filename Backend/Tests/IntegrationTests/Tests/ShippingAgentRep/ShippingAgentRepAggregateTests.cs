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
// ShippingAgentRep, ScalingRequest
// ShippingAgentOrg
// ShippingAgentRepDto
// CreateShippingAgentRepDto, ScalingRequestDto
// IShippingAgentOrgRepository
// ShippingAgentRepService, IShippingAgentRepRepository
// TaxNumber, Name, Address, CitizenId, StringId<T>

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.ShippingAgentRep
{
    /// <summary>
    /// Integration + aggregate tests for ShippingAgentRep (mirrors DockAggregateTests).
    /// SUT: Application layer + aggregate via DI (Service → Repo → EF Core → SQLite in-memory)
    /// </summary>
    public class ShippingAgentRepAggregateTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public ShippingAgentRepAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[ShippingAgentRep/Aggregate] AddAsync creates and persists a new representative")]
        public async Task AddAsync_Creates_Representative()
        {
            // Use a unique org TaxNumber to avoid clashing with bootstrap data
            const string orgId = "881234567";
            const string citizen = "901000001";

            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber(orgId),
                        new Name("Rep", "Org"),
                        new Address("Rua Central", "Lisboa", "1000-001", "Portugal")
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<ShippingAgentRepService>();
            var repRepo = sp.GetRequiredService<IShippingAgentRepRepository>();

            var dto = new CreateShippingAgentRepDto(
                citizenId: citizen,
                name: new Name("John", "Doe"),
                nationality: "Portuguese",
                scalingRequest: new ScalingRequestDto(
                    "001",
                    "Initial Scaling",
                    Status.InProgress),
                org: orgId
            );

            var created = await service.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal(citizen, created.CitizenId);
            Assert.Equal("Portuguese", created.Nationality);
            Assert.Equal(orgId, created.Org.AsString());

            var reloaded = await repRepo.GetByIdAsync(new CitizenId(citizen));
            Assert.NotNull(reloaded);
            Assert.Equal("John", reloaded!.Name.FirstName);
            Assert.Equal("Doe", reloaded.Name.LastName);
        }

        [Fact(DisplayName = "[ShippingAgentRep/Aggregate] AddAsync fails when organization does not exist")]
        public async Task AddAsync_MissingOrg_Throws()
        {
            // Ensure a clean DB; choose a CitizenId very unlikely to be in bootstrap
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ShippingAgentRepService>();

            var dto = new CreateShippingAgentRepDto(
                citizenId: "950000999",
                name: new Name("Jane", "Smith"),
                nationality: "French",
                scalingRequest: new ScalingRequestDto(
                    "2",
                    "No Org Found",
                    Status.InProgress),
                org: "999111222" // Non-existent on purpose
            );

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => service.AddAsync(dto));
            Assert.Contains("not found", ex.Message, System.StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "[ShippingAgentRep/Aggregate] UpdateAsync persists updated data (Name + Nationality)")]
      
public async Task UpdateAsync_Persists_Changes()
{
    // Arrange
    const string orgId = "882345678";
    const string citizen = "901000010";

    await Utilities.ReinitializeDbForTestsAsync(
        _factory.Services,
        "dev",
        CancellationToken.None,
        async (db, ct) =>
        {
            // Seed organization
            var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                new TaxNumber(orgId),
                new Name("Org", "Main"),
                new Address("Rua 1", "Porto", "4000-001", "Portugal"));
            db.ShippingAgentOrgs.Add(org);

            // Seed representative
            db.ShippingAgentReps.Add(new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                new CitizenId(citizen),
                new Name("Old", "Name"),
                "Spanish",
                new ScalingRequest(
                    new StringId<ScalingRequest>("3"),
                    "Initial",
                    Status.InProgress),
                org.Id
            ));

            await db.SaveChangesAsync(ct);
            db.ChangeTracker.Clear();
        });

    // Act
    using (var scope = _factory.Services.CreateScope())
    {
        var sp = scope.ServiceProvider;
        var service = sp.GetRequiredService<ShippingAgentRepService>();

        var updateDto = new ShippingAgentRepDto(
            citizenId: citizen,
            name: new Name("New", "Name"),
            nationality: "German",
            scalingRequest: new ScalingRequestDto(
                "3",
                "Updated Scaling",
                Status.InProgress),
            org: new TaxNumber(orgId)
        );

        var updated = await service.UpdateAsync(updateDto);

        // Assert the returned DTO reflects changes
        Assert.NotNull(updated);
        Assert.Equal("New", updated.Name.FirstName);
        Assert.Equal("German", updated.Nationality);
        Assert.Equal("Updated Scaling", updated.ScalingRequest.Description);
        Assert.Equal(Status.InProgress, updated.ScalingRequest.Status);
    }

    // Assert persistence using a fresh scope (no stale tracking)
    using (var verifyScope = _factory.Services.CreateScope())
    {
        var repo = verifyScope.ServiceProvider.GetRequiredService<IShippingAgentRepRepository>();
        var reloaded = await repo.GetByIdAsync(new CitizenId(citizen));

        Assert.NotNull(reloaded);
        Assert.Equal("New", reloaded.Name.FirstName);
        Assert.Equal("German", reloaded.Nationality);
        Assert.Equal("Updated Scaling", reloaded.ScalingRequest.Description);
        Assert.Equal(Status.InProgress, reloaded.ScalingRequest.Status);
        Assert.Equal("3", reloaded.ScalingRequest.Id.ToString());
        Assert.Equal(orgId, reloaded.OrgTaxNumber.ToString());

      
    }
}


        [Fact(DisplayName = "[ShippingAgentRep/Aggregate] DeleteAsync removes representative")]
        public async Task DeleteAsync_Removes_Rep()
        {
            const string orgId = "883456789";
            const string citizen = "901000777";

            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber(orgId),
                        new Name("Org", "Delete"),
                        new Address("Rua 2", "Lisboa", "1000-002", "Portugal"));
                    db.ShippingAgentOrgs.Add(org);

                    db.ShippingAgentReps.Add(new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                        new CitizenId(citizen),
                        new Name("Delete", "Me"),
                        "Brazilian",
                        new ScalingRequest(
                            new StringId<ScalingRequest>("sr-004"),
                            "Remove",
                            Status.InProgress),
                        org.Id
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<ShippingAgentRepService>();

            var deleted = await service.DeleteAsync(new CitizenId(citizen));
            Assert.NotNull(deleted);

            using var verifyScope = _factory.Services.CreateScope();
            var repo = verifyScope.ServiceProvider.GetRequiredService<IShippingAgentRepRepository>();
            var still = await repo.GetByIdAsync(new CitizenId(citizen));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[ShippingAgentRep/Aggregate] GetAllAsync returns all representatives")]
        public async Task GetAllAsync_Returns_All()
        {
            const string orgId = "884567890";
            const string c1 = "901000021";
            const string c2 = "901000022";

            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var org = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber(orgId),
                        new Name("Org", "Main"),
                        new Address("Rua 3", "Faro", "8000-001", "Portugal"));
                    db.ShippingAgentOrgs.Add(org);

                    db.ShippingAgentReps.Add(new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                        new CitizenId(c1),
                        new Name("Rep", "One"),
                        "Portuguese",
                        new ScalingRequest(
                            new StringId<ScalingRequest>("sr-005"),
                            "Test",
                            Status.InProgress),
                        org.Id
                    ));
                    db.ShippingAgentReps.Add(new Backend.Domain.ShippingAgentRep.AggRoot.ShippingAgentRep(
                        new CitizenId(c2),
                        new Name("Rep", "Two"),
                        "Italian",
                        new ScalingRequest(
                            new StringId<ScalingRequest>("sr-006"),
                            "Test",
                            Status.InProgress),
                        org.Id
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ShippingAgentRepService>();

            var reps = await service.GetAllAsync();

            Assert.NotNull(reps);
            Assert.True(reps.Count >= 2);
            Assert.Contains(reps, r => r.CitizenId == c1);
            Assert.Contains(reps, r => r.CitizenId == c2);
        }
    }
}
