using System;
using System.Collections.Generic;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using Xunit;

namespace APBA_PortManagementAPI.Tests.UnitTests
{
    public class VesselVisitTests
    {

        // Defaults para os novos argumentos obrigatórios
        private static readonly CitizenId DefaultRep = new CitizenId("900000001");
        private static readonly Imo DefaultImo = new Imo(1234567);
        
        [Fact(DisplayName = "Creates a VesselVisit with valid ETA/ETD and assigned dock; defaults to InProgress")]
        public void Ctor_WithValidData_CreatesInstance()
        {
            var id = new StringId<VesselVisit>("VV-1");
            var dockId = new StringId<Dock>("D-1");
            var eta = DateTime.UtcNow.AddDays(1);
            var etd = eta.AddHours(12);

            // construtor novo: (id, eta, etd, dockId, representative, vesselImo, crewInfo?, manifests?)
            var vv = new VesselVisit(id, eta, etd, dockId, DefaultRep, DefaultImo);

            Assert.Same(id, vv.Id);
            Assert.Equal(eta, vv.ETA);
            Assert.Equal(etd, vv.ETD);
            Assert.Same(dockId, vv.AssignedDock);
            Assert.Equal(Status.InProgress, vv.Status);
            Assert.Empty(vv.CargoManifests);
            Assert.Null(vv.Justification);
        }

        [Theory(DisplayName = "Throws when constructor receives null Id or null AssignedDock")]
        [InlineData(true, false)]
        [InlineData(false, true)]
        public void Ctor_NullArguments_Throws(bool nullId, bool nullDock)
        {
            var id = nullId ? null : new StringId<VesselVisit>("VV-X");
            var dock = nullDock ? null : new StringId<Dock>("D-X");
            var eta = DateTime.UtcNow.AddDays(1);
            var etd = eta.AddHours(2);

            var ex = Assert.ThrowsAny<ArgumentNullException>(() =>
                new VesselVisit(id!, eta, etd, dock!, DefaultRep, DefaultImo));

            Assert.Contains(ex.ParamName!, new[] { "id", "assignedDock" });
        }

        [Theory(DisplayName = "Throws ArgumentException when ETD <= ETA")]
        [InlineData(0)]
        [InlineData(-1)]
        public void Ctor_InvalidSchedule_Throws(int etdOffsetHours)
        {
            var eta = DateTime.UtcNow.AddDays(1);
            var etd = eta.AddHours(etdOffsetHours);

            var ex = Assert.Throws<ArgumentException>(() =>
                new VesselVisit(new StringId<VesselVisit>("VV-2"), eta, etd, new StringId<Dock>("D-1"), DefaultRep, DefaultImo));

            Assert.Equal("etd", ex.ParamName);
        }

        [Fact(DisplayName = "Submit from InProgress with at least one manifest sets status to Submitted and clears justification")]
        public void Submit_Valid_SetsSubmitted()
        {
            var vv = CreateVisitInProgress();
            vv.AddOrReplaceManifest(CreateManifest("M-1"));

            vv.Submit();

            Assert.Equal(Status.Submitted, vv.Status);
            Assert.Null(vv.Justification);
        }

        [Fact(DisplayName = "Submit throws when there are no cargo manifests")]
        public void Submit_NoManifests_Throws()
        {
            var vv = CreateVisitInProgress();
            Assert.Throws<InvalidOperationException>(() => vv.Submit());
        }

        [Theory(DisplayName = "Submit throws when state is not InProgress")]
        [InlineData(Status.Submitted)]
        [InlineData(Status.Approved)]
        [InlineData(Status.Rejected)]
        [InlineData(Status.Cancelled)]
        public void Submit_InvalidState_Throws(Status initial)
        {
            var vv = CreateVisitInState(initial);
            Assert.Throws<InvalidOperationException>(() => vv.Submit());
        }

        [Fact(DisplayName = "Approve from Submitted assigns dock and sets status to Approved")]
        public void Approve_Valid_SetsApproved()
        {
            var vv = CreateVisitInProgress();
            vv.AddOrReplaceManifest(CreateManifest("M-1"));
            vv.Submit();

            var newDock = new StringId<Dock>("D-99");
            vv.Approve(newDock);

            Assert.Equal(Status.Approved, vv.Status);
            Assert.Same(newDock, vv.AssignedDock);
        }

