using System;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Xunit;

namespace APBA_PortManagementAPI.Tests.UnitTests
{

    public class OperationalStaffTests
    {
        // -------- Constructor --------

        [Fact(DisplayName = "Creates OperationalStaff with valid data (defaults preserved)")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var id = new MecanographicNumber("1234567890");
            var name = new Name("Alice", "Worker");
            var phone = PhoneNumber.Create("+351910000000");
            var email = Email.Create("alice@example.com");

            var s = new OperationalStaff(id, name, phone, email, active: true, availability: AvailabilityType.Active);

            Assert.Same(id, s.Id);
            Assert.Same(name, s.Name);
            Assert.Same(phone, s.PhoneNumber);
            Assert.Same(email, s.Email);
            Assert.True(s.Active);
            Assert.Equal(AvailabilityType.Active, s.Availability);
            Assert.Empty(s.Shifts);
            Assert.Empty(s.UnavailabilityWindows);
            Assert.Empty(s.Qualifications);
        }

        [Theory(DisplayName = "Throws ArgumentNullException when required ctor args are null")]
        [InlineData(true, false, false, false, "id")]
        [InlineData(false, true, false, false, "name")]
        [InlineData(false, false, true, false, "phone")]
        [InlineData(false, false, false, true, "email")]
        public void Ctor_NullArgs_Throws(bool nullId, bool nullName, bool nullPhone, bool nullEmail, string expectedParam)
        {
            var id = nullId ? null : new MecanographicNumber("1234567890");
            var name = nullName ? null : new Name("Bob", "Ops");
            var phone = nullPhone ? null : PhoneNumber.Create("+351911111111");
            var email = nullEmail ? null : Email.Create("bob.ops@example.com");

            var ex = Assert.Throws<ArgumentNullException>(() =>
                new OperationalStaff(id!, name!, phone!, email!, active: true, availability: AvailabilityType.Active));

            Assert.Equal(expectedParam, ex.ParamName);
        }

        // -------- Activation --------

        [Fact(DisplayName = "Deactivate/Activate toggle Active flag")]
        public void Activate_Deactivate_Toggle()
        {
            var s = CreateStaff();
            Assert.True(s.Active);

            s.Deactivate();
            Assert.False(s.Active);

            s.Activate();
            Assert.True(s.Active);
        }

        // -------- Contact info --------

        [Fact(DisplayName = "UpdateContactInfo replaces Name/Phone/Email references")]
        public void UpdateContactInfo_Replaces_All()
        {
            var s = CreateStaff();

            var newName = new Name("Charlie", "Updated");
            var newPhone = PhoneNumber.Create("+351922222222");
            var newEmail = Email.Create("charlie.updated@example.com");

            s.UpdateContactInfo(newName, newPhone, newEmail);

            Assert.Same(newName, s.Name);
            Assert.Same(newPhone, s.PhoneNumber);
            Assert.Same(newEmail, s.Email);
        }

        [Theory(DisplayName = "UpdateContactInfo throws on null args")]
        [InlineData(true, false, false, "name")]
        [InlineData(false, true, false, "phone")]
        [InlineData(false, false, true, "email")]
        public void UpdateContactInfo_Null_Throws(bool nullName, bool nullPhone, bool nullEmail, string expectedParam)
        {
            var s = CreateStaff();
            var name = nullName ? null : new Name("Zoe", "Ok");
            var phone = nullPhone ? null : PhoneNumber.Create("+351933333333");
            var email = nullEmail ? null : Email.Create("zoe.ok@example.com");

            var ex = Assert.Throws<ArgumentNullException>(() => s.UpdateContactInfo(name!, phone!, email!));
            Assert.Equal(expectedParam, ex.ParamName);
        }

        // -------- Availability rules --------

        [Fact(DisplayName = "UpdateAvailability: Active clears all UnavailabilityWindows")]
        public void UpdateAvailability_Active_Clears_Windows()
        {
            var s = CreateStaff();
            // first set Unavailable with a window
            var win = WindowTomorrow(8, 12, UnavailabilityKind.Training);
            s.UpdateAvailability(AvailabilityType.Unavailable, win);
            Assert.Single(s.UnavailabilityWindows);

            // set Active → must clear
            s.UpdateAvailability(AvailabilityType.Active);
            Assert.Equal(AvailabilityType.Active, s.Availability);
            Assert.Empty(s.UnavailabilityWindows);
        }

