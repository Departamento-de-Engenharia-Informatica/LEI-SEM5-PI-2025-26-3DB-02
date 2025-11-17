using System;
using System.Collections.Generic;
using System.Data.Common;
using System.IO;
using System.Linq;
using System.Text.Json.Serialization;
using System.Threading.Tasks;
using APBA_PlanningAPI.Adapters;
using APBA_PlanningAPI.Services;
using APBA_PortManagementAPI.Backend.Bootstrap;
using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.AuditLogg;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Notifications;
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
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.ApplicationParts;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using AuthHandler = APBA_PortManagementAPI.Backend.Domain.Authentication.AuthHandler;

namespace APBA_PlanningAPI
{
    /// <summary>
    /// Configures the APBA Planning API application.
    /// <para>
    /// This startup class wires together:
    /// <list type="bullet">
    ///   <item><description>The shared EF Core <see cref="APBA_PortManagementDbContext"/> and provider selection.</description></item>
    ///   <item><description>Domain + infrastructure services reused from the Port Management backend.</description></item>
    ///   <item><description>Planning-specific services (Prolog adapter, scheduling service, etc.).</description></item>
    ///   <item><description>Authentication, authorization and role enrichment.</description></item>
    ///   <item><description>Swagger / ReDoc documentation and CORS for the SPA.</description></item>
    ///   <item><description>Filtering of MVC controllers so that only Planning controllers are exposed.</description></item>
    /// </list>
    /// </para>
    /// </summary>
    public class Startup
    {
        //  API documentation constants

        /// <summary>
        /// The OpenAPI version used for Swagger documentation.
        /// </summary>
        private const string SwaggerVersion = "v1";

        /// <summary>
        /// The title displayed on Swagger and ReDoc documentation UIs.
        /// </summary>
        private const string ApiTitle = "APBA Planning API";

        /// <summary>
        /// Short description displayed in Swagger and ReDoc.
        /// </summary>
        private const string ApiDescription = "API for planning & scheduling operations.";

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

        //  Configuration root

        /// <summary>
        /// Provides access to application configuration settings.
        /// </summary>
        private IConfiguration Configuration { get; }

        /// <summary>
        /// Initializes a new instance of <see cref="Startup"/>.
        /// </summary>
        /// <param name="configuration">
        /// The application configuration root injected by the host. Typical sources include
        /// <c>appsettings.json</c>, environment variables, and user secrets.
        /// </param>
        public Startup(IConfiguration configuration)
        {
            Configuration = configuration;
        }
        
        //  Service registration

        /// <summary>
        /// Configures all services, dependencies, and documentation tools for the Planning API.
        /// </summary>
        /// <param name="services">The dependency injection container where services are registered.</param>
        public void ConfigureServices(IServiceCollection services)
        {
            ConfigureDbContext(services);
            ConfigureBackendServices(services, Configuration);
            ConfigurePlanningServices(services);
            ConfigureAuthAndControllers(services, Configuration);
            ConfigureSwaggerGen(services, Configuration);
            ConfigureCors(services);
        }
        
        //  HTTP pipeline

        /// <summary>
        /// Configures the HTTP request pipeline and enables Swagger and ReDoc UIs.
        /// </summary>
        /// <param name="app">Application builder that defines middleware and routing.</param>
        /// <param name="env">Hosting environment (Development or Production).</param>
        public void Configure(IApplicationBuilder app, IWebHostEnvironment env)
        {
            ConfigureEnvironment(app, env);
            ConfigureCoreMiddleware(app);
            ConfigureSwaggerUi(app, Configuration);
            ConfigureReDocUi(app);
            ConfigureEndpoints(app);
        }

        //  Shared backend services (reused from Port Management API)

