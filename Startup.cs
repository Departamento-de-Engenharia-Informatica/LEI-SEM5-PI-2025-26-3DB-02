using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Infrastructure;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Infrastructure.Docks;
using APBA_PortManagementAPI.Infrastructure.Qualifications;
using APBA_PortManagementAPI.Infrastructure.Shared;
using APBA_PortManagementAPI.Infrastructure.StorageAreas;
using APBA_PortManagementAPI.Infrastructure.Vessels;
using APBA_PortManagementAPI.Infrastructure.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.VesselVisits;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

// ------------------------- ADDED: Resources namespaces -------------------------
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Infrastructure.Resources;
// -----------------------------------------------------------------------------

namespace APBA_PortManagementAPI
{
    /// <summary>
    /// Handles the configuration and initialization of the APBA Port Management API.
    /// </summary>
    public class Startup
    {
        // Configuration Constants

        /// <summary>
        /// The OpenAPI version used for Swagger documentation.
        /// </summary>
        private const string SwaggerVersion = "v1";

        /// <summary>
        /// The title displayed on Swagger and ReDoc documentation UIs.
        /// </summary>
        private const string ApiTitle = "APBA Port Management API";

        /// <summary>
        /// Short description displayed in Swagger and ReDoc.
        /// </summary>
        private const string ApiDescription =
            "API for managing operations at Autoridad Portuaria de la Bahía de Algeciras Port.";

        /// <summary>
        /// The base URL for the Swagger JSON file.
        /// </summary>
        private const string SwaggerJsonUrl = "/swagger/v1/swagger.json";

        /// <summary>
        /// The URL path for Swagger UI (e.g., /swagger).
        /// </summary>
        private const string SwaggerRoutePrefix = "swagger";

        /// <summary>
        /// The URL path for ReDoc UI (e.g., /docs).
        /// </summary>
        private const string ReDocRoutePrefix = "docs";

        // Class Configuration

        /// <summary>
        /// Provides access to application configuration settings.
        /// </summary>
        private IConfiguration Configuration { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="Startup"/> class with the provided configuration.
        /// </summary>
        /// <param name="configuration">Application configuration settings provided by the host environment.</param>
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }

        /// <summary>
        /// Configures all services, dependencies, and documentation tools for the API.
        /// </summary>
        /// <param name="services">The dependency injection container where services are registered.</param>
        public void ConfigureServices(IServiceCollection services)
        {
            var connectionString = Configuration.GetConnectionString("UserContext");
            var serverVersion = new MySqlServerVersion(new Version(8,0,39));

            // Configure EF Core with MySQL and strongly-typed ID support
            services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                opt.UseMySql(connectionString, serverVersion)   
                    .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());

            // Register domain services and repositories
            ConfigureMyServices(services);

            // Register controllers (MVC endpoints)
            services.AddControllers();

            // Configure Swagger (OpenAPI specification)
            services.AddEndpointsApiExplorer();
            services.AddSwaggerGen(options =>
            {
                options.SwaggerDoc(SwaggerVersion, new Microsoft.OpenApi.Models.OpenApiInfo
                {
                    Title = ApiTitle,
                    Version = SwaggerVersion,
                    Description = ApiDescription
                });
            });
        }

        /// <summary>
        /// Configures the HTTP request pipeline and enables Swagger and ReDoc UIs.
        /// </summary>
        /// <param name="app">Application builder that defines middleware and routing.</param>
        /// <param name="env">Hosting environment (Development or Production).</param>
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            // Environment-specific configuration
            if (env.IsDevelopment())
            {
                app.UseDeveloperExceptionPage();
            }
            else
            {
                app.UseHsts();
            }

            // Core middleware configuration
            app.UseHttpsRedirection();
            app.UseRouting();

            // Enables the built-in authorization middleware
            app.UseAuthorization();
            
            // Generates the Swagger JSON specification dynamically at runtime
            app.UseSwagger();
            app.UseSwaggerUI(options =>
            {
                // Defines where the Swagger JSON is located
                options.SwaggerEndpoint(SwaggerJsonUrl, $"{ApiTitle} {SwaggerVersion}");

                // Defines the URL path where the Swagger UI is served (e.g., /swagger)
                options.RoutePrefix = SwaggerRoutePrefix;

                // Sets the title shown in the browser tab
                options.DocumentTitle = $"Swagger UI - {ApiTitle}";
            });

            // ReDoc setup (static-style API documentation for end users)
            app.UseReDoc(options =>
            {
                // Points ReDoc to the same OpenAPI/Swagger JSON file
                options.SpecUrl(SwaggerJsonUrl);

                // Defines the URL path where ReDoc is served (e.g., /docs)
                options.RoutePrefix = ReDocRoutePrefix;

                // Sets the title shown in the browser tab
                options.DocumentTitle = $"ReDoc - {ApiTitle}";

                // Expands HTTP 200 and 201 responses by default for readability
                options.ExpandResponses("200,201");

                // Hides the hostname from the documentation header
                options.HideHostname();
            });

            // Reads the preferred default UI from appsettings.json or environment variables
            var defaultUi = Configuration["ApiDocs:DefaultUi"] ?? "swagger";

            // Determines which endpoint (Swagger or ReDoc) to redirect the root ("/") to
            var rootTarget = defaultUi.Equals("docs", StringComparison.OrdinalIgnoreCase)
                ? $"/{ReDocRoutePrefix}"
                : $"/{SwaggerRoutePrefix}";
            
