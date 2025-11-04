using System.Data.Common;
using APBA_PortManagementAPI.Backend.Bootstrap;
using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.AuditLogg;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Services;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Service;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using APBA_PortManagementAPI.Backend.Infrastructure;
using APBA_PortManagementAPI.Backend.Infrastructure.AuditLogg;
using APBA_PortManagementAPI.Backend.Infrastructure.CargoManifests;
using APBA_PortManagementAPI.Backend.Infrastructure.Docks;
using APBA_PortManagementAPI.Backend.Infrastructure.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Infrastructure.Qualifications;
using APBA_PortManagementAPI.Backend.Infrastructure.Resources;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using APBA_PortManagementAPI.Backend.Infrastructure.ShippingAgent;
using APBA_PortManagementAPI.Backend.Infrastructure.StorageAreas;
using APBA_PortManagementAPI.Backend.Infrastructure.Vessels;
using APBA_PortManagementAPI.Backend.Infrastructure.VesselTypes;
using APBA_PortManagementAPI.Backend.Infrastructure.VesselVisits;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.AspNetCore.Authentication;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using AuthHandler = APBA_PortManagementAPI.Backend.Domain.Authentication.AuthHandler;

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
        /// Current hosting environment (Development, Staging, Production).
        /// Used to enable/disable dev-only features and env-specific behavior.
        /// </summary>
        private readonly IWebHostEnvironment _environment;

        /// <summary>
        /// Initializes a new instance of <see cref="Startup"/>.
        /// </summary>
        /// <param name="configuration">
        /// The application configuration root injected by the host. Typical sources include
        /// <c>appsettings.json</c>, environment variables, and user secrets.
        /// </param>
        /// <param name="environment">
        /// The hosting environment abstraction indicating the current environment name and content/web roots.
        /// Used by service registration and middleware to branch logic (e.g., Development vs Production).
        /// </param>
        public Startup(IConfiguration configuration, IWebHostEnvironment environment)
        {
            Configuration = configuration;
            _environment = environment;
        }

        /// <summary>
        /// Configures all services, dependencies, and documentation tools for the API.
        /// </summary>
        /// <param name="services">The dependency injection container where services are registered.</param>
        public void ConfigureServices(IServiceCollection services)
        {
            ConfigureDbContext(services);
            ConfigureMyServices(services);
            ConfigureAuthAndControllers(services, Configuration, _environment);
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

            // AuditLog services
            services.AddTransient<IAuditLogRepository, AuditLogRepository>();
            services.AddTransient<AuditLoggerService>();

            // Bootstrap
            services.AddScoped<BootstrapOrchestrator>();
            services.AddScoped<IDataBootstrapper, VesselTypeBootstrap>();
            services.AddScoped<IDataBootstrapper, VesselBootstrap>();
            services.AddScoped<IDataBootstrapper, DockBootstrap>();
            services.AddScoped<IDataBootstrapper, StorageAreaBootstrap>();
            services.AddScoped<IDataBootstrapper, ShippingAgentRepBootstrap>();
            services.AddScoped<IDataBootstrapper, VesselVisitsBootstrap>();
            services.AddScoped<IDataBootstrapper, QualificationBootstrap>();
            services.AddScoped<IDataBootstrapper, ResourceBootstrap>();
            services.AddScoped<IDataBootstrapper, OperationalStaffBootstrap>();
            services.AddScoped<IDataBootstrapper, RolesBootstrap>();
            services.AddScoped<IDataBootstrapper, ShippingAgentOrgBootstrap>();
        }

        // Helpers: Services

        /// <summary>
        /// Configures the <see cref="APBA_PortManagementDbContext"/> for runtime
        /// based on the selected EF Core provider strategy.
        ///
        /// The provider can be selected via the configuration key <c>EFCore:Provider</c>
        /// with one of the following values:
        /// <list type="bullet">
        ///   <item><c>Sqlite</c>: Forces SQLite (typically used for in-memory tests)</item>
        ///   <item><c>PostgreSql</c>: Forces PostgreSQL using <c>DefaultConnection</c></item>
        ///   <item><c>MySql</c>: Forces MySQL using <c>UserContext</c></item>
        ///   <item><c>Auto</c> (default): Tries PostgreSQL first; falls back to MySQL</item>
        /// </list>
        /// </summary>
        /// <remarks>
        /// <para>
        /// In "Auto" mode, this method performs a lightweight probe against the Azure PostgreSQL
        /// server specified in <c>DefaultConnection</c> (probing the administrative database 'postgres').
        /// If the probe succeeds, it configures Npgsql as the provider. 
        /// If it fails (or if the connection string is missing), it falls back to MySQL via <c>UserContext</c>.
        /// </para>
        /// <para>
        /// The method throws <see cref="InvalidOperationException"/> if no usable provider is detected,
        /// or if a required connection string is missing in the fallback scenario.
        /// </para>
        /// </remarks>
        /// <param name="services">The service collection to register the DbContext into.</param>
        /// <exception cref="InvalidOperationException">
        /// Thrown when no valid database provider or connection string is available.
        /// </exception>
        private void ConfigureDbContext(IServiceCollection services)
        {
            // Values: Auto (default), PostgreSql, MySql, Sqlite
            var provider = Configuration["EFCore:Provider"] ?? "Auto";

            if (string.Equals(provider, "Sqlite", StringComparison.OrdinalIgnoreCase))
            {
                // SQLite (tests) — unchanged
                services.AddDbContext<APBA_PortManagementDbContext>((sp, opt) =>
                {
                    var conn = sp.GetRequiredService<DbConnection>();
                    opt.UseSqlite(conn)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
                });
                return;
            }

            if (string.Equals(provider, "PostgreSql", StringComparison.OrdinalIgnoreCase))
            {
                // Force DEI PostgreSQL
                var cs = Configuration.GetConnectionString("DefaultConnection");
                services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                    opt.UseNpgsql(cs)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());
                return;
            }

            if (string.Equals(provider, "MySql", StringComparison.OrdinalIgnoreCase))
            {
                // Force MySQL
                var cs = Configuration.GetConnectionString("UserContext");
                var sv = new MySqlServerVersion(new Version(8, 0, 39));
                services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                    opt.UseMySql(cs, sv)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());
                return;
            }

            // ---- Auto: try DEI PostgreSQL first, then MySQL ----
            var deiCs = Configuration.GetConnectionString("DefaultConnection");
            var mysqlCs = Configuration.GetConnectionString("UserContext");

            if (!string.IsNullOrWhiteSpace(deiCs))
            {
                try
                {
                    Console.WriteLine("[EF][Runtime] Connecting to DEI PostgreSQL ...");
                    var csb = new Npgsql.NpgsqlConnectionStringBuilder(deiCs)
                    {
                        Timeout = 2,
                        CommandTimeout = 2,
                        Database = "postgres"
                    };

                    using var probe = new Npgsql.NpgsqlConnection(csb.ConnectionString);
                    probe.Open();
                    probe.Close();

                    Console.WriteLine("[EF][Runtime] DEI PostgreSQL connected.");
                    services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                        opt.UseNpgsql(deiCs)
                            .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());
                    return;
                }
                catch (Exception ex)
                {
                    Console.WriteLine(
                        $"[EF][Runtime][Info] DEI PostgreSQL connection failed: {ex.GetType().Name}: {ex.Message}");
                }
            }
            else
            {
                Console.WriteLine("[EF][Runtime][Info] 'DefaultConnection' not configured.");
            }

            // Fallback to MySQL
            if (string.IsNullOrWhiteSpace(mysqlCs))
                throw new InvalidOperationException(
                    "[EF][Runtime] PostgreSQL unavailable and MySQL is not configured.");

            var svMy = new MySqlServerVersion(new Version(8, 0, 39));
            Console.WriteLine("[EF][Runtime] Falling back to MySQL...");
            services.AddDbContext<APBA_PortManagementDbContext>(opt =>
                opt.UseMySql(mysqlCs, svMy)
                    .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>());
        }

        /// <summary>
        /// Registers and configures API authentication, authorization, and MVC controllers.
        /// </summary>
        /// <param name="services">The DI service collection used to register framework services.</param>
        /// <param name="config">
        /// Application configuration. Must contain <c>Google:ClientId</c> for validating Google ID tokens (OpenID Connect).
        /// </param>
        /// <param name="env">
        /// Hosting environment. In <c>Development</c>, a lightweight header-based dev handler is allowed for local testing.
        /// </param>
        /// <remarks>
        /// Authentication pipeline:
        /// <list type="number">
        ///   <item>
        ///     <description><b>AuthHandler (DEV only):</b> accepts <c>Authorization: &lt;email|username&gt;</c> for quick local testing.</description>
        ///   </item>
        ///   <item>
        ///     <description><b>GoogleJwt (JWT Bearer):</b> validates Google <i>ID tokens</i> sent as
        ///     <c>Authorization: Bearer &lt;id_token&gt;</c>. Issuer must be <c>https://accounts.google.com</c>
        ///     and audience must match <c>Google:ClientId</c> (optionally also the OAuth Playground client in DEV).</description>
        ///   </item>
        ///   <item>
        ///     <description><b>PolicyScheme "Smart":</b> selects the scheme per request:
        ///     if the header starts with <c>Bearer </c> → use GoogleJwt; otherwise use <c>AuthHandler</c> in Development,
        ///     or require GoogleJwt (401) in non-Development environments.</description>
        ///   </item>
        /// </list>
        /// After successful authentication, <see cref="DbRolesClaimsTransformation"/> enriches the principal with
        /// <see cref="System.Security.Claims.ClaimTypes.Role"/> claims from the <c>UserRoles</c> table,
        /// enabling <c>[Authorize(Roles = "...")]</c>.
        /// </remarks>
        private static void ConfigureAuthAndControllers(IServiceCollection services, IConfiguration config,
            IHostEnvironment env)
        {
            services.AddAuthentication()
                .AddScheme<AuthenticationSchemeOptions, AuthHandler>(AuthHandler.Scheme, null)
                .AddJwtBearer("GoogleJwt", options =>
                {
                    options.Authority = "https://accounts.google.com";
                    options.TokenValidationParameters = new TokenValidationParameters
                    {
                        ValidateIssuer = true,
                        ValidIssuer = "https://accounts.google.com",
                        ValidateAudience = true,
                        ValidAudiences =
                        [
                            config["Google:ClientId"],
                            "407408718192.apps.googleusercontent.com"
                        ],
                        NameClaimType = "email"
                    };
                });

            services.AddAuthentication(options =>
                {
                    options.DefaultScheme = "Smart";
                    options.DefaultChallengeScheme = "Smart";
                })
                .AddPolicyScheme("Smart", "Smart selector", policy =>
                {
                    policy.ForwardDefaultSelector = ctx =>
                    {
                        var auth = ctx.Request.Headers.Authorization.ToString();

                        if (!string.IsNullOrWhiteSpace(auth) &&
                            auth.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                            return "GoogleJwt";

                        return env.IsDevelopment() ? AuthHandler.Scheme : "GoogleJwt";
                    };
                });

            services.AddAuthorization();
            services.AddScoped<IClaimsTransformation, DbRolesClaimsTransformation>();

            services.AddControllers()
                .AddJsonOptions(options =>
                {
                    options.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
                    options.JsonSerializerOptions.IncludeFields = true;
                    options.JsonSerializerOptions.Converters.Add(
                        new System.Text.Json.Serialization.JsonStringEnumConverter());
                });
        }

        /// <summary>
        /// Adds and configures Swagger (OpenAPI) generation services.
        /// </summary>
        /// <param name="services">The DI service collection used to register Swagger services.</param>
        private static void ConfigureSwaggerGen(IServiceCollection services)
        {
            services.AddEndpointsApiExplorer();
            services.AddSwaggerGen(options =>
            {
                options.SwaggerDoc(SwaggerVersion, new OpenApiInfo
                {
                    Title = ApiTitle, Version = SwaggerVersion, Description = ApiDescription
                });

                // 1) Google Bearer
                options.AddSecurityDefinition("Login", new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.Http,
                    Scheme = "bearer",
                    BearerFormat = "JWT",
                    In = ParameterLocation.Header,
                    Name = "Authorization",
                    Description = "Paste 'Google ID Token' (JWT)"
                });

                // 2) Raw header for dev handler
                options.AddSecurityDefinition("Login (Dev)", new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.ApiKey,
                    In = ParameterLocation.Header,
                    Name = "Authorization",
                    Description = "Type your email or username"
                });

                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                            { Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Login" } },
                        Array.Empty<string>()
                    }
                });
                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                        {
                            Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Login (Dev)" }
                        },
                        Array.Empty<string>()
                    }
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