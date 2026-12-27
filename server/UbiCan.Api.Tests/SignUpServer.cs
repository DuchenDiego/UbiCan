using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace UbiCan.Api.Tests;

/// <summary>El servidor con un reloj que se puede adelantar y los códigos a la vista en vez de enviados.</summary>
public sealed class SignUpServer : TimeProvider, ICodeSender, IAsyncDisposable
{
    private readonly WebApplicationFactory<Program> _factory;
    private TimeSpan _advanced;

    public SignUpServer(string database) =>
        _factory = PostgresFixture.StartServer(database).WithWebHostBuilder(host =>
            host.ConfigureTestServices(services => services
                .AddSingleton<TimeProvider>(this)
                .AddSingleton<ICodeSender>(this)));

    public List<string> SentCodes { get; } = [];

    /// <summary>Cada cliente es otra persona: tiene su propia sesión.</summary>
    public HttpClient CreateClient() => _factory.CreateClient();

    public async Task<string> RequestCode(HttpClient client, JsonObject data)
    {
        (await client.PostAsJsonAsync("/api/accounts/code", data)).EnsureSuccessStatusCode();
        return SentCodes[^1];
    }

    public void Advance(TimeSpan time) => _advanced += time;

    public override DateTimeOffset GetUtcNow() => base.GetUtcNow() + _advanced;

    Task ICodeSender.Send(string phone, string code)
    {
        SentCodes.Add(code);
        return Task.CompletedTask;
    }

    public ValueTask DisposeAsync() => _factory.DisposeAsync();
}