        [Fact(DisplayName = "UpdateAvailability: Unavailable may accept optional window (adds when provided)")]
        public void UpdateAvailability_Unavailable_May_Add_Window()
        {
            var s = CreateStaff();

            s.UpdateAvailability(AvailabilityType.Unavailable);
            Assert.Equal(AvailabilityType.Unavailable, s.Availability);
            Assert.Empty(s.UnavailabilityWindows);

            var w = WindowTomorrow(10, 16, UnavailabilityKind.Leave);
            s.UpdateAvailability(AvailabilityType.Unavailable, w);
            Assert.Equal(AvailabilityType.Unavailable, s.Availability);
            Assert.Single(s.UnavailabilityWindows);
            Assert.Contains(s.UnavailabilityWindows, x => x.Equals(w));
        }

        [Fact(DisplayName = "UpdateAvailability: OutOfService requires a window")]
        public void UpdateAvailability_OutOfService_Requires_Window()
        {
            var s = CreateStaff();

            var ex = Assert.Throws<InvalidOperationException>(() =>
                s.UpdateAvailability(AvailabilityType.OutOfService, window: null));
            Assert.Contains("unavailability window", ex.Message, StringComparison.OrdinalIgnoreCase);

            var w = WindowTomorrow(6, 11, UnavailabilityKind.Maintenance);
            s.UpdateAvailability(AvailabilityType.OutOfService, w);

            Assert.Equal(AvailabilityType.OutOfService, s.Availability);
            Assert.Single(s.UnavailabilityWindows);
            Assert.Equal(UnavailabilityKind.Maintenance, s.UnavailabilityWindows[0].Kind);
        }

        // -------- Shifts --------

        [Fact(DisplayName = "AddShift adds a non-overlapping, non-duplicate shift")]
        public void AddShift_Adds_Valid()
        {
            var s = CreateStaff();

            var start = UtcTomorrowAt(6);
            var end = UtcTomorrowAt(14);
            var shift = new Shift(start, end);

            s.AddShift(shift);

            Assert.Single(s.Shifts);
            Assert.Contains(shift, s.Shifts);
        }

        [Fact(DisplayName = "AddShift throws when adding a duplicate shift (value equality)")]
        public void AddShift_Duplicate_Throws()
        {
            var s = CreateStaff();
            var shift = new Shift(UtcTomorrowAt(6), UtcTomorrowAt(14));

            s.AddShift(shift);

            var ex = Assert.Throws<InvalidOperationException>(() => s.AddShift(new Shift(shift.ShiftStart, shift.ShiftEnd)));
            Assert.Contains("already assigned", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "AddShift throws on time overlap with an existing shift (same day window)")]
        public void AddShift_Overlap_Throws()
        {
            var s = CreateStaff();

            var s1 = new Shift(UtcTomorrowAt(6), UtcTomorrowAt(14));
            s.AddShift(s1);

            // overlaps (13–16)
            var s2 = new Shift(UtcTomorrowAt(13), UtcTomorrowAt(16));
            var ex = Assert.Throws<InvalidOperationException>(() => s.AddShift(s2));
            Assert.Contains("overlaps", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "AddShift throws on overlap against a weekly recurring shift (same weekday/time)")]
        public void AddShift_Overlap_With_Weekly_Throws()
        {
            var s = CreateStaff();

            // Weekly shift next Monday 06–14 (until >= 7 days after end)
            var nextMonday = NextDayOfWeek(DateTime.UtcNow.Date, DayOfWeek.Monday).AddHours(6);
            var weekly = new Shift(
                shiftStart: nextMonday,
                shiftEnd: nextMonday.Date.AddHours(14),
                recurrence: Recurrence.Weekly,
                until: nextMonday.Date.AddDays(21) // >= 2 weeks
            );

            s.AddShift(weekly);

            // One-off on the same Monday window that overlaps
            var oneOff = new Shift(
                shiftStart: nextMonday.Date.AddHours(12),
                shiftEnd: nextMonday.Date.AddHours(16),
                recurrence: Recurrence.None);

            var ex = Assert.Throws<InvalidOperationException>(() => s.AddShift(oneOff));
            Assert.Contains("overlaps", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "RemoveShift removes by value (same VO data)")]
        public void RemoveShift_ByValue_Removes()
        {
            var s = CreateStaff();
            var sh = new Shift(UtcTomorrowAt(22), UtcTomorrowPlusDaysAt(1, 6)); // 22–06 next day
            s.AddShift(sh);

            // Remove with a new VO with same values
            var toRemove = new Shift(sh.ShiftStart, sh.ShiftEnd, sh.Recurrence, sh.Until);
            s.RemoveShift(toRemove);

            Assert.Empty(s.Shifts);
        }

