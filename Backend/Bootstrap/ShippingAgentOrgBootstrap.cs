using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;
using TaxNumber = APBA_PortManagementAPI.Backend.Domain.ValueObjects.TaxNumber;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

public sealed class ShippingAgentOrgBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    public string Name => "v1.10_ShippingAgentOrgsBootstrap";
    public string Profile => "dev";

    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        var orgs = new[]
        {
            new
            {
                Id =new TaxNumber("123456789"),
                Name= new Name("Evergreen", "Marine"),
                Address= new Address("Demo Street 1", "Genoa", "16121", "Italy")
            },

            new
            {
                Id= new TaxNumber("234567890"),
                Name= new Name("MSC", "Shipping"),
                Address= new Address("Rua da Doca", "Madrid", "12011", "Spain")
            },

            new
            {
                Id = new TaxNumber("345678901"),
                Name = new Name("Feeder", "Lines"),
                Address = new Address("Rue du Port 2", "Paris", "18989", "France")
            }
            
        };


        foreach (var o in orgs)
        {
            var exists = await db.ShippingAgentOrgs
                .AsNoTracking()
                .AnyAsync(x => x.Id == o.Id, ct);
            
            if (exists) continue;
            
            var org = new ShippingAgentOrg (id: o.Id,name: o.Name, address: o.Address);
            db.ShippingAgentOrgs.Add (org);
            
        }
        
        if (db.ChangeTracker.HasChanges())
        {
            await db.SaveChangesAsync(ct);
        }
        
    }

   

}