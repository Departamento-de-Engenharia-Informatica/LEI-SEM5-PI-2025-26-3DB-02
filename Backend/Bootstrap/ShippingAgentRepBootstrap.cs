using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using CitizenId = APBA_PortManagementAPI.Backend.Domain.ValueObjects.CitizenId;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;
using TaxNumber = APBA_PortManagementAPI.Backend.Domain.ValueObjects.TaxNumber;

namespace APBA_PortManagementAPI.Backend.Bootstrap
{
    /// <summary>
    /// Insere representantes de shipping agents de demo, 
    /// alinhados com as organizações criadas em VesselBootstrap.
    /// </summary>
    public sealed class ShippingAgentRepBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
    {
        public string Name => "v1.04_ShippingAgentRepsBootstrap";
        public string Profile => "dev";

        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            // Orgs usadas noutros bootstraps (VesselBootstrap) — tenta reutilizar, cria se faltar.
            var evergreenTax = new TaxNumber("123456789");
            var mscTax = new TaxNumber("234567890");
            var feederTax = new TaxNumber("345678901");

            var evergreenOrg = await EnsureOrgAsync(evergreenTax, new Name("Evergreen", "Marine"),
                new Address("Demo Street 1", "Genoa", "16121", "Italy"), ct);

            var mscOrg = await EnsureOrgAsync(mscTax, new Name("MSC", "Shipping"),
                new Address("Rua da Doca", "Madrid", "12011", "Spain"), ct);

            var feederOrg = await EnsureOrgAsync(feederTax, new Name("Feeder", "Lines"),
                new Address("Rue du Port 2", "Paris", "18989", "France"), ct);

            // Reps alvo:
            var reps = new[]
            {
                new
                {
                    Id = new CitizenId("900000001"),
                    Name = new Name("Alice", "Ever"),
                    Nationality = "Portuguese",
                    Org = evergreenOrg.Id
                },
                new
                {
                    Id = new CitizenId("900000002"),
                    Name = new Name("Marco", "Scaletti"),
                    Nationality = "Italian",
                    Org = mscOrg.Id
                },
                new
                {
                    Id = new CitizenId("900000003"),
                    Name = new Name("Fiona", "Feed"),
                    Nationality = "French",
                    Org = feederOrg.Id
                },
                new
                {
                    Id = new CitizenId("314994190"),
                    Name = new Name("Diogo", "Gonçalves"),
                    Nationality = "Portuguese",
                    Org = feederOrg.Id
                },
                new 
                {
                    Id = new CitizenId("234167890"),
                    Name = new Name("Rui", "Cordeiro"),
                    Nationality = "Portuguese",
                    Org = evergreenOrg.Id
                },
                new 
                {
                    Id = new CitizenId("316789123"),
                    Name = new Name("Daniel", "Novo"),
                    Nationality = "Portuguese",
                    Org = mscOrg.Id
                },
                new 
                {
                    Id = new CitizenId("125678126"),
                    Name = new Name("Paulo", "Mendes"),
                    Nationality = "Portuguese",
                    Org = mscOrg.Id
                },
                new 
                {
                    Id = new CitizenId("186946143"),
                    Name = new Name("Tomás", "Coutinho"),
                    Nationality = "Portuguese",
                    Org = evergreenOrg.Id
                },
                new 
                {
                    Id = new CitizenId("100000005"),
                    Name = new Name("Agent", "Rep"),
                    Nationality = "Portuguese",
                    Org = mscOrg.Id
                }
            };

            foreach (var r in reps)
            {
                var exists = await db.ShippingAgentReps
                    .AsNoTracking()
                    .AnyAsync(x => x.Id == r.Id, ct);

                if (exists) continue;

                var scaling = new ScalingRequest(
                    id: new StringId<ScalingRequest>($"SR-{r.Id.AsString()}"),
                    description: $"Auto-approved scaling request for {r.Name.AsString()}",
                    status: Status.Approved
                );

                var rep = new ShippingAgentRep(
                    id: r.Id,
                    name: r.Name,
                    nationality: r.Nationality,
                    scalingRequest: scaling,
                    org: r.Org
                );

                db.ShippingAgentReps.Add(rep);
            }

            if (db.ChangeTracker.HasChanges())
                await db.SaveChangesAsync(ct);
        }

        private async Task<ShippingAgentOrg> EnsureOrgAsync(
            TaxNumber tax, Name name, Address address, CancellationToken ct)
        {
            var org = await db.ShippingAgentOrgs.FirstOrDefaultAsync(o => o.Id == tax, ct);
            if (org != null) return org;

            org = new ShippingAgentOrg(tax, name, address);
            db.ShippingAgentOrgs.Add(org);
            await db.SaveChangesAsync(ct);
            return org;
        }
    }
}