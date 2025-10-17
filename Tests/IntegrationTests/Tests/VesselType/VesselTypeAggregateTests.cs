using System.Threading.Tasks;
using APBA_PortManagementAPI;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace WebApi.IntegrationTests
{
    /// <summary>
    /// Integration tests for the VesselType API endpoints at the **Aggregate level**.
    /// SUT = Aggregate (black-box).
    /// 
    /// Layers involved per test:
    /// VesselTypeService (Application Layer)
    ///   → IVesselTypeRepository / IUnitOfWork (Infrastructure Abstraction)
    ///     → APBA_PortManagementDbContext (EF Core)
    ///       → Domain Aggregate (VesselType and Value Objects)
    ///         → SQLite in-memory database (configured via IntegrationTestsWebApplicationFactory)
    /// 
    /// Data setup:
    /// Utilities.Initialize/ReinitializeDbForTestsAsync
    ///   → BootstrapOrchestrator
    ///     → Registered IDataBootstrappers for the selected profile (e.g., "dev" or "test")
    ///     → Optional manual seeders executed within the same in-memory context
    /// </summary>
    public class VesselTypeAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public VesselTypeAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        [Fact(DisplayName = "[Aggregate] Create persists and trims description")]
        public async Task Create_VesselType_Persists_And_Trims()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var app = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();

            var dto = new CreatingVesselTypeDto(
                new Name("Harbor", "Tug"),
                "   Powerful tug for harbor ops   ",
                VesselDimension.Create(25, 10, 12),
                TeuCapacity.Create(1)
            );

            var created = await app.AddAsync(dto);

            var reloaded = await repo.GetByIdAsync(created.Id);
            Assert.NotNull(reloaded);
            Assert.Equal("Powerful tug for harbor ops", reloaded.Description);
            Assert.Equal(1, reloaded.MaxCapacity.Capacity);
        }

        [Fact(DisplayName = "[Aggregate] Update flows through Service → Repo → EF")]
        public async Task Update_VesselType_Through_Service()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new VesselType(
                        new Name("Bulk", "Carrier"),
                        "Dry bulk carrier",
                        VesselDimension.Create(290, 45, 50),
                        TeuCapacity.Create(100)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();
            
            var updateDto = new VesselTypeDto(
                new Name("Bulk", "Carrier"),
                "Updated bulk description",
                VesselDimension.Create(295, 46, 51),
                TeuCapacity.Create(120)
            );
            
            var updated = await app.UpdateAsync(updateDto);
            
            Assert.NotNull(updated);
            var after = await repo.GetByIdAsync(updateDto.Id);
            Assert.Equal("Updated bulk description", after!.Description);
            Assert.Equal(295, after.Dimension.Length);
            Assert.Equal(120,  after.MaxCapacity.Capacity);
        }

        [Fact(DisplayName = "[Aggregate] Delete removes from persistence")]
        public async Task Delete_Removes_From_Store()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new VesselType(
                        new Name("To", "Remove"),
                        "Temp",
                        VesselDimension.Create(10, 5, 5),
                        TeuCapacity.Create(1)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });

            using var scope = _factory.Services.CreateScope();
            var sp   = scope.ServiceProvider;
            var app  = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();
            
            var deleted = await app.DeleteAsync(new Name("To", "Remove"));

            Assert.NotNull(deleted);
            var still = await repo.GetByIdAsync(new Name("To", "Remove"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[Aggregate] Invalid input is rejected at domain boundary")]
        public async Task Create_Invalid_Is_Rejected()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselTypeService>();

            var bad = new CreatingVesselTypeDto(
                new Name("Bad", "Type"),
                "   ",
                VesselDimension.Create(10, 2, 3),
                TeuCapacity.Create(1)
            );

            await Assert.ThrowsAsync<ArgumentException>(() => app.AddAsync(bad));
        }
    }
}