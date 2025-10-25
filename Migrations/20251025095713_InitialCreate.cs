using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace APBA_PortManagementAPI.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AuditLogs",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    VisitId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    OfficerId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Decision = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Timestamp = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AuditLogs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "BootstrapHistory",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    BootstrapperName = table.Column<string>(type: "text", nullable: false),
                    Profile = table.Column<string>(type: "text", nullable: false),
                    RanAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BootstrapHistory", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Docks",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    LengthM = table.Column<float>(type: "real", nullable: false),
                    DepthM = table.Column<float>(type: "real", nullable: false),
                    MaxDraftM = table.Column<float>(type: "real", nullable: false),
                    Terminal = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Berth = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Availability = table.Column<string>(type: "text", nullable: false),
                    Unavail_StartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Unavail_EndUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Unavail_Reason = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    Unavail_Kind = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Docks", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "OperationalStaffs",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    FirstName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    LastName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    PhoneNumber = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Email = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Active = table.Column<bool>(type: "boolean", nullable: false),
                    Availability = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OperationalStaffs", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Qualifications",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Description = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Qualifications", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "ShippingAgentOrgs",
                columns: table => new
                {
                    TaxNumber = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Street = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    City = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Country = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ShippingAgentOrgs", x => x.TaxNumber);
                });

            migrationBuilder.CreateTable(
                name: "ShippingAgentReps",
                columns: table => new
                {
                    CitizenId = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Nationality = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    ScalingRequestId = table.Column<string>(type: "text", nullable: false),
                    ScalingRequestDescription = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    ScalingRequestStatus = table.Column<string>(type: "text", nullable: false),
                    OrgTaxNumber = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ShippingAgentReps", x => x.CitizenId);
                });

            migrationBuilder.CreateTable(
                name: "StorageAreas",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Type = table.Column<string>(type: "text", nullable: false),
                    MaximumCapacity = table.Column<float>(type: "real", nullable: false),
                    CurrentOccupancy = table.Column<float>(type: "real", nullable: false),
                    ComplementaryInformation = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Terminal = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Berth = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StorageAreas", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "UserRoles",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    Username = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    RoleName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserRoles", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "VesselTypes",
                columns: table => new
                {
                    Id = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    Length = table.Column<float>(type: "real", nullable: false),
                    Width = table.Column<float>(type: "real", nullable: false),
                    Height = table.Column<float>(type: "real", nullable: false),
                    MaxCapacity = table.Column<float>(type: "real", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VesselTypes", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "VesselVisits",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    EtaUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EtdUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Justification = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    Status = table.Column<string>(type: "text", nullable: false),
                    AssignedDockId = table.Column<string>(type: "text", nullable: true),
                    RepresentativeId = table.Column<string>(type: "text", nullable: false),
                    VesselImo = table.Column<int>(type: "integer", nullable: false),
                    CrewInformation_CaptainName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    CrewInformation_CrewMembersNumber = table.Column<float>(type: "real", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_VesselVisits", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Resources",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Active = table.Column<bool>(type: "boolean", nullable: false),
                    AvailabilityType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    ResourceType = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Setup_Minutes = table.Column<int>(type: "integer", nullable: true),
                    Setup_Description = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    Cap_ContainersPerHour = table.Column<float>(type: "real", nullable: true),
                    Cap_ContainersPerTrip = table.Column<float>(type: "real", nullable: true),
                    Cap_AvgSpeedKmPerHour = table.Column<float>(type: "real", nullable: true),
                    Unavail_StartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Unavail_EndUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Unavail_Reason = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    DockId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Resources", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Resources_Docks_DockId",
                        column: x => x.DockId,
                        principalTable: "Docks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "OperationalStaffShifts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    StartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EndUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UntilUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Recurrence = table.Column<string>(type: "text", nullable: false),
                    StaffId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OperationalStaffShifts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OperationalStaffShifts_OperationalStaffs_StaffId",
                        column: x => x.StaffId,
                        principalTable: "OperationalStaffs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OperationalStaffUnavailability",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    StartUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    EndUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Reason = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: false),
                    Kind = table.Column<string>(type: "text", nullable: false),
                    StaffId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OperationalStaffUnavailability", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OperationalStaffUnavailability_OperationalStaffs_StaffId",
                        column: x => x.StaffId,
                        principalTable: "OperationalStaffs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "OperationalStaffQualifications",
                columns: table => new
                {
                    StaffId = table.Column<string>(type: "text", nullable: false),
                    QualificationId = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OperationalStaffQualifications", x => new { x.StaffId, x.QualificationId });
                    table.ForeignKey(
                        name: "FK_OperationalStaffQualifications_OperationalStaffs_StaffId",
                        column: x => x.StaffId,
                        principalTable: "OperationalStaffs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_OperationalStaffQualifications_Qualifications_Qualification~",
                        column: x => x.QualificationId,
                        principalTable: "Qualifications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "StorageAreaDock",
                columns: table => new
                {
                    DockId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    StorageAreaId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StorageAreaDock", x => new { x.DockId, x.StorageAreaId });
                    table.ForeignKey(
                        name: "FK_StorageAreaDock_Docks_DockId",
                        column: x => x.DockId,
                        principalTable: "Docks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_StorageAreaDock_StorageAreas_StorageAreaId",
                        column: x => x.StorageAreaId,
                        principalTable: "StorageAreas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "DockAllowedVesselTypes",
                columns: table => new
                {
                    DockId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    VesselTypeId = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DockAllowedVesselTypes", x => new { x.DockId, x.VesselTypeId });
                    table.ForeignKey(
                        name: "FK_DockAllowedVesselTypes_Docks_DockId",
                        column: x => x.DockId,
                        principalTable: "Docks",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_DockAllowedVesselTypes_VesselTypes_VesselTypeId",
                        column: x => x.VesselTypeId,
                        principalTable: "VesselTypes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Vessels",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    VesselTypeId = table.Column<string>(type: "character varying(200)", nullable: false),
                    Priority = table.Column<string>(type: "text", nullable: false),
                    Operator = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    ShippingAgentOrgId = table.Column<string>(type: "character varying(50)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vessels", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Vessels_ShippingAgentOrgs_ShippingAgentOrgId",
                        column: x => x.ShippingAgentOrgId,
                        principalTable: "ShippingAgentOrgs",
                        principalColumn: "TaxNumber",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Vessels_VesselTypes_VesselTypeId",
                        column: x => x.VesselTypeId,
                        principalTable: "VesselTypes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CargoManifests",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    VesselVisitId = table.Column<string>(type: "text", nullable: false),
                    Description = table.Column<string>(type: "text", nullable: false),
                    CargoType = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CargoManifests", x => new { x.VesselVisitId, x.Id });
                    table.ForeignKey(
                        name: "FK_CargoManifests_VesselVisits_VesselVisitId",
                        column: x => x.VesselVisitId,
                        principalTable: "VesselVisits",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "CrewMembers",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    VesselVisitId = table.Column<string>(type: "text", nullable: false),
                    Name_FirstName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Name_LastName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    Nationality = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CrewMembers", x => new { x.VesselVisitId, x.Id });
                    table.ForeignKey(
                        name: "FK_CrewMembers_VesselVisits_VesselVisitId",
                        column: x => x.VesselVisitId,
                        principalTable: "VesselVisits",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "SecurityOfficers",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    FirstName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    LastName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    VesselVisitId = table.Column<string>(type: "text", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SecurityOfficers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_SecurityOfficers_VesselVisits_VesselVisitId",
                        column: x => x.VesselVisitId,
                        principalTable: "VesselVisits",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "ResourceQualifications",
                columns: table => new
                {
                    ResourceId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    QualificationId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ResourceQualifications", x => new { x.ResourceId, x.QualificationId });
                    table.ForeignKey(
                        name: "FK_ResourceQualifications_Qualifications_QualificationId",
                        column: x => x.QualificationId,
                        principalTable: "Qualifications",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ResourceQualifications_Resources_ResourceId",
                        column: x => x.ResourceId,
                        principalTable: "Resources",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Containers",
                columns: table => new
                {
                    Id = table.Column<string>(type: "text", nullable: false),
                    VesselVisitId = table.Column<string>(type: "text", nullable: false),
                    CargoManifestId = table.Column<string>(type: "text", nullable: false),
                    Description = table.Column<string>(type: "text", nullable: true),
                    Space_Row = table.Column<float>(type: "real", nullable: false),
                    Space_Bay = table.Column<float>(type: "real", nullable: false),
                    Space_Tier = table.Column<float>(type: "real", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Containers", x => new { x.VesselVisitId, x.CargoManifestId, x.Id });
                    table.ForeignKey(
                        name: "FK_Containers_CargoManifests_VesselVisitId_CargoManifestId",
                        columns: x => new { x.VesselVisitId, x.CargoManifestId },
                        principalTable: "CargoManifests",
                        principalColumns: new[] { "VesselVisitId", "Id" },
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_OfficerId",
                table: "AuditLogs",
                column: "OfficerId");

            migrationBuilder.CreateIndex(
                name: "IX_AuditLogs_VisitId",
                table: "AuditLogs",
                column: "VisitId");

            migrationBuilder.CreateIndex(
                name: "IX_DockAllowedVesselTypes_VesselTypeId",
                table: "DockAllowedVesselTypes",
                column: "VesselTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_OperationalStaffQualifications_QualificationId",
                table: "OperationalStaffQualifications",
                column: "QualificationId");

            migrationBuilder.CreateIndex(
                name: "IX_OperationalStaffs_FirstName_LastName",
                table: "OperationalStaffs",
                columns: new[] { "FirstName", "LastName" });

            migrationBuilder.CreateIndex(
                name: "IX_OperationalStaffShifts_StaffId",
                table: "OperationalStaffShifts",
                column: "StaffId");

            migrationBuilder.CreateIndex(
                name: "IX_OperationalStaffUnavailability_StaffId",
                table: "OperationalStaffUnavailability",
                column: "StaffId");

            migrationBuilder.CreateIndex(
                name: "IX_Qualifications_Description",
                table: "Qualifications",
                column: "Description");

            migrationBuilder.CreateIndex(
                name: "IX_ResourceQualifications_QualificationId",
                table: "ResourceQualifications",
                column: "QualificationId");

            migrationBuilder.CreateIndex(
                name: "IX_Resources_Active",
                table: "Resources",
                column: "Active");

            migrationBuilder.CreateIndex(
                name: "IX_Resources_AvailabilityType",
                table: "Resources",
                column: "AvailabilityType");

            migrationBuilder.CreateIndex(
                name: "IX_Resources_DockId",
                table: "Resources",
                column: "DockId");

            migrationBuilder.CreateIndex(
                name: "IX_Resources_ResourceType",
                table: "Resources",
                column: "ResourceType");

            migrationBuilder.CreateIndex(
                name: "IX_SecurityOfficers_VesselVisitId",
                table: "SecurityOfficers",
                column: "VesselVisitId");

            migrationBuilder.CreateIndex(
                name: "IX_StorageAreaDock_StorageAreaId",
                table: "StorageAreaDock",
                column: "StorageAreaId");

            migrationBuilder.CreateIndex(
                name: "IX_Vessels_ShippingAgentOrgId",
                table: "Vessels",
                column: "ShippingAgentOrgId");

            migrationBuilder.CreateIndex(
                name: "IX_Vessels_VesselTypeId",
                table: "Vessels",
                column: "VesselTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_VesselTypes_Id",
                table: "VesselTypes",
                column: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AuditLogs");

            migrationBuilder.DropTable(
                name: "BootstrapHistory");

            migrationBuilder.DropTable(
                name: "Containers");

            migrationBuilder.DropTable(
                name: "CrewMembers");

            migrationBuilder.DropTable(
                name: "DockAllowedVesselTypes");

            migrationBuilder.DropTable(
                name: "OperationalStaffQualifications");

            migrationBuilder.DropTable(
                name: "OperationalStaffShifts");

            migrationBuilder.DropTable(
                name: "OperationalStaffUnavailability");

            migrationBuilder.DropTable(
                name: "ResourceQualifications");

            migrationBuilder.DropTable(
                name: "SecurityOfficers");

            migrationBuilder.DropTable(
                name: "ShippingAgentReps");

            migrationBuilder.DropTable(
                name: "StorageAreaDock");

            migrationBuilder.DropTable(
                name: "UserRoles");

            migrationBuilder.DropTable(
                name: "Vessels");

            migrationBuilder.DropTable(
                name: "CargoManifests");

            migrationBuilder.DropTable(
                name: "OperationalStaffs");

            migrationBuilder.DropTable(
                name: "Qualifications");

            migrationBuilder.DropTable(
                name: "Resources");

            migrationBuilder.DropTable(
                name: "StorageAreas");

            migrationBuilder.DropTable(
                name: "ShippingAgentOrgs");

            migrationBuilder.DropTable(
                name: "VesselTypes");

            migrationBuilder.DropTable(
                name: "VesselVisits");

            migrationBuilder.DropTable(
                name: "Docks");
        }
    }
}
