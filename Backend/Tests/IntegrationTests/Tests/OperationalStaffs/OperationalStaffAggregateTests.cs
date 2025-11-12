using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Tests.IntegrationTests;
using APBA_PortManagementAPI.Tests.IntegrationTests.Helpers;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Tests.OperationalStaffs
{

    /// <summary>
    /// Integration tests for the OperationalStaff API at the **Aggregate level**.
    /// SUT = Aggregate (black-box) through the Application Service.
    ///
    /// Layers per test:
    /// OperationalStaffService (Application)
    ///   → IOperationalStaffRepository / IQualificationRepository / IUnitOfWork (Infra abstractions)
    ///     → APBA_PortManagementDbContext (EF Core)
    ///       → Domain Aggregate (OperationalStaff, Shifts, Unavailability, Qualifications)
    ///         → SQLite in-memory DB (configured by IntegrationTestsWebApplicationFactory)
    ///
    /// Data setup uses Utilities.ReinitializeDbForTestsAsync:
    ///   - Runs BootstrapOrchestrator for the selected profile ("dev" recommended here)
    ///   - Allows additional manual seed within the same in-memory context
    /// </summary>
    public class OperationalStaffAggregateTests
        : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public OperationalStaffAggregateTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
        }

        // ---------- Create / Get ----------

        [Fact(DisplayName = "[OperationalStaff/Aggregate] AddAsync creates and persists a staff member")]
        public async Task AddAsync_Creates_And_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services);

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;

            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var dto = new CreatingOperationalStaffDto(
                id: new MecanographicNumber("0000000099"),
                name: new Name("Alice", "Ops"),
                email: Email.Create("alice.ops@example.com"),
                phoneNumber: PhoneNumber.Create("+351910000999"),
                availability: AvailabilityType.Active
            );

            var created = await app.AddAsync(dto);

            Assert.NotNull(created);
            Assert.Equal("0000000099", created.Id.EntityID);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000099"));
            Assert.NotNull(reloaded);
            Assert.Equal("Alice", reloaded!.Name.FirstName);
        }

        [Fact(DisplayName = "[OperationalStaff/Aggregate] GetByIdAsync returns entity or null")]
        public async Task GetByIdAsync_Returns_Entity_Or_Null()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        id: new MecanographicNumber("0000000098"),
                        name: new Name("Bob", "Ops"),
                        phone: PhoneNumber.Create("+351910000998"),
                        email: Email.Create("bob.ops@example.com"),
                        active: true,
                        availability: AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<OperationalStaffService>();

            var ok   = await app.GetByIdAsync(new MecanographicNumber("0000000098"));
            var miss = await app.GetByIdAsync(new MecanographicNumber("0000000999"));

            Assert.NotNull(ok);
            Assert.Null(miss);
        }

        [Fact(DisplayName = "[OperationalStaff/Aggregate] GetAllAsync returns persisted staff")]
        public async Task GetAllAsync_Returns_Persisted()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000091"),
                        new Name("A","One"),
                        PhoneNumber.Create("+351910000091"),
                        Email.Create("a.one@example.com"),
                        true, AvailabilityType.Active));

                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000092"),
                        new Name("B","Two"),
                        PhoneNumber.Create("+351910000092"),
                        Email.Create("b.two@example.com"),
                        true, AvailabilityType.Active));

                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var app = scope.ServiceProvider.GetRequiredService<OperationalStaffService>();

            var list = await app.GetAllAsync();
            Assert.True(list.Count >= 2);
            Assert.Contains(list, s => s.Id.Equals(new MecanographicNumber("0000000091")));
            Assert.Contains(list, s => s.Id.Equals(new MecanographicNumber("0000000092")));
        }

        // ---------- Contact Info ----------

        [Fact(DisplayName = "[OperationalStaff/Aggregate] UpdateContactInfo persists name/phone/email changes")]
        public async Task UpdateContactInfo_Persists()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000088"),
                        new Name("Old","Name"),
                        PhoneNumber.Create("+351910000888"),
                        Email.Create("old@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var updated = await app.UpdateContactInfoAsync(
                new MecanographicNumber("0000000088"),
                new Name("New","Name"),
                PhoneNumber.Create("+351919999888"),
                Email.Create("new@example.com"));

            Assert.NotNull(updated);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000088"));
            Assert.NotNull(reloaded);
            Assert.Equal("New", reloaded!.Name.FirstName);
            Assert.Equal("+351919999888", reloaded.PhoneNumber.Number);
            Assert.Equal("new@example.com", reloaded.Email.Address);
        }

        // ---------- Availability & Unavailability ----------

        [Fact(DisplayName = "[OperationalStaff/Aggregate] UpdateAvailability → Active clears windows; OutOfService requires window")]
        public async Task UpdateAvailability_Rules_Are_Enforced()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000077"),
                        new Name("Carol","Ops"),
                        PhoneNumber.Create("+351910000777"),
                        Email.Create("carol@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            // set Unavailable with a window
            var window = new UnavailabilityWindow(
                DateTime.UtcNow.Date.AddDays(1).AddHours(8),
                DateTime.UtcNow.Date.AddDays(1).AddHours(12),
                "Leave",
                UnavailabilityKind.Leave);
            var afterUnavail = await app.UpdateAvailabilityAsync(new MecanographicNumber("0000000077"), AvailabilityType.Unavailable, window);
            Assert.NotNull(afterUnavail);

            // set Active clears
            var afterActive = await app.UpdateAvailabilityAsync(new MecanographicNumber("0000000077"), AvailabilityType.Active, null);
            Assert.NotNull(afterActive);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000077"));
            Assert.NotNull(reloaded);
            Assert.Equal(AvailabilityType.Active, reloaded!.Availability);
            Assert.Empty(reloaded.UnavailabilityWindows);

            // OutOfService must require window
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                app.UpdateAvailabilityAsync(new MecanographicNumber("0000000077"), AvailabilityType.OutOfService, null));

            var maint = new UnavailabilityWindow(
                DateTime.UtcNow.Date.AddDays(2).AddHours(6),
                DateTime.UtcNow.Date.AddDays(2).AddHours(11),
                "Maintenance",
                UnavailabilityKind.Maintenance);

            var afterOos = await app.UpdateAvailabilityAsync(new MecanographicNumber("0000000077"), AvailabilityType.OutOfService, maint);
            Assert.NotNull(afterOos);
        }

        // ---------- Shifts ----------

        [Fact(DisplayName = "[OperationalStaff/Aggregate] AddShift persists; overlaps are rejected")]
        public async Task AddShift_Persists_And_Overlap_Rejected()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000066"),
                        new Name("Dave","Ops"),
                        PhoneNumber.Create("+351910000666"),
                        Email.Create("dave@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var start1 = DateTime.UtcNow.Date.AddDays(1).AddHours(6);
            var end1   = DateTime.UtcNow.Date.AddDays(1).AddHours(14);

            var added = await app.AddShiftAsync(new MecanographicNumber("0000000066"), new Shift(start1, end1));
            Assert.NotNull(added);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000066"));
            Assert.Single(reloaded!.Shifts);

            var start2 = DateTime.UtcNow.Date.AddDays(1).AddHours(13);
            var end2   = DateTime.UtcNow.Date.AddDays(1).AddHours(16);
            
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                app.AddShiftAsync(
                    new MecanographicNumber("0000000066"), 
                    new Shift(start2, end2)));
        }

        [Fact(DisplayName = "[OperationalStaff/Aggregate] RemoveShift removes by value equality")]
        public async Task RemoveShift_Removes_By_Value()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var st = new OperationalStaff(
                        new MecanographicNumber("0000000065"),
                        new Name("Eve","Ops"),
                        PhoneNumber.Create("+351910000665"),
                        Email.Create("eve@example.com"),
                        true, AvailabilityType.Active);

                    var sh = new Shift(
                        DateTime.UtcNow.Date.AddDays(1).AddHours(22),
                        DateTime.UtcNow.Date.AddDays(2).AddHours(6));

                    st.AddShift(sh);
                    db.OperationalStaffs.Add(st);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var removeStart = DateTime.UtcNow.Date.AddDays(1).AddHours(22);
            var removeEnd = DateTime.UtcNow.Date.AddDays(2).AddHours(6);

            var after = await app.RemoveShiftAsync(new MecanographicNumber("0000000065"), removeStart, removeEnd, null, Recurrence.None);
            Assert.NotNull(after);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000065"));
            Assert.Empty(reloaded!.Shifts);
        }

        // ---------- Qualifications ----------

        [Fact(DisplayName = "[OperationalStaff/Aggregate] AddQualification links existing Qualification (bootstrap)")]
        public async Task AddQualification_Links_Existing()
        {
            // Usa perfil dev para garantir que Q-STS-OP existe via bootstrap
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    db.OperationalStaffs.Add(new OperationalStaff(
                        new MecanographicNumber("0000000055"),
                        new Name("Frank","Ops"),
                        PhoneNumber.Create("+351910000555"),
                        Email.Create("frank@example.com"),
                        true, AvailabilityType.Active));
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var updated = await app.AddQualificationAsync(new MecanographicNumber("0000000055"), "Q-STS-OP");
            Assert.NotNull(updated);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000055"));
            Assert.Contains(reloaded!.Qualifications, q => q.Id.EntityID == "Q-STS-OP");
        }

        [Fact(DisplayName = "[OperationalStaff/Aggregate] RemoveQualification unlinks by Id")]
        public async Task RemoveQualification_Unlinks()
        {
            await Utilities.ReinitializeDbForTestsAsync(_factory.Services, "dev", CancellationToken.None,
                async (db, ct) =>
                {
                    var qual = await db.Qualifications.FindAsync(new StringId<Qualification>("Q-RTG-OP"));
                    if (qual is null)
                    {
                        // fallback defensivo se o bootstrap não tiver corrido
                        qual = Qualification.Create("Q-RTG-OP", "RTG Crane Operator");
                        db.Qualifications.Add(qual);
                    }
                    
                    var st = new OperationalStaff(
                        new MecanographicNumber("0000000054"),
                        new Name("Gina","Ops"),
                        PhoneNumber.Create("+351910000554"),
                        Email.Create("gina@example.com"),
                        true, AvailabilityType.Active);
                    
                    st.AddQualification(qual);
                    db.OperationalStaffs.Add(st);
                    await db.SaveChangesAsync(ct);
                });

            using var scope = _factory.Services.CreateScope();
            var sp = scope.ServiceProvider;
            var app  = sp.GetRequiredService<OperationalStaffService>();
            var repo = sp.GetRequiredService<IOperationalStaffRepository>();

            var after = await app.RemoveQualificationAsync(new MecanographicNumber("0000000054"), "Q-RTG-OP");
            Assert.NotNull(after);

            var reloaded = await repo.GetByIdAsync(new MecanographicNumber("0000000054"));
            Assert.DoesNotContain(reloaded!.Qualifications, q => q.Id.EntityID == "Q-RTG-OP");
        }
    }
}