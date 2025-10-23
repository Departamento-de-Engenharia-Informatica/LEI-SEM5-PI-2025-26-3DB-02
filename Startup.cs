using System.Data.Common;
using APBA_PortManagementAPI.Bootstrap;
using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.StorageAreas;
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
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ShippingAgent.Services;
using APBA_PortManagementAPI.Infrastructure.CargoManifests;
using APBA_PortManagementAPI.Infrastructure.OperationalStaffs;
using APBA_PortManagementAPI.Infrastructure.Resources;
using APBA_PortManagementAPI.Infrastructure.ShippingAgent;
using Microsoft.AspNetCore.Authentication;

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
            ConfigureDbContext(services);
            ConfigureMyServices(services);
            ConfigureAuthAndControllers(services);
            ConfigureSwaggerGen(services);
        }

        /// <summary>
        /// Configures the HTTP request pipeline and enables Swagger and ReDoc UIs.
        /// </summary>
        /// <param name="app">Application builder that defines middleware and routing.</param>
        /// <param name="env">Hosting environment (Development or Production).</param>
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            ConfigureEnvironment(app, env);
            ConfigureCoreMiddleware(app);
            ConfigureSwaggerUi(app);
            ConfigureReDocUi(app);
            ConfigureEndpoints(app);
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

            services.AddTransient<ICargoManifestRepository, CargoManifestRepository>();
            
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

            // Operational Staff services
            services.AddTransient<IOperationalStaffRepository, OperationalStaffRepository>();
            services.AddTransient<OperationalStaffService>();
           
            // Shipping Agent Organization services
            services.AddTransient<IShippingAgentOrgRepository, ShippingAgentOrgRepository>();
            services.AddTransient<ShippingAgentOrgService>();
            
            // Shipping Agent Representative services
            services.AddTransient<IShippingAgentRepRepository, ShippingAgentRepRepository>();
            services.AddTransient<ShippingAgentRepService>();
            services.AddScoped<IShippingAgentRepService, ShippingAgentRepService>();
            
            // Bootstrap
            services.AddScoped<BootstrapOrchestrator>();
            services.AddScoped<IDataBootstrapper, VesselTypeBootstrap>();
            services.AddScoped<IDataBootstrapper, VesselBootstrap>();
            services.AddScoped<IDataBootstrapper, DockBootstrap>();
            services.AddScoped<IDataBootstrapper, StorageAreaBootstrap>();
            services.AddScoped<IDataBootstrapper, VesselVisitsBootstrap>();
            services.AddScoped<IDataBootstrapper, QualificationBootstrap>();
            services.AddScoped<IDataBootstrapper, ResourceBootstrap>();
            services.AddScoped<IDataBootstrapper, OperationalStaffBootstrap>();
            services.AddScoped<IDataBootstrapper, RolesBootstrap>();
        }
        
        // Helpers: Services
        
        /// <summary>
        /// Configures the Entity Framework Core DbContext for the application.
        /// </summary>
        /// <param name="services">The DI service collection where the DbContext is registered.</param>
        private void ConfigureDbContext(IServiceCollection services)
        {
            
            var provider = Configuration["EFCore:Provider"] ?? "MySql";

            if (string.Equals(provider, "Sqlite", StringComparison.OrdinalIgnoreCase))
            {
                // Configure EF Core with SQLite and strongly-typed ID support for the Test Module
                services.AddDbContext<APBA_PortManagementDbContext>((sp, opt) =>
                {
                    var conn = sp.GetRequiredService<DbConnection>();
                    opt.UseSqlite(conn)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
                });
            }
            else
            {
                var connectionString = Configuration.GetConnectionString("UserContext");
                var serverVersion = new MySqlServerVersion(new Version(8, 0, 39));

                // Configure EF Core with MySQL and strongly-typed ID support for the respective Program
                services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                    opt.UseMySql(connectionString, serverVersion)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());
            }
        }

        /// <summary>
        /// Registers core web API services such as Authorization and MVC controllers.
        /// </summary>
        /// <param name="services">The DI service collection used to register framework services.</param>
        private static void ConfigureAuthAndControllers(IServiceCollection services)
        {
            // Authentication with email in Authorization
            services.AddAuthentication(options =>
                {
                    options.DefaultScheme = AuthHandler.Scheme;
                    options.DefaultAuthenticateScheme = AuthHandler.Scheme;
                    options.DefaultChallengeScheme = AuthHandler.Scheme;
                })
                .AddScheme<AuthenticationSchemeOptions, AuthHandler>(AuthHandler.Scheme, null);
            
            // Register Authorization services
            services.AddAuthorization();

            // Roles via BD
            services.AddScoped<IClaimsTransformation, DbRolesClaimsTransformation>();
            
            // Register controllers (MVC endpoints)
            services.AddControllers()
                .AddJsonOptions(options =>
                {
                    // Makes property name matching case-insensitive
                    options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;

                    // Include private fields if needed
                    options.JsonSerializerOptions.IncludeFields = true;

                    // Optional: configure enums to be deserialized as strings for easier debugging
                    options.JsonSerializerOptions.Converters.Add(new System.Text.Json.Serialization.JsonStringEnumConverter());
                });

        }

        /// <summary>
        /// Adds and configures Swagger (OpenAPI) generation services.
        /// </summary>
        /// <param name="services">The DI service collection used to register Swagger services.</param>
        private static void ConfigureSwaggerGen(IServiceCollection services)
        {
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
        
        // Helpers: Pipeline

        /// <summary>
        /// Applies environment-specific middleware configuration.
        /// <para>
        /// In Development, enables the Developer Exception Page. In other environments, enables HSTS.
        /// </para>
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        /// <param name="env">The current hosting environment.</param>
        private static void ConfigureEnvironment(IApplicationBuilder app, IWebHostEnvironment env)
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
        }

        /// <summary>
        /// Configures core HTTP pipeline middleware required by the API.
        /// <para>
        /// Includes HTTPS redirection, routing, authorization, and Swagger JSON generation.
        /// </para>
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private static void ConfigureCoreMiddleware(IApplicationBuilder app)
        {
            // Core middleware configuration
            app.UseHttpsRedirection();
            app.UseRouting();

            // Enables the built-in authentication and authorization middleware
            app.UseAuthentication();
            app.UseAuthorization();

            // Generates the Swagger JSON specification dynamically at runtime
            app.UseSwagger();
        }

        /// <summary>
        /// Configures and serves the Swagger UI at the configured route prefix.
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private static void ConfigureSwaggerUi(IApplicationBuilder app)
        {
            app.UseSwaggerUI(options =>
            {
                // Defines where the Swagger JSON is located
                options.SwaggerEndpoint(SwaggerJsonUrl, $"{ApiTitle} {SwaggerVersion}");

                // Defines the URL path where the Swagger UI is served (e.g., /swagger)
                options.RoutePrefix = SwaggerRoutePrefix;

                // Sets the title shown in the browser tab
                options.DocumentTitle = $"Swagger UI - {ApiTitle}";
            });
        }

        /// <summary>
        /// Configures and serves the ReDoc UI at the configured route prefix.
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private static void ConfigureReDocUi(IApplicationBuilder app)
        {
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
        }

        /// <summary>
        /// Configures endpoint routing for controllers and the root redirection.
        /// <para>
        /// Redirects <c>"/"</c> to either Swagger or ReDoc based on <c>ApiDocs:DefaultUi</c>
        /// configuration (defaults to Swagger).
        /// </para>
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private void ConfigureEndpoints(IApplicationBuilder app)
        {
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
        }
    }
}