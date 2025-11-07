using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.Resource
{
    /// <summary>
    /// Lean integration tests for the <see cref="Resource"/> aggregate (no HTTP layer).
    /// <para>
    /// <b>SUT</b>: Application + Infrastructure + EF Core + Domain.
    /// </para>
    /// <para>
    /// Call chain per test:
    /// ResourceService (Application)
    ///   → IResourceRepository / IUnitOfWork (Infrastructure abstractions)
    ///     → APBA_PortManagementDbContext (EF Core, SQLite in-memory)
    ///       → Domain Aggregate (<see cref="Resource"/>)
    /// </para>
    /// <para>
    /// <b>Data setup</b>: <see cref="Utilities.ReinitializeDbForTestsAsync"/> resets the in-memory DB,
    /// runs bootstrappers for the selected profile (use "dev" to preload Qualifications),
    /// and allows inline seeding within the same context.
    /// </para>
    /// </summary>
    public class ResourceAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public ResourceAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        /// <summary>
        /// Builds a <see cref="JsonElement"/> in the exact shape expected by the service:
        /// { "id": "...", "description": "..." }. The returned element is cloned to remain valid.
        /// </summary>
        private static JsonElement Qual(string id, string description)
        {
            using var doc = JsonDocument.Parse($$"""
            { "id": "{{id}}", "description": "{{description}}" }
            """);
            return doc.RootElement.Clone();
        }

        [Fact(DisplayName = "[Resource/Aggregate] Create Active with no Unavailability")]
        public async Task Create_Active_No_Unavailability()
        {
            // Use "dev" so bootstrap adds baseline qualifications (Q-STS-OP, etc.)
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev");

            using var scope = _factory.Services.CreateScope();
            var svc  = scope.ServiceProvider.GetRequiredService<ResourceService>();
            var repo = scope.ServiceProvider.GetRequiredService<IResourceRepository>();

            var dto = new CreatingResourceDto
            {
                Id           = "RES-ACT-01",
                Name         = "STS Crane01",
                ResourceType = ResourceType.STS_Crane.ToString(),
                Availability = AvailabilityType.Active.ToString(),
                Active       = true,
                SetupMinutes = 10,
                // IMPORTANT: policy requires at least one qualification
                Qualifications = new List<JsonElement>
                {
                    Qual("Q-STS-OP", "STS Crane Operator")
                }
            };

            var created  = await svc.AddAsync(dto);
            var reloaded = await repo.GetByIdAsync(new StringId<Backend.Domain.Resources.Resource>(created.Id));

            Assert.NotNull(reloaded);
            Assert.Equal(AvailabilityType.Active, reloaded!.AvailabilityType);
            Assert.True(reloaded.Active);
            Assert.Null(reloaded.Unavailability);
            Assert.Equal("STS Crane01", reloaded.Name.AsString());
        }

        [Fact(DisplayName = "[Resource/Aggregate] Create Unavailable with Unavailability window")]
        public async Task Create_Unavailable_With_Window()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev");

            using var scope = _factory.Services.CreateScope();
            var svc  = scope.ServiceProvider.GetRequiredService<ResourceService>();
            var repo = scope.ServiceProvider.GetRequiredService<IResourceRepository>();

            var start = DateTime.UtcNow.AddHours(1);
            var end   = start.AddHours(2);

            var dto = new CreatingResourceDto
            {
                Id                = "RES-UNV-01",
                Name              = "Terminal Tractor12",
                ResourceType      = ResourceType.Terminal_Tractor.ToString(),
                Availability      = AvailabilityType.Unavailable.ToString(),
                Active            = true,
                ContainersPerTrip = 1,
                AvgSpeedKmPerHour = 25,
                UnavailStartUtc   = start,
                UnavailEndUtc     = end,
                UnavailReason     = "Maintenance",
                // IMPORTANT: include at least one qualification
                Qualifications    = new List<JsonElement>
                {
                    Qual("Q-TRK-DRV", "Truck Driver")
                }
            };

            await svc.AddAsync(dto);
            var r = await repo.GetByIdAsync(new StringId<Backend.Domain.Resources.Resource>("RES-UNV-01"));

            Assert.NotNull(r);
            Assert.Equal(AvailabilityType.Unavailable, r!.AvailabilityType);
            Assert.NotNull(r.Unavailability);
            Assert.Equal(start, r.Unavailability!.Start);
            Assert.Equal(end,   r.Unavailability!.End);
            Assert.Equal("Maintenance", r.Unavailability!.Reason);
        }

        [Fact(DisplayName = "[Resource/Aggregate] Update to Active clears Unavailability")]
        public async Task Update_ToActive_Clears_Window()
        {
            // Seed one aggregate directly for the update scenario.
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var agg = new Backend.Domain.Resources.Resource(
                        id: "RES-UP-CLR",
                        name: new Name("Yard", "Crane10"),
                        resourceType: ResourceType.Yard_Crane,
                        setup: new SetupTime(5, "Warmup"),
                        capacity: new OperationalCapacity(20, 1, null),
                        availabilityType: AvailabilityType.Unavailable,
                        active: true);
                    agg.PutUnavailability(new UnavailabilityWindow(
                        DateTime.UtcNow.AddHours(1),
                        DateTime.UtcNow.AddHours(3),
                        "Inspection"));
                    db.Resources.Add(agg);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var svc  = scope.ServiceProvider.GetRequiredService<ResourceService>();
            var repo = scope.ServiceProvider.GetRequiredService<IResourceRepository>();

            var dto = new ResourceDto
            {
                Id           = "RES-UP-CLR",
                Name         = "Yard Crane10",
                ResourceType = ResourceType.Yard_Crane.ToString(),
                Availability = AvailabilityType.Active.ToString(),
                Active       = true
            };

            await svc.UpdateAsync(new StringId<Backend.Domain.Resources.Resource>(dto.Id), dto);
            var r = await repo.GetByIdAsync(new StringId<Backend.Domain.Resources.Resource>(dto.Id));

            Assert.NotNull(r);
            Assert.Equal(AvailabilityType.Active, r!.AvailabilityType);
            Assert.Null(r.Unavailability);
        }

        [Fact(DisplayName = "[Resource/Aggregate] Update core fields and set Unavailable with window")]
        public async Task Update_Core_And_Window()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var agg = new Backend.Domain.Resources.Resource(
                        id: "RES-UP-SET",
                        name: new Name("Truck", "Internal12"),
                        resourceType: ResourceType.Truck,
                        setup: null,
                        capacity: new OperationalCapacity(null, 1, 30),
                        availabilityType: AvailabilityType.Active,
                        active: true);
                    db.Resources.Add(agg);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var svc  = scope.ServiceProvider.GetRequiredService<ResourceService>();
            var repo = scope.ServiceProvider.GetRequiredService<IResourceRepository>();

            var start = DateTime.UtcNow.AddHours(2);
            var end   = start.AddHours(1);

            var dto = new ResourceDto
            {
                Id                = "RES-UP-SET",
                Name              = "Terminal Tractor99",
                ResourceType      = ResourceType.Terminal_Tractor.ToString(),
                Availability      = AvailabilityType.Unavailable.ToString(),
                Active            = true,
                SetupMinutes      = 6,
                SetupDescription  = "Safety",
                ContainersPerTrip = 1,
                AvgSpeedKmPerHour = 26,
                UnavailStartUtc   = start,
                UnavailEndUtc     = end,
                UnavailReason     = "Downtime"
            };

            await svc.UpdateAsync(new StringId<Backend.Domain.Resources.Resource>(dto.Id), dto);
            var r = await repo.GetByIdAsync(new StringId<Backend.Domain.Resources.Resource>(dto.Id));

            Assert.NotNull(r);
            Assert.Equal(new Name("Terminal", "Tractor99").AsString(), r!.Name.AsString());
            Assert.Equal(ResourceType.Terminal_Tractor, r.ResourceType);
            Assert.Equal(AvailabilityType.Unavailable, r.AvailabilityType);
            Assert.NotNull(r.Unavailability);
            Assert.Equal(start, r.Unavailability!.Start);
            Assert.Equal(end,   r.Unavailability!.End);
            Assert.Equal("Downtime", r.Unavailability!.Reason);
            Assert.NotNull(r.Setup);
            Assert.Equal(6, r.Setup!.Minutes);
        }

        [Fact(DisplayName = "[Resource/Aggregate] Delete removes from store")]
        public async Task Delete_Removes()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Resources.Add(new Backend.Domain.Resources.Resource(
                        id: "RES-DEL-01",
                        name: new Name("Aux", "Truck01"),
                        resourceType: ResourceType.Truck,
                        setup: null,
                        capacity: new OperationalCapacity(null, 1, 28),
                        availabilityType: AvailabilityType.Active,
                        active: true));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var svc  = scope.ServiceProvider.GetRequiredService<ResourceService>();
            var repo = scope.ServiceProvider.GetRequiredService<IResourceRepository>();

            var deleted = await svc.DeleteAsync(new StringId<Backend.Domain.Resources.Resource>("RES-DEL-01"));
            Assert.NotNull(deleted);

            var still = await repo.GetByIdAsync(new StringId<Backend.Domain.Resources.Resource>("RES-DEL-01"));
            Assert.Null(still);
        }

        [Fact(DisplayName = "[Resource/Aggregate] GetAll returns items after seed")]
        public async Task GetAll_Returns_Items()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, profile: "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.Resources.Add(new Backend.Domain.Resources.Resource(
                        id: "RES-LST-01",
                        name: new Name("Yard", "Crane10"),
                        resourceType: ResourceType.Yard_Crane,
                        setup: null,
                        capacity: new OperationalCapacity(20, 1, null),
                        availabilityType: AvailabilityType.Active,
                        active: true));
                    db.Resources.Add(new Backend.Domain.Resources.Resource(
                        id: "RES-LST-02",
                        name: new Name("Terminal", "Tractor10"),
                        resourceType: ResourceType.Terminal_Tractor,
                        setup: null,
                        capacity: new OperationalCapacity(null, 1, 25),
                        availabilityType: AvailabilityType.Active,
                        active: true));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var svc = scope.ServiceProvider.GetRequiredService<ResourceService>();

            var list = await svc.GetAllAsync();
            Assert.True(list.Count >= 2);
            Assert.Contains(list, x => x.Id == "RES-LST-01");
            Assert.Contains(list, x => x.Id == "RES-LST-02");
        }
    }
}
