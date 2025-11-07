using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Vessel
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

            var vesselType = await vesselTypeRepo.GetByIdAsync(new Name("Panamax", "Canal")) 
                             ?? await vesselTypeRepo.AddAsync(new Backend.Domain.VesselTypes.VesselType(
                                 new Name("Panamax", "Canal"),
                                 "Panamax vessel (fits original Panama locks).",
                                 VesselDimension.Create(294, 32, 50),
                                 TeuCapacity.Create(5000)
                             ));

            var owner = await shippingAgentRepo.GetByIdAsync(new TaxNumber("123456789")) 
                        ?? await shippingAgentRepo.AddAsync(new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                            new TaxNumber("123456789"),
                            new Name("OwnerCorp", "LLC"),
                            new Address("Av. da Liberdade", "Lisbon", "1250-140", "Portugal")
                        ));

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

        // ------------------ Update Owner ------------------
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel owner")]
        public async Task Update_Vessel_Owner()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Container", "Ship"), "Container Ship",
                        VesselDimension.Create(300, 40, 50), TeuCapacity.Create(2000));
                    db.VesselTypes.Add(vesselType);

                    var oldOwner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal"));
                    var newOwner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("422222222"), new Name("OwnerNew", "Corp"),
                        new Address("Av. da Liberdade", "Lisbon", "1250-140", "Portugal"));

                    db.ShippingAgentOrgs.Add(oldOwner);
                    db.ShippingAgentOrgs.Add(newOwner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(2345674), new Name("Original", "Vessel"), "Original description",
                        vesselType, VesselPriority.High, new Name("Op", "A"), oldOwner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();
            var shippingAgentRepo = sp.GetRequiredService<IShippingAgentOrgRepository>();

            var imo = new Imo(2345674);
            var newOwnerEntity = await shippingAgentRepo.GetByIdAsync(new TaxNumber("422222222"));

            var updated = await service.UpdateOwnerAsync(imo, newOwnerEntity.Id.EntityID);
            var after = await repo.GetByIdAsync(imo);

            Assert.NotNull(updated);
            Assert.Equal("OwnerNew", after!.Owner.Name.FirstName);
        }

        // ------------------ Update Operator ------------------
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel operator")]
        public async Task Update_Vessel_Operator()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Container", "Ship"), "Container Ship",
                        VesselDimension.Create(300, 40, 50), TeuCapacity.Create(2000));

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal"));

                    db.VesselTypes.Add(vesselType);
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("OriginalOp", "Vessel"), "Original description",
                        vesselType, VesselPriority.High, new Name("Op", "A"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();

            var imo = new Imo(4123458);
            var newOperator = new Name("OpUpdated", "B");

            var updated = await service.UpdateOperatorAsync(imo, newOperator);
            var after = await repo.GetByIdAsync(imo);

            Assert.NotNull(updated);
            Assert.Equal("OpUpdated", after!.Operator.FirstName);
            Assert.Equal("B", after.Operator.LastName);
        }

        // ------------------ Update Name ------------------
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel name")]
        public async Task Update_Vessel_Name()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Container", "Ship"), "Container Ship",
                        VesselDimension.Create(300, 40, 50), TeuCapacity.Create(2000));

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal"));

                    db.VesselTypes.Add(vesselType);
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("OriginalName", "Vessel"),
                        "Original description", vesselType, VesselPriority.High, new Name("Op", "A"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();

            var imo = new Imo(4123458);
            var newName = new Name("Updated", "Vessel");

            var updated = await service.UpdateNameAsync(imo, newName);
            var after = await repo.GetByIdAsync(imo);

            Assert.NotNull(updated);
            Assert.Equal("Updated", after!.Name.FirstName);
            Assert.Equal("Vessel", after.Name.LastName);
        }

        // ------------------ Update Priority ------------------
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel priority")]
        public async Task Update_Vessel_Priority()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Container", "Ship"), "Container Ship",
                        VesselDimension.Create(300, 40, 50), TeuCapacity.Create(2000));

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal"));

                    db.VesselTypes.Add(vesselType);
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("Priority", "Vessel"),
                        "Original description", vesselType, VesselPriority.Normal, new Name("Op", "A"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();

            var imo = new Imo(4123458);
            var updated = await service.UpdatePriorityAsync(imo, VesselPriority.High);
            var after = await repo.GetByIdAsync(imo);

            Assert.NotNull(updated);
            Assert.Equal(VesselPriority.High, after!.Priority);
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel type")]
        public async Task Update_Vessel_VesselType()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var oldType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("OldType", "Test"), 
                        "Old type description",
                        VesselDimension.Create(150, 25, 30), 
                        TeuCapacity.Create(100)
                    );

                    db.VesselTypes.Add(oldType);

                    var newType = new Backend.Domain.VesselTypes.VesselType(
                        new Name("UltraPanamax", "Narrow"),
                        "Ultra-Panamax vessel (larger than Post-Panamax but narrow beam).",
                        VesselDimension.Create(320, 38, 55),
                        TeuCapacity.Create(7000)
                    );

                    db.VesselTypes.Add(newType); // Add once here

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(
                        new TaxNumber("111111111"), 
                        new Name("OwnerOld", "Ltd"),
                        new Address("Rua Augusta", "Lisbon", "1100-042", "Portugal")
                    );

                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(
                        new Imo(4123458), 
                        new Name("VesselType", "Vessel"),
                        "Original description", 
                        oldType, 
                        VesselPriority.High, 
                        new Name("Op", "A"), 
                        owner
                    ));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();
            var vesselTypeRepo = sp.GetRequiredService<IVesselTypeRepository>();

            var imo = new Imo(4123458);

            // Fetch the existing type from the DB
            var newTypeEntity = await vesselTypeRepo.GetByIdAsync(new Name("UltraPanamax", "Narrow"));

            var updated = await service.UpdateVesselTypeAsync(imo, newTypeEntity);
            var after = await repo.GetByIdAsync(imo);

            Assert.NotNull(updated);
            Assert.Equal("UltraPanamax", after!.VesselType.Id.FirstName);
            Assert.Equal("Narrow", after.VesselType.Id.LastName);
            Assert.Equal(320, after.VesselType.Dimension.Length);
            Assert.Equal(38, after.VesselType.Dimension.Width);
            Assert.Equal(55, after.VesselType.Dimension.Height);
        }


        // ------------------ Delete Vessel ------------------
        [Fact(DisplayName = "[Vessel/Aggregate] Delete vessel removes it from repository")]
        public async Task Delete_Vessel_Removes_From_Repo()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Temp", "Type"), "Temporary",
                        VesselDimension.Create(50, 10, 15), TeuCapacity.Create(5));

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("333333333"), new Name("OwnerDel", "Ltd"),
                        new Address("Rua do Comércio", "Porto", "4000-123", "Portugal"));

                    db.VesselTypes.Add(vesselType);
                    db.ShippingAgentOrgs.Add(owner);

                    var imo = new Imo(4123458);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(imo, new Name("Delete", "Me"), "Temp", vesselType,
                        VesselPriority.Normal, new Name("Op", "Del"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var service = sp.GetRequiredService<VesselService>();
            var repo = sp.GetRequiredService<IVesselRepository>();

            var imoToDelete = new Imo(4123458);

            var existing = await repo.GetByIdAsync(imoToDelete);
            Assert.NotNull(existing);

            var deleted = await service.DeleteAsync(imoToDelete);
            Assert.NotNull(deleted);

            var still = await repo.GetByIdAsync(imoToDelete);
            Assert.Null(still);
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Update operator null throws exception")]
        public async Task Update_Operator_Null_Throws()
        {
            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();

            await Assert.ThrowsAsync<ArgumentNullException>(() => service.UpdateOperatorAsync(new Imo(1234567), null!));
        }

        [Fact(DisplayName = "[Vessel/Aggregate] Get vessel by name")]
        public async Task Get_Vessel_By_Name()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Bulk", "Carrier"), "Bulk carrier",
                        VesselDimension.Create(200, 30, 40), TeuCapacity.Create(1500));
                    db.VesselTypes.Add(vesselType);

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("555555555"), new Name("OwnerGet", "Ltd"),
                        new Address("Rua Teste", "Lisbon", "1000-100", "Portugal"));
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("Search", "Vessel"),
                        "Test vessel", vesselType, VesselPriority.Normal, new Name("Op", "Z"), owner));
                    
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();

            var result = await service.GetByNameAsync(new Name("Search", "Vessel"));

            Assert.NotNull(result);
            Assert.Equal("Search", result!.Name.FirstName);
            Assert.Equal("Vessel", result.Name.LastName);
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Update owner null throws exception")]
        public async Task Update_Owner_Null_Throws()
        {
            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();
    
            await Assert.ThrowsAsync<ArgumentNullException>(
                () => service.UpdateOwnerAsync(new Imo(1234567), null!));
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Update name null throws exception")]
        public async Task Update_Name_Null_Throws()
        {
            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();
    
            await Assert.ThrowsAsync<ArgumentNullException>(
                () => service.UpdateNameAsync(new Imo(1234567), null!));
        }
        
        
        [Fact(DisplayName = "[Vessel/Aggregate] Get all vessels returns list")]
        public async Task Get_All_Vessels_Returns_List()
        {   
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var vesselRepo = sp.GetRequiredService<IVesselRepository>();
            
            // Count vessels already in DB
            var initialCount = (await vesselRepo.GetAllAsync()).Count;
            
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Test", "Type"), "Test",
                        VesselDimension.Create(100, 20, 30), TeuCapacity.Create(100));
                    db.VesselTypes.Add(vesselType);

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("Owner", "Ltd"),
                        new Address("Rua Test", "Lisbon", "1000-100", "Portugal"));
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("Vessel1", "A"), "Desc1", vesselType,
                        VesselPriority.Normal, new Name("Op1", "X"), owner));
                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123563), new Name("Vessel2", "B"), "Desc2", vesselType,
                        VesselPriority.Normal, new Name("Op2", "Y"), owner));

                    await db.SaveChangesAsync(ct);
                });

            var service = scope.ServiceProvider.GetRequiredService<VesselService>();

            var vessels = await service.GetAllAsync();
    
            Assert.Equal(initialCount+2, vessels.Count);
            Assert.Contains(vessels, v => v.Name.FirstName == "Vessel1");
            Assert.Contains(vessels, v => v.Name.FirstName == "Vessel2");
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Get vessel by operator")]
        public async Task Get_Vessel_By_Operator()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Test", "Type"), "Test",
                        VesselDimension.Create(100, 20, 30), TeuCapacity.Create(100));
                    db.VesselTypes.Add(vesselType);

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("Owner", "Ltd"),
                        new Address("Rua Test", "Lisbon", "1000-100", "Portugal"));
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123458), new Name("OpVessel1", "A"), "Desc1", vesselType,
                        VesselPriority.Normal, new Name("OpX", "A"), owner));
                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123563), new Name("OtherVessel", "B"), "Desc2", vesselType,
                        VesselPriority.Normal, new Name("OpY", "B"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();

            var vessel = await service.GetByOperatorAsync(new Name("OpX", "A"));

            Assert.NotNull(vessel);
            Assert.Equal("OpVessel1", vessel.Name.FirstName);
            Assert.Equal("A", vessel.Name.LastName);
        }
        
        [Fact(DisplayName = "[Vessel/Aggregate] Update vessel type non-existing type throws")]
        public async Task Update_VesselType_NonExistingType_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var vesselType = new Backend.Domain.VesselTypes.VesselType(new Name("Old", "Type"), "Old Type",
                        VesselDimension.Create(100, 20, 30), TeuCapacity.Create(100));
                    db.VesselTypes.Add(vesselType);

                    var owner = new Backend.Domain.ShippingAgent.AggRoot.ShippingAgentOrg(new TaxNumber("111111111"), new Name("Owner", "Ltd"),
                        new Address("Rua Test", "Lisbon", "1000-100", "Portugal"));
                    db.ShippingAgentOrgs.Add(owner);

                    db.Vessels.Add(new Backend.Domain.Vessels.Vessel(new Imo(4123563), new Name("VesselX", "X"), "Desc", vesselType,
                        VesselPriority.Normal, new Name("Op", "X"), owner));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var service = scope.ServiceProvider.GetRequiredService<VesselService>();

            var nonExistingType = new Backend.Domain.VesselTypes.VesselType(new Name("NonExist", "Type"), "Dummy",
                VesselDimension.Create(100, 20, 30), TeuCapacity.Create(50));

            await Assert.ThrowsAsync<InvalidOperationException>(
                () => service.UpdateVesselTypeAsync(new Imo(4123563), nonExistingType));
        }

    }
}
