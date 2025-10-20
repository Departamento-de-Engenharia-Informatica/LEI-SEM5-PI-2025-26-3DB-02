using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.Extensions.DependencyInjection;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Vessels
{
    public class VesselAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {/*
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public VesselAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[Vessel/Aggregate] Create persists vessel with owner and trims description")]
        public async Task Create_Vessel_WithOwner_And_Trims()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var vesselService = sp.GetRequiredService<VesselService>();
            var vesselRepo = sp.GetRequiredService<IVesselRepository>();
            var vessalTypeRepo = sp.GetRequiredService<IVesselTypeRepository>();
            var shippingAgentRepo = sp.GetRequiredService<IShippingAgentOrgRepository>();
            
            var vesseltype = await vessalTypeRepo.AddAsync(
                new VesselType(
                    new Name("Bulk", "Carrier"),
                    "Bulk Carrier Vessel Type",
                    VesselDimension.Create(200, 30, 40),
                    TeuCapacity.Create(500)
                )
            );
            
            var owner = await shippingAgentRepo.AddAsync(
                new ShippingAgentOrg(
                    new TaxNumber("1234567890"),
                    new Name("OwnerCorp", "LLC"),
                    new Address("1 Port Street", "City", "00000", "Country")
                )
            );
            
            var dto = new CreatingVesselDto(
                new Imo(1234567),
                new Name("Test", "Vessel"),
                "Vessel for testing",
                vesseltype,
                VesselPriority.Normal,
                new Name("Operator", "X"),
                owner
            );

            var created = await vesselService.AddAsync(dto);
            var reloaded = await vesselRepo.GetByIdAsync(dto.Id);

            Assert.NotNull(reloaded);
            Assert.Equal("Vessel for testing", reloaded!.Description);
            Assert.Equal(owner.Id, reloaded.Owner.Id);
            Assert.Equal(vesseltype.Id, reloaded.VesselType.Id);
            Assert.Equal(dto.Operator, reloaded.Operator);
        }

        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel owner, operator, and description")]
        public async Task Update_Vessel_Changes_Owner_Operator_Description()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new VesselType(
                        new Name("Container", "Ship"),
                        "Container Ship",
                        VesselDimension.Create(300, 40, 50),
                        TeuCapacity.Create(2000)
                    );
                    db.VesselTypes.Add(vesselType);

                    var owner = new ShippingAgentOrg(
                        new TaxNumber("1111111111"),
                        new Name("OwnerOld", "Ltd"),
                        new Address("Old St", "City", "00000", "Country")
                    );

                    var vessel = new Vessel(
                        new Imo(2345674),
                        new Name("Original", "Vessel"),
                        "Original description",
                        vesselType,
                        VesselPriority.High,
                        new Name("Op", "A"),
                        owner
                    );

                    db.Vessels.Add(vessel);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();
            var vesselTypeRepo = sp.GetRequiredService<IVesselTypeRepository>();

            var vesselTypeUpdate = await vesselTypeRepo.GetByIdAsync(new Name("Container", "Ship"));

            var newOwner = new ShippingAgentOrg(
                new TaxNumber("2222222222"),
                new Name("OwnerNew", "Corp"),
                new Address("New St", "City", "12345", "Country")
            );

            // Update using CreatingVesselDto style
            var updateDto = new VesselDto(
                new Imo(2345674),
                new Name("Updated", "Vessel"),
                " Updated description ",
                vesselTypeUpdate!,
                VesselPriority.Low,
                new Name("Op", "B"),
                newOwner
            );

            var updated = await service.UpdateAsync(updateDto);
            var after = await repo.GetByIdAsync(updateDto.Id);

            Assert.NotNull(updated);
            Assert.Equal("Updated description", after!.Description);
            Assert.Equal("Op B", after.Operator.ToString());
            Assert.Equal(newOwner.Id, after.Owner.Id);
            Assert.Equal(newOwner.Name, after.Owner.Name);
        }

        [Fact(DisplayName = "[Vessel/Aggregate] Delete vessel removes it from repository")]
        public async Task Delete_Vessel_Removes_From_Repo()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new VesselType(
                        new Name("Temp", "Type"),
                        "Temporary",
                        VesselDimension.Create(50, 10, 15),
                        TeuCapacity.Create(5)
                    );
                    db.VesselTypes.Add(vesselType);

                    var owner = new ShippingAgentOrg(
                        new TaxNumber("3333333333"),
                        new Name("OwnerDel", "Ltd"),
                        new Address("Del St", "City", "00000", "Country")
                    );

                    var vessel = new Vessel(
                        new Imo(3456789),
                        new Name("Delete", "Me"),
                        "Temp",
                        vesselType,
                        VesselPriority.Normal,
                        new Name("Op", "Del"),
                        owner
                    );
                    db.Vessels.Add(vessel);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();

            var deleted = await service.DeleteAsync(new Imo(3456789));

            Assert.NotNull(deleted);
            var still = await repo.GetByIdAsync(new Imo(3456789));
            Assert.Null(still);
        }*/
    }
}
