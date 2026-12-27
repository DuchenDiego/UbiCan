using System.Net;
using System.Net.Http.Json;
using static UbiCan.Api.Tests.AccountSteps;

namespace UbiCan.Api.Tests;

public class SignOutTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Al cerrar mi sesión, ya no estoy conectado ni puedo registrar perritos")]
    public async Task Signing_out_ends_the_session()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);

        var response = await client.DeleteAsync("/api/session");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Null(await SignedInName(client));
        var dog = new { size = "small", color = "Negro", zone = "Equipetrol", city = "Santa Cruz" };
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("/api/dogs", dog)).StatusCode);
    }

    [Fact(DisplayName = "Cerrar la sesión en un dispositivo no la cierra en otro")]
    public async Task Other_devices_stay_signed_in()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var phone = await SignedInClient(server);
        var computer = server.CreateClient();
        var data = new { phone = "71234567", password = "perrito-feliz" };
        (await computer.PostAsJsonAsync("/api/session", data)).EnsureSuccessStatusCode();

        await phone.DeleteAsync("/api/session");

        Assert.Null(await SignedInName(phone));
        Assert.Equal("Ana Flores", await SignedInName(computer));
    }
}
