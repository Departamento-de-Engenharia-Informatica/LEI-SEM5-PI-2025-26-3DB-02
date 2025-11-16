using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Hosting;

namespace APBA_PlanningAPI
{
    /// <summary>
    /// Entry point for the APBA Planning API application.
    /// <para>
    /// This class is responsible for initializing and running the web host that powers the
    /// Planning ASP.NET Core API. It uses the <see cref="Startup"/> class to configure
    /// services, middleware, and the HTTP request pipeline.
    /// </para>
    /// </summary>
    public abstract class Program
    {
        /// <summary>
        /// Main entry point of the Planning application.
        /// </summary>
        /// <param name="args">Command-line arguments provided at application startup.</param>
        public static async Task Main(string[] args)
        {
            var host = BuildHost(args);
            PrintAppStartBanner();
            await host.RunAsync();
        }

        // Host construction

        /// <summary>
        /// Builds and configures the application host.
        /// </summary>
        /// <param name="args">Command-line arguments used for configuration.</param>
        /// <returns>A fully built <see cref="IHost"/> instance ready to run.</returns>
        private static IHost BuildHost(string[] args) =>
            CreateHostBuilder(args).Build();

        /// <summary>
        /// Creates and configures an <see cref="IHostBuilder"/> instance that defines
        /// the server, environment, configuration, and startup logic for the Planning API.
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

        // Console output helpers

        /// <summary>
        /// Prints a formatted banner when the Planning API application is starting.
        /// </summary>
        private static void PrintAppStartBanner()
        {
            Console.WriteLine();
            Console.WriteLine("---------------------------------------------------");
            Console.WriteLine("      Starting APBA Planning API Application       ");
            Console.WriteLine($"              Time: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss}Z");
            Console.WriteLine("---------------------------------------------------");
            Console.WriteLine();
        }
    }
}