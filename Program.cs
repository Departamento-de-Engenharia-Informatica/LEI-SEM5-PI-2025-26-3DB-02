using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure;
using APBA_PortManagementAPI.Infrastructure.Vessels;
using APBA_PortManagementAPI.Infrastructure.VesselTypes;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Models;
using APBA_PortManagementAPI.Services;

var builder = WebApplication.CreateBuilder(args);

// 🔹 Add services to the container.
builder.Services.AddControllers();

// 🔹 Configura o DbContext
builder.Services.AddDbContext<APBA_PortManagementDbContext>(opt =>
    opt.UseInMemoryDatabase("APBA_PortManagementDB"));

// 🔹 Register repositories
builder.Services.AddScoped<IVesselRepository, VesselRepository>();
builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();

// 🔹 Register services
builder.Services.AddScoped<VesselService>();

// 🔹 Configura Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// 🔹 Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
