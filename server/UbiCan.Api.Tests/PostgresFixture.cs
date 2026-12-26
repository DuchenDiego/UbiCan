using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;

namespace UbiCan.Api.Tests;

/// <summary>Un PostgreSQL real para toda la clase; cada test usa su propia base de datos.</summary>
public sealed class PostgresFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:18").Build();

    public Task InitializeAsync() => _postgres.StartAsync();

    public Task DisposeAsync() => _postgres.DisposeAsync().AsTask();

    public string NewDatabase() =>
        _postgres.GetConnectionString().Replace("Database=postgres", $"Database=test_{Guid.NewGuid():N}");

    public static WebApplicationFactory<Program> StartServer(string connectionString) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(host =>
            host.UseSetting("ConnectionStrings:Default", connectionString));
}