            // Endpoint configuration
            app.UseEndpoints(endpoints =>
            {
                // Maps controller endpoints (standard API routes)
                endpoints.MapControllers();

                // Redirects the root URL ("/") automatically to the selected documentation UI
                endpoints.MapGet("/", ctx =>
                {
                    ctx.Response.Redirect(rootTarget);
                    return Task.CompletedTask;
                });
            });
            
            SeedVesselTypes(app);
            SeedDocks(app);
        }

        /// <summary>
        /// Registers domain-specific repositories and services in the dependency injection container.
        /// </summary>
        /// <param name="services">The dependency injection container used to register types.</param>
        private static void ConfigureMyServices(IServiceCollection services)
        {
            // Unit of Work
            services.AddTransient<IUnitOfWork, UnitOfWork>();

            // Vessel services
            services.AddTransient<IVesselRepository, VesselRepository>();
            services.AddTransient<VesselService>();

            // Vessel Type services
            services.AddTransient<IVesselTypeRepository, VesselTypeRepository>();
            services.AddTransient<VesselTypeService>();
            
            // Vessel Visit services
            services.AddTransient<IVesselVisitRepository, VesselVisitRepository>();
            services.AddTransient<VesselVisitService>();
            
            // Storage Area services
            services.AddTransient<IStorageAreaRepository, StorageAreaRepository>();
            services.AddTransient<StorageAreaService>();
            
            // Dock services
            services.AddTransient<IDockRepository, DockRepository>();
            services.AddTransient<DockService>();
            
            // Qualification services
            services.AddTransient<IQualificationRepository, QualificationRepository>();
            services.AddTransient<QualificationService>();
            
            // Resource services
            services.AddTransient<IResourceRepository, ResourceRepository>();
            services.AddTransient<ResourceService>();
            
            // Operational Staff
            services.AddTransient<IOperationalStaffRepository, IOperationalStaffRepository>();
            services.AddTransient<OperationalStaffService>();
        }
        
        private static void SeedVesselTypes(IApplicationBuilder app)
        {
            using var scope = app.ApplicationServices.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<APBA_PortManagementDbContext>();

            if (!context.VesselTypes.Any())
            {
                context.VesselTypes.AddRange(
                    new VesselType(
                        new Name("Groucery Cargo"),
                        "Cargo ships carrying goods",
                        new VesselDimension(200, 32, 20),   // Length, Width, Height in meters
                        new TeuCapacity(5000)               // Max TEU capacity
                    ),
                    new VesselType(
                        new Name("Tanker Cargo"),
                        "Oil or chemical tankers",
                        new VesselDimension(250, 40, 24),
                        new TeuCapacity(10)                  // Tankers usually don’t carry TEUs
                    ),
                    new VesselType(
                        new Name("Passenger Cargo"),
                        "Passenger or cruise vessels",
                        new VesselDimension(300, 50, 60),
                        new TeuCapacity(10)
                    ),
                    new VesselType(
                        new Name("Fishing Cargo"),
                        "Commercial fishing vessels",
                        new VesselDimension(30, 8, 10),
                        new TeuCapacity(10)
                    ),
                    new VesselType(
                        new Name("Tug Cargo"),
                        "Tugboats for maneuvering other ships",
                        new VesselDimension(25, 10, 12),
                        new TeuCapacity(10)
                    ),
                    new VesselType(
                        new Name("string string"),
                        "Tugboats for maneuvering other ships",
                        new VesselDimension(25, 10, 12),
                        new TeuCapacity(10)
                    )
                );

                context.SaveChanges();
            }
        }
        
        private static void SeedDocks(IApplicationBuilder app)
        {
            using var scope = app.ApplicationServices.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<APBA_PortManagementDbContext>();

            if (!context.Docks.Any())
            {
                // Ensure some vessel types exist first (you can reference seeded types)
                var fishingCargo = context.VesselTypes
                    .AsEnumerable()
                    .FirstOrDefault(vt => vt.Id.AsString() == "Fishing Cargo");

                var tankerCargo = context.VesselTypes
                    .AsEnumerable()
                    .FirstOrDefault(vt => vt.Id.AsString() == "Tanker Cargo");


                // Create docks
                var mainDock = new Dock(
                    new StringId<Dock>("dock-001"),
                    new Name("Main Berth"),
                    lengthM: 300,
                    depthM: 20,
                    maxDraftM: 15,
                    new Location("Terminal A", "B01")
                );

                // Add allowed vessel types using domain method
                mainDock.ReplaceAllowedVesselTypes(new List<VesselType> { fishingCargo, tankerCargo }.Where(t => t != null).ToList());

                // Add resources using domain method
                mainDock.ReplaceResources(new List<Resource>
                {
                    new Resource("Crane", 2),
                    new Resource("Truck", 5)
                });

                var secondaryDock = new Dock(
                    new StringId<Dock>("dock-002"),
                    new Name("Secondary Berth"),
                    lengthM: 200,
                    depthM: 15,
                    maxDraftM: 10,
                    new Location("Terminal B", "B02")
                );

                secondaryDock.ReplaceAllowedVesselTypes(new List<VesselType> { fishingCargo }.Where(t => t != null).ToList());
                secondaryDock.ReplaceResources(new List<Resource>
                {
                    new Resource("Crane-1", 1),
                });

                // Add docks to context
                context.Docks.AddRange(mainDock, secondaryDock);
                context.SaveChanges();
            }
        }
    }
}
