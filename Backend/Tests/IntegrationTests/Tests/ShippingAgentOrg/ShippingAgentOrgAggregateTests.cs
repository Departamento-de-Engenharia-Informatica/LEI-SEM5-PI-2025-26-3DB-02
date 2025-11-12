using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Services;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.ShippingAgentOrg;

public class ShippingAgentOrgAggregateTests  : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
{
    
    
    
private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public ShippingAgentOrgAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] AddAsync persists new org with representative")]
        public async Task AddAsync_Creates_Organization()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<ShippingAgentOrgService>();

            var orgDto = new CreateShippingAgentOrgDto(
                "500000001",
                "Atlantic",
                "Shipping",
                new Address("Rua Marítima 1", "Lisboa", "1000-200", "Portugal")
            );

            var repDto = new CreateShippingAgentRepDto(
                "100000001",
                new Name("John", "Doe"),
                "Portuguese",
                new ScalingRequestDto(
                    Guid.NewGuid().ToString(),
                    "Scaling request for Lisbon",
                    Status.InProgress
                ),
                "500000001"
            );

            var created = await service.AddAsync(orgDto, repDto);

            Assert.NotNull(created);
            Assert.Equal("500000001", created.TaxNumber.ToString());
            Assert.Equal("Lisboa", created.Address.City);
            Assert.Equal("Atlantic", created.Name.FirstName);
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] AddAsync throws when TaxNumber already exists")]
        public async Task AddAsync_Duplicate_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000001"),
                        new Name("Atlantic", "Shipping"),
                        new Address("Rua Marítima 1", "Lisboa", "1000-200", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ShippingAgentOrgService>();

            var orgDto = new CreateShippingAgentOrgDto(
                "500000001",
                "Duplicate",
                "Org",
                new Address("Rua Nova", "Porto", "4000-100", "Portugal")
            );

            var repDto = new CreateShippingAgentRepDto(
                "100000002",
                new Name("Jane", "Smith"),
                "Portuguese",
                new ScalingRequestDto(
                    Guid.NewGuid().ToString(),
                    "Scaling request for Porto",
                    Status.Submitted
                ),
                "500000001"
            );

            await Assert.ThrowsAsync<InvalidOperationException>(() => service.AddAsync(orgDto, repDto));
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] GetAllAsync returns persisted organizations")]
        public async Task GetAllAsync_Returns_All_Orgs()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000001"),
                        new Name("Atlantic", "Shipping"),
                        new Address("Rua Marítima 1", "Lisboa", "1000-200", "Portugal")));
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000002"),
                        new Name("Oceanic", "Logistics"),
                        new Address("Rua Nova", "Porto", "4000-100", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ShippingAgentOrgService>();

            var list = await service.GetAllAsync();

            Assert.NotNull(list);
            Assert.True(list.Count >= 2);
            Assert.Contains(list, o => o.TaxNumber.ToString() == "500000001");
            Assert.Contains(list, o => o.TaxNumber.ToString() == "500000002");
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] GetByIdAsync returns specific org or null")]
        public async Task GetByIdAsync_Returns_Org_Or_Null()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000003"),
                        new Name("Harbor", "Agency"),
                        new Address("Rua do Porto", "Setúbal", "2900-001", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<ShippingAgentOrgService>();

            var found = await service.GetByIdAsync(new TaxNumber("500000003"));
            var missing = await service.GetByIdAsync(new TaxNumber("999999999"));

            Assert.NotNull(found);
            Assert.Equal("Harbor", found.Name.FirstName);
            Assert.Null(missing);
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] UpdateAsync updates name and address")]
        public async Task UpdateAsync_Updates_Name_And_Address()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000004"),
                        new Name("Old", "Name"),
                        new Address("Rua Antiga", "Lisboa", "1000-111", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<ShippingAgentOrgService>();

            var dto = new ShippingAgentOrgDto(
                new TaxNumber("500000004"),
                new Address("Rua Nova", "Porto", "4000-200", "Portugal"),
                new Name("New", "Name")
            );

            var updated = await service.UpdateAsync(dto);

            Assert.NotNull(updated);
            Assert.Equal("New", updated.Name.FirstName);
            Assert.Equal("Porto", updated.Address.City);
        }

        [Fact(DisplayName = "[ShippingAgentOrg/Aggregate] DeleteAsync removes organization")]
        public async Task DeleteAsync_Removes_Org()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.ShippingAgentOrgs.Add(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("500000005"),
                        new Name("To", "Delete"),
                        new Address("Rua Excluir", "Faro", "8000-100", "Portugal")));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<ShippingAgentOrgService>();
            var repo = sp.GetRequiredService<IShippingAgentOrgRepository>();

            var deleted = await service.DeleteAsync(new TaxNumber("500000005"));

            Assert.NotNull(deleted);
            var still = await repo.GetByIdAsync(new TaxNumber("500000005"));
            Assert.Null(still);
        }
    }
