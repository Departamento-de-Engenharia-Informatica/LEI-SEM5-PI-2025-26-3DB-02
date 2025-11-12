using System.Data.Common;
using System.Text.Json.Serialization;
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
using APBA_PortManagementAPI.Backend.Planning.Adapters.Prolog;
using APBA_PortManagementAPI.Backend.Planning.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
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

        /// <summary>
        /// Configures all services, dependencies, and documentation tools for the API.
        /// </summary>
        /// <param name="services">The dependency injection container where services are registered.</param>
        public void ConfigureServices(IServiceCollection services)
        {
            ConfigureDbContext(services);
            ConfigureMyServices(services, Configuration);
            ConfigureAuthAndControllers(services, Configuration);
            ConfigureSwaggerGen(services, Configuration);
            ConfigureCors(services);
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
            ConfigureSwaggerUi(app, Configuration);
            ConfigureReDocUi(app);
            ConfigureEndpoints(app);
        }

        /// <summary>
        /// Registers domain-specific repositories and services in the dependency injection container.
        /// </summary>
        /// <param name="services">The dependency injection container used to register types.</param>
        /// <param name="configuration">Application configuration.</param>
        private static void ConfigureMyServices(IServiceCollection services, IConfiguration configuration)
        {
            // Unit of Work
            services.AddTransient<IUnitOfWork, UnitOfWork>();

            // Http Context Accessor
            services.AddHttpContextAccessor();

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
            
            // Prolog Scheduler Adapter (robust: supports env overrides & search)
            services.AddSingleton<IPrologSchedulerAdapter>(sp =>
            {
                var envSwipl = Environment.GetEnvironmentVariable("PROLOG_SWIPL");
                var swipl = !string.IsNullOrWhiteSpace(envSwipl)
                    ? envSwipl
                    : (OperatingSystem.IsWindows()
                        ? @"C:\Program Files\swipl\bin\swipl.exe"
                        : "swipl");

                var baseDir = AppContext.BaseDirectory; // bin/Debug/netX.Y/...
                string? prologDir = null;

                // 1) PROLOG_DIR env var tem prioridade
                var envPrologDir = Environment.GetEnvironmentVariable("PROLOG_DIR");
                if (!string.IsNullOrWhiteSpace(envPrologDir) &&
                    File.Exists(Path.Combine(envPrologDir, "run.pl")))
                {
                    prologDir = envPrologDir;
                }

                // 2) bin/Planning/Adapters/Prolog  (csproj dentro de Backend/)
                var dirA = Path.Combine(baseDir, "Planning", "Adapters", "Prolog");
                if (prologDir is null && File.Exists(Path.Combine(dirA, "run.pl")))
                    prologDir = dirA;

                // 3) bin/Backend/Planning/Adapters/Prolog  (csproj na raiz)
                var dirB = Path.Combine(baseDir, "Backend", "Planning", "Adapters", "Prolog");
                if (prologDir is null && File.Exists(Path.Combine(dirB, "run.pl")))
                    prologDir = dirB;

                // 4) Procura recursiva (com exclusões óbvias)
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
                        /* ignore */
                    }
                }

                Console.WriteLine($"[Planning] BaseDir:  {baseDir}");
                Console.WriteLine($"[Planning] SWI:      {swipl}");
                Console.WriteLine($"[Planning] PROLOG_DIR env: {envPrologDir}");

                if (prologDir is null)
                {
                    var msg =
                        "[Planning] run.pl not found in output.\n" +
                        "Hints:\n" +
                        " - Ensure the .csproj includes the correct <Content Include> (relative to the .csproj):\n" +
                        "     <Content Include=\"Planning/Adapters/Prolog/**/*.pl\">\n" +
                        "       <CopyToOutputDirectory>Always</CopyToOutputDirectory>\n" +
                        "     </Content>\n" +
                        " - After build, run:  Get-ChildItem -Recurse -Filter run.pl -Path .\\Backend\\bin\n" +
                        " - Or set PROLOG_DIR to the folder containing run.pl";
                    throw new InvalidOperationException(msg);
                }

                var runPl = Path.Combine(prologDir, "run.pl");
                Console.WriteLine($"[Planning] Prolog dir: {prologDir}");
                Console.WriteLine($"[Planning] run.pl:      {runPl}");

                return new PrologSchedulerAdapter(
                    swiplPath: swipl,
                    workingDir: prologDir,
                    entryFile: "run.pl",
                    goal: Environment.GetEnvironmentVariable("PROLOG_GOAL") ?? "schedule_algorithm"
                );
            });


            // Scheduling application service (depends on IPrologSchedulerAdapter)
            services.AddTransient<ISchedulingService, SchedulingService>();

            // User Services
            services.Configure<Auth0Options>(configuration.GetSection("OIDC"));
            services.AddHttpClient<IAuth0Provisioner, Auth0SignupProvisioner>();
            services.AddTransient<UserService>();
            services.AddTransient<IEmailSender, SmtpEmailSender>();
            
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
        /// Registers authentication, authorization, and MVC controllers for the API.
        /// </summary>
        /// <param name="services">The DI service collection used to register framework services.</param>
        /// <param name="config">Application configuration (appsettings.json, environment variables, etc.).</param>
        /// <remarks>
        /// <b>Authentication flow overview</b>
        /// <list type="number">
        ///   <item>
        ///     <description><b>Auth0 JWT Bearer:</b> Validates access tokens issued by Auth0.  
        ///     Tokens must be signed, not encrypted (JWS), and contain a matching <c>audience</c> claim.</description>
        ///   </item>
        ///   <item>
        ///     <description><b>DEV AuthHandler (Development only):</b>  
        ///     Allows <c>Authorization: test@example.com</c> or <c>Authorization: username</c> without JWT,
        ///     to speed up backend development without the UI.</description>
        ///   </item>
        ///   <item>
        ///     <description><b>Smart Policy Scheme:</b>  
        ///     If the request contains <c>Authorization: Bearer &lt;token&gt;</c> → use Auth0 JWT.  
        ///     Otherwise, in Development → use <c>AuthHandler</c>.  
        ///     In Production → return <c>401 Unauthorized</c>.</description>
        ///   </item>
        /// </list>
        ///
        /// <b>Post-authentication role enrichment:</b>
        /// <para>
        /// After authentication succeeds, <see cref="DbRolesClaimsTransformation"/> loads internal roles from the
        /// <c>UserRoles</c> table and appends them as <see cref="System.Security.Claims.ClaimTypes.Role"/> claims,
        /// enabling ASP.NET Core attributes like <c>[Authorize(Roles = "PortOfficer")]</c>.
        /// </para>
        /// </remarks>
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
                .AddJsonOptions(o =>
                {
                    o.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
                    o.JsonSerializerOptions.IncludeFields = true; // Mantém isto!
                    o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never; // Adiciona isto!
                    o.JsonSerializerOptions.Converters.Add(
                        new System.Text.Json.Serialization.JsonStringEnumConverter());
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

        /// <summary>
        /// Registers and configures Swagger (OpenAPI) generation, including OAuth2 integration for Auth0
        /// and a development-only header authentication option.
        /// </summary>
        /// <param name="services">The DI service collection.</param>
        /// <param name="config">Application configuration (appsettings, environment variables, etc.).</param>
        /// <remarks>
        /// This method configures:
        /// <list type="bullet">
        ///   <item><description><b>Auth0 OAuth2 (Authorization Code + PKCE):</b>  
        ///   Used by Swagger UI to authenticate against Auth0 and obtain an access token.</description></item>
        ///
        ///   <item><description><b>Development Header Login:</b>  
        ///   Allows calling secured endpoints in Development without OAuth by sending  
        ///   <c>Authorization: test@example.com</c>.</description></item>
        /// </list>
        /// </remarks>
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

        /// <summary>
        /// Configures CORS policy for the SPA front-end.
        /// </summary>
        /// <param name="services">The DI service collection.</param>
        private void ConfigureCors(IServiceCollection services)
        {
            var spaOrigins = Configuration.GetSection("Spa:Origins").Get<string[]>();

            services.AddCors(options =>
            {
                options.AddPolicy("SpaCors", p =>
                    p.WithOrigins(spaOrigins ?? [])
                        .AllowAnyHeader()
                        .AllowAnyMethod()
                        .AllowCredentials());
            });
        }

        // Helpers: Pipeline

        /// <summary>
        /// Applies environment-specific middleware configuration.
        /// <para>
        /// In Development, enable the Developer Exception Page. In other environments, enables HSTS.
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

            // CORS 
            app.UseCors("SpaCors");

            // Enables the built-in authentication and authorization middleware
            app.UseAuthentication();
            app.UseAuthorization();

            // Generates the Swagger JSON specification dynamically at runtime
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
                // Where the OpenAPI document lives
                options.SwaggerEndpoint(SwaggerJsonUrl, $"{ApiTitle} {SwaggerVersion}");
                // Serve the UI at /swagger
                options.RoutePrefix = SwaggerRoutePrefix;

                // Browser tab title
                options.DocumentTitle = $"Swagger UI - {ApiTitle}";

                // Optional second endpoint (kept for convenience)
                options.SwaggerEndpoint($"/swagger/{SwaggerVersion}/swagger.json", ApiTitle);

                // ---- OAuth2 (Auth0) ----
                // Swagger UI is a public client running in the browser:
                // Use Authorization Code + PKCE, no client secret.
                options.OAuthClientId(config["OIDC:ClientId"]!);
                options.OAuthUsePkce();
                options.OAuthAppName($"{ApiTitle} Swagger UI");
                options.OAuthScopeSeparator(" ");

                // Ensure we request an access token for our API (Auth0 requires 'audience')
                options.OAuthAdditionalQueryStringParams(new Dictionary<string, string>
                {
                    ["audience"] = config["OIDC:Audience"]!
                });

                // ---- UX niceties ----
                // Do not persist tokens in localStorage; fresh auth each reload.
                options.ConfigObject.AdditionalItems["persistAuthorization"] = false;
                // Show request duration in the UI
                options.DisplayRequestDuration();
                // Support direct linking to operations
                options.EnableDeepLinking();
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