        [Fact(DisplayName = "Approve throws when dockId is null")]
        public void Approve_NullDock_Throws()
        {
            var vv = CreateVisitInProgress();
            vv.AddOrReplaceManifest(CreateManifest("M-1"));
            vv.Submit();

            Assert.Throws<ArgumentNullException>(() => vv.Approve(null!));
        }

        [Theory(DisplayName = "Approve throws when state is not Submitted")]
        [InlineData(Status.InProgress)]
        [InlineData(Status.Approved)]
        [InlineData(Status.Rejected)]
        [InlineData(Status.Cancelled)]
        public void Approve_InvalidState_Throws(Status initial)
        {
            var vv = CreateVisitInState(initial);
            Assert.Throws<InvalidOperationException>(() => vv.Approve(new StringId<Dock>("D-OK")));
        }

        [Fact(DisplayName = "Reject from Submitted requires non-empty justification, clears dock, sets status to Rejected")]
        public void Reject_Valid_SetsRejected()
        {
            var vv = CreateVisitInProgress();
            vv.AddOrReplaceManifest(CreateManifest("M-1"));
            vv.Submit();

            vv.Reject("  Incomplete documentation  ");

            Assert.Equal(Status.Rejected, vv.Status);
            Assert.Equal("Incomplete documentation", vv.Justification);
            Assert.Null(vv.AssignedDock);
        }

        [Theory(DisplayName = "Reject throws when state is not Submitted or justification is empty")]
        [InlineData(Status.InProgress, "reason")]
        [InlineData(Status.Submitted, "")]
        [InlineData(Status.Submitted, "   ")]
        [InlineData(Status.Approved, "reason")]
        public void Reject_Invalid_Throws(Status initial, string justification)
        {
            var vv = CreateVisitInState(initial);
            if (initial == Status.Submitted)
            {
                // ensure Submitted by submitting with one manifest
                var vv2 = CreateVisitInProgress();
                vv2.AddOrReplaceManifest(CreateManifest("M-1"));
                vv2.Submit();
                vv = vv2;
            }

            Assert.ThrowsAny<Exception>(() => vv.Reject(justification));
        }

        [Theory(DisplayName = "Cancel allowed from InProgress or Submitted; sets Cancelled, clears dock, trims reason")]
        [InlineData(Status.InProgress, "  ops  ", "ops")]
        [InlineData(Status.Submitted, null, null)]
        public void Cancel_Valid(Status initial, string? reason, string? expected)
        {
            var vv = CreateVisitInState(initial);
            if (initial == Status.Submitted)
            {
                var vv2 = CreateVisitInProgress();
                vv2.AddOrReplaceManifest(CreateManifest("M-1"));
                vv2.Submit();
                vv = vv2;
            }

            vv.Cancel(reason);

            Assert.Equal(Status.Cancelled, vv.Status);
            Assert.Null(vv.AssignedDock);
            Assert.Equal(expected, vv.Justification);
        }

        [Theory(DisplayName = "Cancel throws when state is not InProgress or Submitted")]
        [InlineData(Status.Approved)]
        [InlineData(Status.Rejected)]
        [InlineData(Status.Cancelled)]
        public void Cancel_InvalidState_Throws(Status initial)
        {
            var vv = CreateVisitInState(initial);
            Assert.Throws<InvalidOperationException>(() => vv.Cancel("x"));
        }

        [Fact(DisplayName = "AddOrReplaceManifest adds new manifest; replacing same Id overwrites existing")]
        public void AddOrReplaceManifest_AddsAndReplaces()
        {
            var vv = CreateVisitInProgress();
            var m1A = CreateManifest("M-1");
            var m1B = CreateManifest("M-1"); // same Id instance, replace

            vv.AddOrReplaceManifest(m1A);
            vv.AddOrReplaceManifest(m1B);

            Assert.Single(vv.CargoManifests);
            Assert.Same(m1B, vv.CargoManifests[0]);
        }