        // -------- Qualifications --------

        [Fact(DisplayName = "AddQualification adds unique Qualification by Id")]
        public void AddQualification_AddsUnique()
        {
            var s = CreateStaff();
            var q = Qualification.Create("Q-STS-OP", "STS Crane Operator");

            s.AddQualification(q);

            Assert.Single(s.Qualifications);
            Assert.Contains(s.Qualifications, x => x.Id.EntityID == "Q-STS-OP");
        }

        [Fact(DisplayName = "AddQualification throws when same Qualification.Id already assigned")]
        public void AddQualification_Duplicate_Throws()
        {
            var s = CreateStaff();
            var q = Qualification.Create("Q-STS-OP", "STS Crane Operator");
            s.AddQualification(q);

            var ex = Assert.Throws<InvalidOperationException>(() => s.AddQualification(Qualification.Create("Q-STS-OP", "STS Crane Operator")));
            Assert.Contains("already assigned", ex.Message, StringComparison.OrdinalIgnoreCase);
        }

        [Fact(DisplayName = "RemoveQualification removes by Id match")]
        public void RemoveQualification_Removes()
        {
            var s = CreateStaff();
            var q1 = Qualification.Create("Q-1", "First Aid L1");
            var q2 = Qualification.Create("Q-2", "Reach Stacker");

            s.AddQualification(q1);
            s.AddQualification(q2);

            s.RemoveQualification(Qualification.Create("Q-1", "First Aid L1"));

            Assert.Single(s.Qualifications);
            Assert.DoesNotContain(s.Qualifications, q => q.Id.EntityID == "Q-1");
        }

        // -------- ToString --------

        [Fact(DisplayName = "ToString includes mecanographic number, name, and availability")]
        public void ToString_Includes_Key_Fields()
        {
            var s = CreateStaff();
            var str = s.ToString();

            Assert.Contains(s.Id.AsString(), str);
            Assert.Contains(s.Name.ToString(), str);
            Assert.Contains(s.Availability.ToString(), str);
        }

        // ---------- Helpers ----------

        private static OperationalStaff CreateStaff(
            string id = "1234567890",
            string first = "Alice",
            string last = "Worker",
            string email = "alice@example.com",
            string phone = "+351910000000",
            bool active = true,
            AvailabilityType availability = AvailabilityType.Active)
        {
            return new OperationalStaff(
                id: new MecanographicNumber(id),
                name: new Name(first, last),
                phone: PhoneNumber.Create(phone),
                email: Email.Create(email),
                active: active,
                availability: availability
            );
        }

        private static DateTime UtcTomorrowAt(int hourUtc)
            => DateTime.UtcNow.Date.AddDays(1).AddHours(hourUtc);

        private static DateTime UtcTomorrowPlusDaysAt(int plusDays, int hourUtc)
            => DateTime.UtcNow.Date.AddDays(1 + plusDays).AddHours(hourUtc);

        private static UnavailabilityWindow WindowTomorrow(int startHourUtc, int endHourUtc, UnavailabilityKind kind, string reason = "reason")
        {
            var start = DateTime.UtcNow.Date.AddDays(1).AddHours(startHourUtc);
            var end = DateTime.UtcNow.Date.AddDays(1).AddHours(endHourUtc);
            return new UnavailabilityWindow(start, end, reason, kind);
        }

        private static DateTime NextDayOfWeek(DateTime fromDate, DayOfWeek target)
        {
            int diff = ((int)target - (int)fromDate.DayOfWeek + 7) % 7;
            return fromDate.AddDays(diff == 0 ? 7 : diff); // next occurrence (not today)
        }
    }
}