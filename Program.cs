using System.Diagnostics;
using APBA_PortManagementAPI.Bootstrap.Shared;

namespace APBA_PortManagementAPI
{
    /// <summary>
    /// Entry point for the APBA Port Management API application.
    /// <para>
    /// This class is responsible for initializing and running the web host that powers the ASP.NET Core API.
    /// It uses the <see cref="Startup"/> class to configure services, middleware, and the HTTP request pipeline.
    /// </para>
    /// </summary>
    public abstract class Program
    {
        /// <summary>
        /// The main entry point of the application.
        /// <para>
        /// This method creates, builds, and runs the web host that hosts the API. 
        /// It is automatically called when the application starts.
        /// </para>
        /// </summary>
        /// <param name="args">Command-line arguments provided at application startup.</param>
        public static async Task Main(string[] args)
        {
            var host = CreateHostBuilder(args).Build();

            // Bootstrap Configuration
            var argsSet = new HashSet<string>(args.Select(a => a.ToLowerInvariant()));
            if (argsSet.Contains("--bootstrap"))
            {
                var profile = argsSet.FirstOrDefault(a => a.StartsWith("--bootstrap-profile="))?.Split('=')[1] ?? "default";

                Console.WriteLine("\n-----------------------------");
                Console.WriteLine("     Starting Bootstrap    ");
                Console.WriteLine($"        Profile: {profile}");
                Console.WriteLine($"  Time: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}Z");
                Console.WriteLine("------------------------------\n");

                var sw = Stopwatch.StartNew();

                using var scope = host.Services.CreateScope();
                var orchestrator = scope.ServiceProvider.GetRequiredService<BootstrapOrchestrator>();

                try
                {
                    await orchestrator.RunAsync(profile);

                    sw.Stop();
                    Console.WriteLine("\n✔ Bootstrap completed successfully.");
                    Console.WriteLine($"Elapsed : {sw.Elapsed}");
                }
                catch (Exception ex)
                {
                    sw.Stop();
                    Console.WriteLine("\nX Bootstrap failed.");
                    Console.WriteLine($"Error: {ex.Message}");
                    Console.WriteLine($"Elapsed: {sw.Elapsed}");
                    Environment.ExitCode = -1;
                }

                Console.WriteLine("\n--------------------------");
                Console.WriteLine("  Exiting Bootstrap mode  ");
                Console.WriteLine("--------------------------\n");
                return;
            }

            Console.WriteLine("\n---------------------------------------------------");
            Console.WriteLine("   Starting APBA Port Management Application....   ");
            Console.WriteLine($"           Time: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}");
            Console.WriteLine("---------------------------------------------------\n");

            await host.RunAsync();
        }

        /// <summary>
        /// Creates and configures an <see cref="IHostBuilder"/> instance that defines
        /// the server, environment, configuration, and startup logic for the application.
        /// </summary>
        /// <param name="args">Command-line arguments used to initialize the host builder.</param>
        /// <returns>
        /// An <see cref="IHostBuilder"/> configured to use Kestrel as the web server and
        /// the <see cref="Startup"/> class for service and middleware configuration.
        /// </returns>
        private static IHostBuilder CreateHostBuilder(string[] args) =>
            Host.CreateDefaultBuilder(args)
                .ConfigureWebHostDefaults(webBuilder =>
                {
                    // Specifies that the Startup class defines the app’s configuration and middleware.
                    webBuilder.UseStartup<Startup>();
                });
    }
}