using System.Net.Http;
using System.Threading.Tasks;
using APBA_PortManagementAPI;
using Xunit;

public class SystemIsolationTests 
    : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
{
    private readonly HttpClient _client;

    public SystemIsolationTests(IntegrationTestsWebApplicationFactory<Program> factory)
    {
        _client = factory
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureServices(services =>
                {
                    // Fakes para o “exterior”:
                    // services.AddSingleton<IEmailSender, FakeEmailSender>();
                    // services.AddSingleton<IMessageBus, InMemoryBus>();
                    // services.AddSingleton<IClock, FakeClock>();
                });
            })
            .CreateClient();
    }

    [Fact(DisplayName = "[System] Scheduling a Vessel Visit sends event + email")]
    public async Task ScheduleVisit_SendsEvent_And_Email()
    {
        
    }
}