        /// <summary>
        /// Registers domain and infrastructure services from the main Port Management backend
        /// that are reused by the Planning API (repositories, domain services, bootstrap, etc.).
        /// </summary>
        /// <param name="services">The dependency injection container used to register types.</param>
        /// <param name="configuration">Application configuration.</param>
        private static void ConfigureBackendServices(IServiceCollection services, IConfiguration configuration)
        {
            // Unit of Work
            services.AddTransient<IUnitOfWork, UnitOfWork>();

            // Http Context Accessor (required by DbRolesClaimsTransformation and other services)
            services.AddHttpContextAccessor();

            // Vessel services
            services.AddTransient<IVesselRepository, VesselRepository>();
            services.AddTransient<VesselService>();

            // Vessel Type services
            services.AddTransient<IVesselTypeRepository, VesselTypeRepository>();
            services.AddTransient<VesselTypeService>();

            // Cargo Manifest services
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

            // User provisioning & email services (Auth0 + SMTP)
            services.Configure<Auth0Options>(configuration.GetSection("OIDC"));
            services.AddHttpClient<IAuth0Provisioner, Auth0SignupProvisioner>();
            services.AddTransient<UserService>();
            services.AddTransient<IEmailSender, SmtpEmailSender>();

            // Bootstrap components (available if Planning decides to run any seed/initialization logic)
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
        
        //  Planning-specific services

        /// <summary>
        /// Registers Planning-specific services such as the Prolog scheduler adapter and
        /// the high-level scheduling application service.
        /// </summary>
        /// <param name="services">The DI service collection.</param>
        private static void ConfigurePlanningServices(IServiceCollection services)
        {
            // Prolog Scheduler Adapter (robust: supports env overrides & filesystem search)
            services.AddSingleton<IPrologSchedulerAdapter>(_ =>
            {
                // SWI-Prolog executable path
                var envSwipl = Environment.GetEnvironmentVariable("PROLOG_SWIPL");
                var swipl = !string.IsNullOrWhiteSpace(envSwipl)
                    ? envSwipl
                    : (OperatingSystem.IsWindows()
                        ? @"C:\Program Files\swipl\bin\swipl.exe"
                        : "swipl");

                var baseDir = AppContext.BaseDirectory; // bin/Debug/netX.Y/...
                string? prologDir = null;

                // 1) PROLOG_DIR environment variable takes precedence
                var envPrologDir = Environment.GetEnvironmentVariable("PROLOG_DIR");
                if (!string.IsNullOrWhiteSpace(envPrologDir) &&
                    File.Exists(Path.Combine(envPrologDir, "run.pl")))
                {
                    prologDir = envPrologDir;
                }

                // 2) Look for ./Prolog/run.pl under the output directory
                var dirA = Path.Combine(baseDir, "Prolog");
                if (prologDir is null && File.Exists(Path.Combine(dirA, "run.pl")))
                    prologDir = dirA;

                // 3) Second fallback (kept symmetrical, could be removed)
                var dirB = Path.Combine(baseDir, "Prolog");
                if (prologDir is null && File.Exists(Path.Combine(dirB, "run.pl")))
                    prologDir = dirB;

                // 4) Recursive search with some folders excluded (node_modules, runtimes, etc.)
                if (prologDir is null)
                {
                    try
                    {
                        var hit = Directory
                            .EnumerateFiles(baseDir, "run.pl", SearchOption.AllDirectories)
                            .FirstOrDefault(p =>
                            {
                                var n = p.Replace('\\', '/');
                                return !n.Contains("/node_modules/") &&
                                       !n.Contains("/wwwroot/") &&
                                       !n.Contains("/runtimes/");
                            });

                        if (hit is not null)
                            prologDir = Path.GetDirectoryName(hit);
                    }
                    catch
                    {
                        // Intentionally ignored: best-effort search only
                    }
                }

                Console.WriteLine($"[Planning] BaseDir:        {baseDir}");
                Console.WriteLine($"[Planning] SWI executable: {swipl}");
                Console.WriteLine($"[Planning] PROLOG_DIR env: {envPrologDir}");

                if (prologDir is null)
                {
                    var msg =
                        "[Planning] run.pl not found in output.\n" +
                        "Hints:\n" +
                        " - Ensure the .csproj includes the correct <Content Include> (relative to the .csproj):\n" +
                        "     <Content Include=\"Prolog/**/*.pl\">\n" +
                        "       <CopyToOutputDirectory>Always</CopyToOutputDirectory>\n" +
                        "     </Content>\n" +
                        " - After build, run:  Get-ChildItem -Recurse -Filter run.pl -Path .\\Backend\\bin\n" +
                        " - Or set PROLOG_DIR to the folder containing run.pl";
                    throw new InvalidOperationException(msg);
                }

                var runPl = Path.Combine(prologDir, "run.pl");
                Console.WriteLine($"[Planning] Prolog dir: {prologDir}");
                Console.WriteLine($"[Planning] run.pl:     {runPl}");

                return new PrologSchedulerAdapter(
                    swiplPath: swipl,
                    workingDir: prologDir,
                    entryFile: "run.pl",
                    algorithm: Environment.GetEnvironmentVariable("PROLOG_GOAL") ?? "schedule_algorithm"
                );
            });

            // High-level scheduling application service
            services.AddTransient<ISchedulingService, SchedulingService>();
        }
        
        //  EF Core DbContext configuration

        /// <summary>
        /// Configures the shared <see cref="APBA_PortManagementDbContext"/> for runtime
        /// based on the selected EF Core provider strategy.
        /// <list type="bullet">
        ///   <item><description><c>Sqlite</c>: Uses SQLite (typically for tests).</description></item>
        ///   <item><description><c>PostgreSql</c>: Uses Npgsql with <c>DefaultConnection</c>.</description></item>
        ///   <item><description><c>MySql</c>: Uses Pomelo MySQL with <c>UserContext</c>.</description></item>
        ///   <item><description><c>Auto</c> (default): Probes DEI PostgreSQL, falls back to MySQL.</description></item>
        /// </list>
        /// </summary>
        /// <param name="services">The service collection to register the DbContext into.</param>
        /// <exception cref="InvalidOperationException">
        /// Thrown when no valid database provider or connection string is available.
        /// </exception>
        private void ConfigureDbContext(IServiceCollection services)
        {
            var provider = Configuration["EFCore:Provider"] ?? "Auto";

            if (string.Equals(provider, "Sqlite", StringComparison.OrdinalIgnoreCase))
            {
                // SQLite (tests)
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
        
        //  Authentication + Controllers

        /// <summary>
        /// Registers authentication, authorization, MVC controllers and filters out
        /// controllers from the main Port Management assembly so that only Planning
        /// controllers are exposed in this API.
        /// </summary>
        /// <param name="services">The DI service collection used to register framework services.</param>
        /// <param name="config">Application configuration (appsettings.json, environment variables, etc.).</param>
        private static void ConfigureAuthAndControllers(IServiceCollection services, IConfiguration config)
        {
            // 1) Configure JWT Bearer authentication for Auth0
            services.AddAuthentication(options =>
                {
                    options.DefaultScheme = "Smart";
                    options.DefaultChallengeScheme = "Smart";
                })
                .AddJwtBearer(JwtBearerDefaults.AuthenticationScheme, options =>
                {
                    options.Authority = config["OIDC:Authority"]!;
                    options.Audience = config["OIDC:Audience"]!;
                    options.TokenValidationParameters = new TokenValidationParameters
                    {
                        NameClaimType = "name",
                        ValidateIssuer = true,
                        ValidateAudience = true,
                        ClockSkew = TimeSpan.FromSeconds(60)
                    };
                    options.Events = new JwtBearerEvents
                    {
                        OnChallenge = async context =>
                        {
                            if (context.HttpContext.Items.TryGetValue(DbRolesClaimsTransformation.InactiveUserKey,
                                    out var msg))
                            {
                                context.HandleResponse();
                                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                                context.Response.ContentType = "application/json";
                                await context.Response.WriteAsync($$"""
                                                                    {"title":"Inactive","status":403,"detail":"{{msg}}"}
                                                                    """);
                                return;
                            }

                            context.HandleResponse();
                            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
                            context.Response.ContentType = "application/json";
                            await context.Response.WriteAsync("""
                                                              {"title":"Unauthorized","status":401,"detail":"Authentication is required to access this resource."}
                                                              """);
                        },
                        OnForbidden = async context =>
                        {
                            var detail =
                                context.HttpContext.Items.TryGetValue(DbRolesClaimsTransformation.InactiveUserKey,
                                    out var msg)
                                    ? msg?.ToString()
                                    : "You do not have permission to perform this action.";
                            context.Response.StatusCode = StatusCodes.Status403Forbidden;
                            context.Response.ContentType = "application/json";
                            await context.Response.WriteAsync($$"""
                                                                {"title":"Forbidden","status":403,"detail":"{{detail}}"}
                                                                """);
                        }
                    };
                });

            // 2) DEV-only authentication (no JWT required)
            services.AddAuthentication()
                .AddScheme<AuthenticationSchemeOptions, AuthHandler>(AuthHandler.Scheme, _ => { });

            // 3) "Smart" policy scheme selects the correct handler per request
            services.AddAuthentication()
                .AddPolicyScheme("Smart", "Smart Auth Selector", policy =>
                {
                    policy.ForwardDefaultSelector = ctx =>
                        IsBearerToken(ctx)
                            ? JwtBearerDefaults.AuthenticationScheme
                            : AuthHandler.Scheme;
                });

            // 4) Append DB role claims after authentication succeeds
            services.AddScoped<IClaimsTransformation, DbRolesClaimsTransformation>();

            // 5) Authorization + MVC + JSON config
            services.AddAuthorization();
            services.AddControllers()
                .ConfigureApplicationPartManager(apm =>
                {
                    // Remove Port Management API controllers so only Planning controllers are exposed
                    var backendAssemblyName = typeof(APBA_PortManagementAPI.Startup)
                        .Assembly
                        .GetName()
                        .Name;

                    var toRemove = apm.ApplicationParts
                        .Where(p => p.Name == backendAssemblyName)
                        .ToList();

                    foreach (var part in toRemove)
                    {
                        apm.ApplicationParts.Remove(part);
                    }

                    // Ensure Planning assembly is present as an application part
                    var planningAssembly = typeof(Startup).Assembly;
                    var planningName = planningAssembly.GetName().Name;

                    if (apm.ApplicationParts.All(p => p.Name != planningName))
                    {
                        apm.ApplicationParts.Add(new AssemblyPart(planningAssembly));
                    }
                })
                .AddJsonOptions(o =>
                {
                    o.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
                    o.JsonSerializerOptions.IncludeFields = true;
                    o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never;
                    o.JsonSerializerOptions.Converters.Add(
                        new JsonStringEnumConverter());
                });
        }

        /// <summary>
        /// Returns <c>true</c> if the request contains an Authorization header starting with "Bearer ".
        /// </summary>
        private static bool IsBearerToken(HttpContext ctx)
        {
            var header = ctx.Request.Headers.Authorization.ToString();
            return !string.IsNullOrWhiteSpace(header) &&
                   header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase);
        }
        
        //  Swagger / OpenAPI

        /// <summary>
        /// Registers and configures Swagger (OpenAPI) generation for the Planning API,
        /// including Auth0 OAuth2 security definition.
        /// </summary>
        /// <param name="services">The DI service collection.</param>
        /// <param name="config">Application configuration.</param>
        private static void ConfigureSwaggerGen(IServiceCollection services, IConfiguration config)
        {
            services.AddEndpointsApiExplorer();
            services.AddSwaggerGen(options =>
            {
                // 1) OpenAPI metadata
                options.SwaggerDoc(SwaggerVersion, new OpenApiInfo
                {
                    Title = ApiTitle,
                    Version = SwaggerVersion,
                    Description = ApiDescription
                });

                // 2) Auth0 OAuth2 definition (Authorization Code + PKCE)
                options.AddSecurityDefinition("Auth0", new OpenApiSecurityScheme
                {
                    Type = SecuritySchemeType.OAuth2,
                    Description = "Auth0 (OAuth2/OpenID - Authorization Code Flow with PKCE)",
                    Flows = new OpenApiOAuthFlows
                    {
                        AuthorizationCode = new OpenApiOAuthFlow
                        {
                            AuthorizationUrl = new Uri($"{config["OIDC:Authority"]}/authorize"),
                            TokenUrl = new Uri($"{config["OIDC:Authority"]}/oauth/token"),
                            Scopes = new Dictionary<string, string>
                            {
                                { "openid", "OpenID Connect" },
                                { "profile", "User profile information" },
                                { "email", "User email address" },
                                { "api.read", "Read access to APBA API" },
                                { "api.write", "Write access to APBA API" }
                            }
                        }
                    }
                });

                // Require Auth0 on all endpoints (unless overridden)
                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                        {
                            Reference = new OpenApiReference
                            {
                                Type = ReferenceType.SecurityScheme,
                                Id = "Auth0"
                            }
                        },
                        ["openid", "profile", "email", "api.read", "api.write"]
                    }
                });

                // 3) Development-only auth: raw "Authorization" header
                options.AddSecurityDefinition("Development - Login", new OpenApiSecurityScheme
                {
                    Name = "Authorization",
                    In = ParameterLocation.Header,
                    Type = SecuritySchemeType.ApiKey,
                    Description =
                        "Insert email/username directly."
                });

                options.AddSecurityRequirement(new OpenApiSecurityRequirement
                {
                    {
                        new OpenApiSecurityScheme
                        {
                            Reference = new OpenApiReference
                            {
                                Type = ReferenceType.SecurityScheme,
                                Id = "Development - Login"
                            }
                        },
                        Array.Empty<string>()
                    }
                });
            });
        }