        [Fact(DisplayName = "RemoveManifest removes by Id and is a no-op if not found")]
        public void RemoveManifest_RemovesById()
        {
            var vv = CreateVisitInProgress();
            var m1 = CreateManifest("M-1");
            var m2 = CreateManifest("M-2");
            vv.AddOrReplaceManifest(m1);
            vv.AddOrReplaceManifest(m2);

            vv.RemoveManifest(new StringId<CargoManifest>("M-1"));

            Assert.Single(vv.CargoManifests);
            Assert.Same(m2, vv.CargoManifests[0]);
        }

        [Fact(DisplayName = "ReplaceManifests replaces list and validates null input")]
        public void ReplaceManifests_Replaces()
        {
            var vv = CreateVisitInProgress();
            var list = new List<CargoManifest> { CreateManifest("A"), CreateManifest("B") };

            vv.ReplaceManifests(list);

            Assert.Equal(2, vv.CargoManifests.Count);
        }

        [Fact(DisplayName = "ReplaceManifests throws when list is null")]
        public void ReplaceManifests_Null_Throws()
        {
            var vv = CreateVisitInProgress();
            var ex = Assert.Throws<ArgumentNullException>(() => vv.ReplaceManifests(null!));
            Assert.Equal("manifests", ex.ParamName);
        }

        [Fact(DisplayName = "ReplaceManifests throws when list contains null")]
        public void ReplaceManifests_NullElement_Throws()
        {
            var vv = CreateVisitInProgress();
            var list = new List<CargoManifest?> { CreateManifest("A"), null! };

            var ex = Assert.Throws<ArgumentException>(() => vv.ReplaceManifests(list!));
            Assert.Equal("manifests", ex.ParamName);
        }

        [Fact(DisplayName = "ReplaceManifests throws when list contains duplicate IDs")]
        public void ReplaceManifests_Duplicates_Throws()
        {
            var vv = CreateVisitInProgress();
            var a = CreateManifest("X");
            var b = CreateManifest("X"); // duplicate Id
            var list = new List<CargoManifest> { a, b };

            var ex = Assert.Throws<ArgumentException>(() => vv.ReplaceManifests(list));
            Assert.Equal("manifests", ex.ParamName);
        }

        [Fact(DisplayName = "ToString summarizes Id, Status, times, dock, manifests, and crew count")]
        public void ToString_IncludesKeyFields()
        {
            var vv = CreateVisitInProgress();
            vv.AddOrReplaceManifest(CreateManifest("M1"));
            var s = vv.ToString();

            Assert.Contains("VV-", s);
            Assert.Contains("InProgress", s);
            Assert.Contains("Manifests=1", s);
            Assert.Contains("Dock=", s);
        }

        // ---------- Helpers ----------

        private static VesselVisit CreateVisitInProgress()
        {
            var eta = DateTime.UtcNow.AddDays(1);
            var etd = eta.AddHours(8);
            return new VesselVisit(
                new StringId<VesselVisit>($"VV-{Guid.NewGuid():N}"),
                eta, etd,
                new StringId<Dock>("D-1"),
                DefaultRep,
                DefaultImo);
        }

        private static VesselVisit CreateVisitInState(Status state)
        {
            var vv = CreateVisitInProgress();
            switch (state)
            {
                case Status.InProgress: return vv;
                case Status.Submitted:
                    vv.AddOrReplaceManifest(CreateManifest("M-0"));
                    vv.Submit();
                    return vv;
                case Status.Approved:
                    vv.AddOrReplaceManifest(CreateManifest("M-0"));
                    vv.Submit();
                    vv.Approve(new StringId<Dock>("D-APP"));
                    return vv;
                case Status.Rejected:
                    vv.AddOrReplaceManifest(CreateManifest("M-0"));
                    vv.Submit();
                    vv.Reject("x");
                    return vv;
                case Status.Cancelled:
                    vv.Cancel("x");
                    return vv;
                default:
                    throw new ArgumentOutOfRangeException(nameof(state), state, null);
            }
        }
        
        private static CargoManifest CreateManifest(string id)
        {
            // Non-dangerous manifest (e.g., General cargo)
            return CargoManifest.Create(
                id: id,
                description: $"Test manifest {id}",
                cargoType: CargoType.General
            );
        }

        private static CargoManifest CreateDangerousManifest(string id)
        {
            // Dangerous/Hazardous manifest
            return CargoManifest.Create(
                id: id,
                description: $"Dangerous manifest {id}",
                cargoType: CargoType.Dangerous
            );
        }
    }
}
