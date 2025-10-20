using System;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.Extensions.DependencyInjection;
using WebApi.IntegrationTests.Helpers;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Qualifications
{


    /// <summary>
    /// Integration tests for the Qualification API at the **Aggregate level**.
    /// SUT = Aggregate (black-box) through the Application Service.
    ///
    /// Layers per test:
    /// QualificationService (Application)
    ///   → IQualificationRepository / IOperationalStaffRepository / IUnitOfWork (Infra abstractions)
    ///     → APBA_PortManagementDbContext (EF Core)
    ///       → Domain Aggregate (Qualification) and relations (OperationalStaff)
    ///         → SQLite in-memory DB (configured by IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup uses Utilities.ReinitializeDbForTestsAsync:
    ///   - Runs BootstrapOrchestrator for the selected profile ("dev" recommended here)
    ///   - Allows additional manual seed within the same in-memory context
    /// </summary>
    public class QualificationAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public QualificationAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        // Known bootstrap (dev) data used across tests:
        // Ids: Q-STS-OP, Q-RTG-OP, Q-TRK-DRV, Q-TUG-MST, Q-SLG-RIG, Q-FST-AID1, Q-IMDG, Q-REACH-OP
        // Descriptions: "STS Crane Operator", "RTG Crane Operator", "Truck Driver",
        //               "Tug Master", "Sling Rigger", "First Aid Level 1",
        //               "IMDG", "Reach Stacker Operator"
        [Fact(DisplayName = "[Qualification/Aggregate] AddAsync persists and trims a NEW (non-bootstrap) description")]
        public async Task AddAsync_Persists_And_Trims()
        {
            // Only bootstrap dev (no extra seeds)
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var app  = sp.GetRequiredService<QualificationService>();
            var repo = sp.GetRequiredService<IQualificationRepository>();

            // Use a description that doesn't exist in bootstrap
            var created = await app.AddAsync(new CreatingQualificationDto("   Reefer Electrical Specialist   "));

            Assert.NotNull(created);
            Assert.False(string.IsNullOrWhiteSpace(created.Id));
            Assert.Equal("Reefer Electrical Specialist", created.Description);

            var reloaded = await repo.GetByIdAsync(new StringId<Qualification>(created.Id));
            Assert.NotNull(reloaded);
            Assert.Equal("Reefer Electrical Specialist", reloaded!.Description);
        }

        [Fact(DisplayName = "[Qualification/Aggregate] AddAsync fails when description already exists (uses bootstrap data)")]
        public async Task AddAsync_Duplicate_Description_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<QualificationService>();

            // "STS Crane Operator" already exists in dev bootstrap
            await Assert.ThrowsAsync<InvalidOperationException>(
                () => app.AddAsync(new CreatingQualificationDto("STS Crane Operator")));
        }

        [Fact(DisplayName = "[Qualification/Aggregate] GetById and GetByDescription return the same bootstrap entity")]
        public async Task GetById_And_GetByDescription_Work()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<QualificationService>();

            var byId  = await app.GetByIdAsync(new StringId<Qualification>("Q-RTG-OP"));
            var byDes = await app.GetByDescriptionAsync("RTG Crane Operator");
            var miss  = await app.GetByIdAsync(new StringId<Qualification>("Q-404-NOT-EXIST"));

            Assert.NotNull(byId);
            Assert.NotNull(byDes);
            Assert.Equal(byId!.Id, byDes!.Id);
            Assert.Null(miss);
        }

        
        [Fact(DisplayName = "[Qualification/Aggregate] GetAllAsync returns at least the bootstrap qualifications")]
        public async Task GetAllAsync_Returns_Bootstrap()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<QualificationService>();

            var list = await app.GetAllAsync();

            Assert.NotNull(list);
            // Check a couple of known ones to be safe
            Assert.Contains(list, q => q.Id == "Q-STS-OP");
            Assert.Contains(list, q => q.Id == "Q-RTG-OP");
        }

        [Fact(DisplayName = "[Qualification/Aggregate] UpdateAsync changes description of a bootstrap entity and persists")]
        public async Task UpdateAsync_Persists_Description()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app = sp.GetRequiredService<QualificationService>();
            var repo = sp.GetRequiredService<IQualificationRepository>();

            // Update existing "Q-IMDG" to a unique, non-conflicting description
            var dto = new QualificationDto(id: "Q-IMDG", description: "IMDG Dangerous Goods Handling (TEST)");
            var updated = await app.UpdateAsync(dto);

            Assert.NotNull(updated);
            Assert.Equal("IMDG Dangerous Goods Handling (TEST)", updated!.Description);

            var reloaded = await repo.GetByIdAsync(new StringId<Qualification>("Q-IMDG"));
            Assert.NotNull(reloaded);
            Assert.Equal("IMDG Dangerous Goods Handling (TEST)", reloaded!.Description);
        }
        

        [Fact(DisplayName = "[Qualification/Aggregate] UpdateAsync rejects duplicate target description (bootstrap -> bootstrap)")]
        public async Task UpdateAsync_Duplicate_Target_Description_Throws()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<QualificationService>();

            // Try to set Q-REACH-OP's description to an existing one (e.g., "STS Crane Operator")
            var dto = new QualificationDto(id: "Q-REACH-OP", description: "STS Crane Operator");

            await Assert.ThrowsAsync<InvalidOperationException>(() => app.UpdateAsync(dto));
        }
        

        [Fact(DisplayName = "[Qualification/Aggregate] DeleteIfUnused removes a NEW qualification not referenced by staff")]
        public async Task DeleteIfUnused_Removes_When_Not_In_Use()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<QualificationService>();
            var repo = sp.GetRequiredService<IQualificationRepository>();

            // Create a fresh qualification (not assigned to any staff)
            var created = await app.AddAsync(new CreatingQualificationDto("Temp Qual For Delete (TEST)"));

            var deleted = await app.DeleteIfUnusedAsync(new StringId<Qualification>(created.Id));
            Assert.NotNull(deleted);

            var after = await repo.GetByIdAsync(new StringId<Qualification>(created.Id));
            Assert.Null(after);
        }

        [Fact(DisplayName = "[Qualification/Aggregate] DeleteIfUnused throws when qualification is in use (bootstrap)")]
        public async Task DeleteIfUnused_Throws_When_In_Use()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev");

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<QualificationService>();

            // "Q-STS-OP" is assigned to staff in OperationalStaff bootstrap (dev)
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                app.DeleteIfUnusedAsync(new StringId<Qualification>("Q-STS-OP")));
        }
    }

}