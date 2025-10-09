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
        public static void Main(string[] args)
        {
            CreateHostBuilder(args).Build().Run();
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