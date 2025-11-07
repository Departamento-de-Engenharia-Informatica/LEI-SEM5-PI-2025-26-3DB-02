using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.VesselType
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

        [Fact(DisplayName = "[VesselType/Aggregate] Create persists and trims description")]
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

        [Fact(DisplayName = "[VesselType/Aggregate] Update flows through Service → Repo → EF")]
        public async Task Update_VesselType_Through_Service()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Bulk", "Carrier"),
                        "Dry bulk carrier",
                        VesselDimension.Create(290, 45, 50),
                        TeuCapacity.Create(100)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselTypeService>();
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
            Assert.Equal(120, after.MaxCapacity.Capacity);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Delete removes from persistence")]
        public async Task Delete_Removes_From_Store()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, cancellationToken) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("To", "Remove"),
                        "Temp",
                        VesselDimension.Create(10, 5, 5),
                        TeuCapacity.Create(1)
                    ));
                    await db.SaveChangesAsync(cancellationToken);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();

            var deleted = await app.DeleteAsync(new Name("To", "Remove"));

            Assert.NotNull(deleted);
            var still = await repo.GetByIdAsync(new Name("To", "Remove"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Invalid input is rejected at domain boundary")]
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

        [Fact(DisplayName = "[VesselType/Aggregate] Create fails when Id already exists (duplicate Name)")]
        public async Task Create_DuplicateId_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Repeat", "Type"),
                        "seed",
                        VesselDimension.Create(100, 20, 30),
                        TeuCapacity.Create(10)
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselTypeService>();

            var dup = new CreatingVesselTypeDto(
                new Name("Repeat", "Type"),
                "another",
                VesselDimension.Create(101, 21, 31),
                TeuCapacity.Create(11)
            );

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.AddAsync(dup));
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Update returns null when VesselType does not exist")]
        public async Task Update_Unknown_ReturnsNull()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselTypeService>();

            var dto = new VesselTypeDto(
                new Name("No", "Such"),
                "desc",
                VesselDimension.Create(10, 10, 10),
                TeuCapacity.Create(1)
            );

            var updated = await app.UpdateAsync(dto);
            Assert.Null(updated);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Delete returns null when VesselType does not exist")]
        public async Task Delete_Unknown_ReturnsNull()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);
            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselTypeService>();

            var deleted = await app.DeleteAsync(new Name("Ghost", "Type"));
            Assert.Null(deleted);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Update modifies dimensions and capacity and persists changes")]
        public async Task Update_Changes_Dimension_And_Capacity_Persist()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Update", "Me"),
                        "before",
                        VesselDimension.Create(200, 30, 40),
                        TeuCapacity.Create(500)
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();

            var dto = new VesselTypeDto(
                new Name("Update", "Me"),
                "after",
                VesselDimension.Create(210, 31, 41),
                TeuCapacity.Create(600)
            );

            var res = await app.UpdateAsync(dto);
            Assert.NotNull(res);

            var reloaded = await repo.GetByIdAsync(dto.Id);
            Assert.Equal("after", reloaded!.Description);
            Assert.Equal(210, reloaded.Dimension.Length);
            Assert.Equal(31, reloaded.Dimension.Width);
            Assert.Equal(41, reloaded.Dimension.Height);
            Assert.Equal(600, reloaded.MaxCapacity.Capacity);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] Update trims leading and trailing spaces from description")]
        public async Task Update_Description_Trims()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Trim", "Type"),
                        "old",
                        VesselDimension.Create(50, 10, 15),
                        TeuCapacity.Create(5)
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<VesselTypeService>();
            var repo = sp.GetRequiredService<IVesselTypeRepository>();

            var dto = new VesselTypeDto(
                new Name("Trim", "Type"),
                "   new desc   ",
                VesselDimension.Create(50, 10, 15),
                TeuCapacity.Create(5)
            );

            await app.UpdateAsync(dto);

            var after = await repo.GetByIdAsync(new Name("Trim", "Type"));
            Assert.Equal("new desc", after!.Description);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] GetById returns entity when it exists, null otherwise")]
        public async Task GetById_Returns_Entity_Or_Null()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("Exists", "Here"),
                        "seed",
                        VesselDimension.Create(60, 12, 18),
                        TeuCapacity.Create(6)
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var repo = sp.GetRequiredService<IVesselTypeRepository>();

            var ok = await repo.GetByIdAsync(new Name("Exists", "Here"));
            var miss = await repo.GetByIdAsync(new Name("Nope", "Missing"));

            Assert.NotNull(ok);
            Assert.Null(miss);
        }

        [Fact(DisplayName = "[VesselType/Aggregate] GetAll returns all persisted VesselTypes")]
        public async Task GetAll_Returns_Seeded()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("A", "Type"),
                        "a",
                        VesselDimension.Create(10, 10, 10),
                        TeuCapacity.Create(1)
                    ));
                    db.VesselTypes.Add(new Backend.Domain.VesselTypes.VesselType(
                        new Name("B", "Type"),
                        "b",
                        VesselDimension.Create(20, 20, 20),
                        TeuCapacity.Create(2)
                    ));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<VesselTypeService>();

            var list = await app.GetAllAsync();
            Assert.True(list.Count >= 2);
            Assert.Contains(list, vt => vt.Id.Equals(new Name("A", "Type")));
            Assert.Contains(list, vt => vt.Id.Equals(new Name("B", "Type")));
        }
    }
}