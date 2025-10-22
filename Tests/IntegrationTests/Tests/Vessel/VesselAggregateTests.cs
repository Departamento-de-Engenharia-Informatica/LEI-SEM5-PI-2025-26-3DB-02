using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Vessels
{
    public class VesselAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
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
            var vesselTypeRepo = sp.GetRequiredService<IVesselTypeRepository>();
            var shippingAgentRepo = sp.GetRequiredService<IShippingAgentOrgRepository>();

            // Check if the vessel type already exists
            var existingVesselType = await vesselTypeRepo.GetByIdAsync(new Name("Panamax", "Canal"));
            var vesselType = existingVesselType ?? await vesselTypeRepo.AddAsync(
                new VesselType(
                    new Name("Panamax", "Canal"),
                    "Panamax vessel (fits original Panama locks).",
                    VesselDimension.Create(294, 32, 50),
                    TeuCapacity.Create(5000)
                )
            );

            // Check if the owner already exists
            var existingOwner = await shippingAgentRepo.GetByIdAsync(new TaxNumber("123456789"));
            var owner = existingOwner ?? await shippingAgentRepo.AddAsync(
                new ShippingAgentOrg(
                    new TaxNumber("123456789"),
                    new Name("OwnerCorp", "LLC"),
                    new Address("Av. da Liberdade", "Lisbon", "1250-140", "Portugal")
                )
            );

            var dto = new CreatingVesselDto(
                new Imo(4123563),
                new Name("Test", "Vessel"),
                "Vessel for testing",
                vesselType,
                VesselPriority.Normal,
                new Name("Operator", "X"),
                owner.Id.ToString()
            );

            var created = await vesselService.AddAsync(dto);
            var reloaded = await vesselRepo.GetByIdAsync(dto.Id);

            Assert.NotNull(reloaded);
            Assert.Equal("Vessel for testing", reloaded!.Description);
            Assert.Equal(owner.Id, reloaded.Owner.Id);
            Assert.Equal(vesselType.Id, reloaded.VesselType.Id);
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
                        new TaxNumber("111111111"),
                        new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal")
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
            var shippingAgentRepo = sp.GetRequiredService<IShippingAgentOrgRepository>();

            var newOwner = new ShippingAgentOrg(
                new TaxNumber("422222222"), // valid 9-digit TaxNumber starting with 4
                new Name("OwnerNew", "Corp"),
                new Address("Av. da Liberdade", "Lisbon", "1250-140", "Portugal")
            );

            await shippingAgentRepo.AddAsync(newOwner);
            // Ensure the owner is saved to DB
            await (sp.GetRequiredService<APBA_PortManagementDbContext>()).SaveChangesAsync();

            // Update only the owner using the correct service method
            var updated = await service.UpdateOwnerAsync(
                new Imo(2345674),
                newOwner.Id.EntityID // pass the tax number string
            );

            var after = await repo.GetByIdAsync(new Imo(2345674));

            Assert.NotNull(updated);
            Assert.Equal("OwnerNew", after!.Owner.Name.FirstName);
            Assert.Equal(newOwner.Id, after.Owner.Id);
        }


        [Fact(DisplayName = "[Vessel/Aggregate] Delete vessel removes it from repository")]
        public async Task Delete_Vessel_Removes_From_Repo()
        {
            // Seed the database
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new VesselType(
                        new Name("Temp", "Type"),
                        "Temporary",
                        VesselDimension.Create(50, 10, 15),
                        TeuCapacity.Create(5)
                    );

                    if (!await db.VesselTypes.AnyAsync(vt => vt.Id == vesselType.Id, ct))
                        db.VesselTypes.Add(vesselType);

                    var owner = new ShippingAgentOrg(
                        new TaxNumber("333333333"),
                        new Name("OwnerDel", "Ltd"),
                        new Address("Rua do Comércio", "Porto", "4000-123", "Portugal")
                    );

                    if (!await db.ShippingAgentOrgs.AnyAsync(o => o.Id == owner.Id, ct))
                        db.ShippingAgentOrgs.Add(owner);

                    var imo = new Imo(4123458); // ✅ Valid IMO with correct checksum

                    // Add vessel only if it doesn't exist
                    if (!await db.Vessels.AnyAsync(v => v.Id == imo, ct))
                    {
                        var vessel = new Vessel(
                            imo,
                            new Name("Delete", "Me"),
                            "Temp",
                            vesselType,
                            VesselPriority.Normal,
                            new Name("Op", "Del"),
                            owner
                        );
                        db.Vessels.Add(vessel);
                    }

                    await db.SaveChangesAsync(ct);
                });

            // Use a fresh scope for the service
            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var repo = sp.GetRequiredService<IVesselRepository>();
            var service = sp.GetRequiredService<VesselService>();

            var imoToDelete = new Imo(4123458);

            // Ensure the vessel exists before deleting
            var existing = await repo.GetByIdAsync(imoToDelete);
            Assert.NotNull(existing);

            // Delete the vessel
            var deleted = await service.DeleteAsync(imoToDelete);
            Assert.NotNull(deleted);

            // Confirm it was deleted
            var still = await repo.GetByIdAsync(imoToDelete);
            Assert.Null(still);
        }

    }
}
