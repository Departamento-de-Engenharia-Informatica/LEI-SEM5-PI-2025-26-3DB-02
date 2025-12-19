using System.Diagnostics;
using APBA_PortManagementAPI.Backend.Bootstrap.Shared;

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
        /// It also handles a special <c>--bootstrap</c> mode used to initialize the system’s data and configuration.
        /// </para>
        /// </summary>
        /// <param name="args">Command-line arguments provided at application startup.</param>
        public static async Task Main(string[] args)
        {
            var host = BuildHost(args);
            var argsSet = ToArgsSet(args);

            if (IsBootstrapMode(argsSet))
            {
                await RunBootstrapWorkflowAsync(host, argsSet);
                return;
            }

            PrintAppStartBanner();
            await host.RunAsync();
        }
        
        // Host Construction

        /// <summary>
        /// Builds and configures the application host.
        /// </summary>
        /// <param name="args">Command-line arguments used for configuration.</param>
        /// <returns>A fully built <see cref="IHost"/> instance ready to run.</returns>
        private static IHost BuildHost(string[] args) =>
            CreateHostBuilder(args).Build();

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
                    webBuilder.UseStartup<Startup>();
                });

        // Bootstrap Workflow

        /// <summary>
        /// Executes the system bootstrap process when the <c>--bootstrap</c> flag is provided.
        /// <para>
        /// The bootstrap mode initializes core data, configurations, or other setup routines required
        /// to prepare the system for operation.
        /// </para>
        /// </summary>
        /// <param name="host">The <see cref="IHost"/> providing access to application services.</param>
        /// <param name="argsSet">A normalized set of command-line arguments.</param>
        private static async Task RunBootstrapWorkflowAsync(IHost host, HashSet<string> argsSet)
        {
            var profile = GetBootstrapProfile(argsSet);
            PrintBootstrapHeader(profile);

            var sw = Stopwatch.StartNew();

            using var scope = host.Services.CreateScope();
            var orchestrator = scope.ServiceProvider.GetRequiredService<BootstrapOrchestrator>();

            try
            {
                await orchestrator.RunAsync(profile);
                sw.Stop();
                PrintBootstrapSuccess(sw.Elapsed);
            }
            catch (Exception ex)
            {
                sw.Stop();
                PrintBootstrapFailure(ex, sw.Elapsed);
                Environment.ExitCode = -1;
            }
            finally
            {
                PrintBootstrapFooter();
            }
        }
        
        // Command-line Argument Helpers

        /// <summary>
        /// Converts the raw <paramref name="args"/> array into a normalized set of lowercase strings.
        /// </summary>
        /// <param name="args">The command-line arguments provided at startup.</param>
        /// <returns>A <see cref="HashSet{T}"/> of normalized argument strings.</returns>
        private static HashSet<string> ToArgsSet(string[] args) =>
            [..args.Select(a => a.ToLowerInvariant())];

        /// <summary>
        /// Determines whether the application was started in bootstrap mode.
        /// </summary>
        /// <param name="argsSet">The normalized set of command-line arguments.</param>
        /// <returns><c>true</c> if <c>--bootstrap</c> was included; otherwise, <c>false</c>.</returns>
        private static bool IsBootstrapMode(HashSet<string> argsSet) =>
            argsSet.Contains("--bootstrap");

        /// <summary>
        /// Extracts the bootstrap profile name from the argument list, or defaults to <c>"default"</c>.
        /// </summary>
        /// <param name="argsSet">The normalized set of command-line arguments.</param>
        /// <returns>The profile name specified via <c>--bootstrap-profile=&lt;name&gt;</c>, or <c>"default"</c>.</returns>
        private static string GetBootstrapProfile(HashSet<string> argsSet) =>
            argsSet.FirstOrDefault(a => a.StartsWith("--bootstrap-profile="))?.Split('=')[1] ?? "default";
        
        // Console Output Helpers

        /// <summary>
        /// Prints a formatted banner at the start of the bootstrap process.
        /// </summary>
        /// <param name="profile">The bootstrap profile being executed.</param>
        private static void PrintBootstrapHeader(string profile)
        {
            Console.WriteLine("\n-----------------------------");
            Console.WriteLine("     Starting Bootstrap       ");
            Console.WriteLine($"        Profile: {profile}");
            Console.WriteLine($"  Time: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}Z");
            Console.WriteLine("-----------------------------\n");
        }

        /// <summary>
        /// Prints a success message when the bootstrap process completes successfully.
        /// </summary>
        /// <param name="elapsed">The elapsed time for the bootstrap operation.</param>
        private static void PrintBootstrapSuccess(TimeSpan elapsed)
        {
            Console.WriteLine("\n✔ Bootstrap completed successfully.");
            Console.WriteLine($"Elapsed: {elapsed}");
        }

        /// <summary>
        /// Prints an error message if the bootstrap process fails.
        /// </summary>
        /// <param name="ex">The exception that caused the failure.</param>
        /// <param name="elapsed">The elapsed time before failure.</param>
        private static void PrintBootstrapFailure(Exception ex, TimeSpan elapsed)
        {
            Console.WriteLine("\nX Bootstrap failed.");
            Console.WriteLine($"Error: {ex.Message}");
            Console.WriteLine($"Elapsed: {elapsed}");
        }

        /// <summary>
        /// Prints a footer message indicating that the bootstrap mode has ended.
        /// </summary>
        private static void PrintBootstrapFooter()
        {
            Console.WriteLine("\n--------------------------");
            Console.WriteLine("  Exiting Bootstrap mode  ");
            Console.WriteLine("--------------------------\n");
        }

        /// <summary>
        /// Prints a formatted banner when the main API application is starting.
        /// </summary>
        private static void PrintAppStartBanner()
        {
            Console.WriteLine("\n---------------------------------------------------");
            Console.WriteLine("   Starting APBA Port Management API Application     ");
            Console.WriteLine($"           Time: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}");
            Console.WriteLine("---------------------------------------------------\n");
        }
    }
}