        //  CORS configuration

        /// <summary>
        /// Configures CORS policy for the SPA front-end that consumes the Planning API.
        /// </summary>
        /// <param name="services">The DI service collection.</param>
        private void ConfigureCors(IServiceCollection services)
        {
            var spaOrigins = Configuration.GetSection("Spa:Origins").Get<string[]>();

            services.AddCors(options =>
            {
                options.AddPolicy("SpaCors", p =>
                    p.WithOrigins(spaOrigins ?? Array.Empty<string>())
                        .AllowAnyHeader()
                        .AllowAnyMethod()
                        .AllowCredentials());
            });
        }
        
        //  HTTP pipeline helpers

        /// <summary>
        /// Applies environment-specific middleware configuration.
        /// In Development, enables the Developer Exception Page; in other environments, enables HSTS.
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        /// <param name="env">The current hosting environment.</param>
        private static void ConfigureEnvironment(IApplicationBuilder app, IWebHostEnvironment env)
        {
            if (env.IsDevelopment())
                app.UseDeveloperExceptionPage();
            else
                app.UseHsts();
        }

        /// <summary>
        /// Configures core HTTP pipeline middleware required by the Planning API.
        /// Includes HTTPS redirection, routing, CORS, authentication, authorization and Swagger JSON.
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private static void ConfigureCoreMiddleware(IApplicationBuilder app)
        {
            app.UseHttpsRedirection();
            app.UseRouting();
            app.UseCors("SpaCors");
            app.UseAuthentication();
            app.UseAuthorization();
            app.UseSwagger();
        }

