using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using static UbiCan.Api.Tests.AccountSteps;

namespace UbiCan.Api.Tests;

public class SignInTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Con mi celular y contraseña correctos, la sesión muestra mi nombre")]
    public async Task Right_phone_and_password_sign_in()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();

        var response = await SignIn(client, "7123-4567", "perrito-feliz");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Ana Flores", await SignedInName(client));
    }

    [Fact(DisplayName = "Una contraseña incorrecta y un celular sin cuenta reciben la misma respuesta, y no se inicia sesión")]
    public async Task Wrong_password_and_unknown_phone_look_the_same()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();

        var wrongPassword = await Errors(await SignIn(client, "71234567", "otra-contraseña"));
        var unknownPhone = await Errors(await SignIn(client, "69999999", "perrito-feliz"));

        Assert.Equal(new() { ["password"] = "El celular o la contraseña no son correctos" }, wrongPassword);
        Assert.Equal(wrongPassword, unknownPhone);
        Assert.Null(await SignedInName(client));
    }

    [Theory(DisplayName = "Si falta el celular o la contraseña, o el celular no es válido, indica cuál corregir")]
    [InlineData(null, "perrito-feliz", "phone", "Falta el celular")]
    [InlineData("  ", "perrito-feliz", "phone", "Falta el celular")]
    [InlineData("7123456", "perrito-feliz", "phone", "Escribe los 8 números del celular. Empieza con 6 o 7")]
    [InlineData("71234567", null, "password", "Falta la contraseña")]
    [InlineData("71234567", "", "password", "Falta la contraseña")]
    public async Task Missing_or_invalid_data_is_rejected(string? phone, string? password, string field, string message)
    {
        await using var server = new SignUpServer(postgres.NewDatabase());

        var errors = await Errors(await SignIn(server.CreateClient(), phone, password));

        Assert.Equal(new() { [field] = message }, errors);
    }

    [Fact(DisplayName = "Después de 5 fallos seguidos, ni la contraseña correcta sirve y se avisa que hay que esperar 15 minutos")]
    public async Task Five_failures_block_the_phone()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var other = SignUpData();
        other["idCard"] = "7654321";
        other["phone"] = "69876543";
        await CreateAccount(server, other);
        var client = server.CreateClient();

        await Fail(client, "71234567", times: 5);
        var errors = await Errors(await SignIn(client, "71234567", "perrito-feliz"));

        Assert.Equal(new() { ["password"] = TooManyFailures }, errors);
        Assert.Null(await SignedInName(client));
        Assert.Equal(HttpStatusCode.OK, (await SignIn(client, "69876543", "perrito-feliz")).StatusCode);
    }

    [Fact(DisplayName = "Un celular sin cuenta recibe el mismo aviso después de 5 fallos")]
    public async Task Unknown_phone_is_blocked_the_same_way()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();

        await Fail(client, "71234567", times: 5);
        var errors = await Errors(await SignIn(client, "71234567", "perrito-feliz"));

        Assert.Equal(new() { ["password"] = TooManyFailures }, errors);
    }

    [Fact(DisplayName = "A los 14 minutos sigo sin poder entrar y a los 15 sí, aunque haya insistido")]
    public async Task Block_ends_after_fifteen_minutes()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();
        await Fail(client, "71234567", times: 5);

        server.Advance(TimeSpan.FromMinutes(14));
        var errors = await Errors(await SignIn(client, "71234567", "perrito-feliz"));
        Assert.Equal(new() { ["password"] = TooManyFailures }, errors);

        server.Advance(TimeSpan.FromMinutes(1));
        Assert.Equal(HttpStatusCode.OK, (await SignIn(client, "71234567", "perrito-feliz")).StatusCode);
    }

    [Fact(DisplayName = "Entrar correctamente reinicia los intentos")]
    public async Task Signing_in_resets_the_failures()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();

        await Fail(client, "71234567", times: 4);
        Assert.Equal(HttpStatusCode.OK, (await SignIn(client, "71234567", "perrito-feliz")).StatusCode);
        await Fail(client, "71234567", times: 4);

        Assert.Equal(HttpStatusCode.OK, (await SignIn(client, "71234567", "perrito-feliz")).StatusCode);
    }

    [Fact(DisplayName = "Muchos intentos a la vez no saltan el límite de 5")]
    public async Task Simultaneous_attempts_respect_the_limit()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();

        var responses = await Task.WhenAll(
            Enumerable.Range(0, 20).Select(_ => SignIn(client, "71234567", "otra-contraseña")));

        var blocked = 0;
        foreach (var response in responses)
            if ((await Errors(response))["password"] == TooManyFailures) blocked++;
        Assert.Equal(15, blocked);
    }

    // --- ayudas ---

    private const string TooManyFailures = "Demasiados intentos. Hay que esperar 15 minutos para volver a intentar";

    private static async Task Fail(HttpClient client, string phone, int times)
    {
        for (var i = 0; i < times; i++)
            Assert.Equal(
                new() { ["password"] = "El celular o la contraseña no son correctos" },
                await Errors(await SignIn(client, phone, "otra-contraseña")));
    }

    private static Task<HttpResponseMessage> SignIn(HttpClient client, string? phone, string? password) =>
        client.PostAsJsonAsync("/api/session", new JsonObject { ["phone"] = phone, ["password"] = password });
}