        /// <summary>
        /// Configures and serves the Swagger UI at the configured route prefix.
        /// </summary>
        /// <param name="app">The application builder.</param>
        /// <param name="config">Application configuration.</param>
        private static void ConfigureSwaggerUi(IApplicationBuilder app, IConfiguration config)
        {
            app.UseSwaggerUI(options =>
            {
                options.SwaggerEndpoint(SwaggerJsonUrl, $"{ApiTitle} {SwaggerVersion}");
                options.RoutePrefix = SwaggerRoutePrefix;

                options.OAuthClientId(config["OIDC:ClientId"]!);
                options.OAuthUsePkce();
                options.OAuthAppName($"{ApiTitle} Swagger UI");
                options.OAuthAdditionalQueryStringParams(new Dictionary<string, string>
                {
                    ["audience"] = config["OIDC:Audience"]!
                });
            });
        }

        /// <summary>
        /// Configures and serves the ReDoc UI at the configured route prefix.
        /// </summary>
        /// <param name="app">The application builder used to compose the middleware pipeline.</param>
        private static void ConfigureReDocUi(IApplicationBuilder app)
        {
            app.UseReDoc(options =>
            {
                options.SpecUrl(SwaggerJsonUrl);
                options.RoutePrefix = ReDocRoutePrefix;
                options.DocumentTitle = $"ReDoc - {ApiTitle}";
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
            var defaultUi = Configuration["ApiDocs:DefaultUi"] ?? "swagger";

            var rootTarget = defaultUi.Equals("docs", StringComparison.OrdinalIgnoreCase)
                ? $"/{ReDocRoutePrefix}"
                : $"/{SwaggerRoutePrefix}";

            app.UseEndpoints(endpoints =>
            {
                endpoints.MapControllers();

                endpoints.MapGet("/", ctx =>
                {
                    ctx.Response.Redirect(rootTarget);
                    return Task.CompletedTask;
                });
            });
        }
    }
}