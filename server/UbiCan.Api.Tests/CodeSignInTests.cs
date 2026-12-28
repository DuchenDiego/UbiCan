using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using static UbiCan.Api.Tests.AccountSteps;

namespace UbiCan.Api.Tests;

public class CodeSignInTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Con el código correcto, la sesión muestra mi nombre")]
    public async Task Right_code_signs_in()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();

        var code = await RequestCode(server, client, "7123-4567");
        var response = await SignInWithCode(client, "71234567", code);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Ana Flores", await SignedInName(client));
    }

    [Fact(DisplayName = "Puedo entrar con un código aunque mi contraseña esté bloqueada, y después la contraseña vuelve a servir")]
    public async Task Code_works_while_the_password_is_blocked()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();
        for (var i = 0; i < 5; i++) await SignInWithPassword(client, "otra-contraseña");
        Assert.Equal(HttpStatusCode.BadRequest, (await SignInWithPassword(client, "perrito-feliz")).StatusCode);

        var code = await RequestCode(server, client, "71234567");
        Assert.Equal(HttpStatusCode.OK, (await SignInWithCode(client, "71234567", code)).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await SignInWithPassword(server.CreateClient(), "perrito-feliz")).StatusCode);
    }

    [Theory(DisplayName = "Un código incorrecto, vencido o con los 5 intentos agotados indica el motivo y no inicia sesión")]
    [InlineData(1, 0, false, "El código no es correcto")]
    [InlineData(0, 10, true, "El código venció. Pide otro")]
    [InlineData(5, 0, true, "Demasiados intentos. Pide otro código")]
    public async Task Bad_codes_are_rejected(int wrongAttempts, int minutes, bool tryRightCode, string message)
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var client = server.CreateClient();
        var code = await RequestCode(server, client, "71234567");

        HttpResponseMessage? response = null;
        for (var i = 0; i < wrongAttempts; i++) response = await SignInWithCode(client, "71234567", WrongCode(code));
        server.Advance(TimeSpan.FromMinutes(minutes));
        if (tryRightCode) response = await SignInWithCode(client, "71234567", code);

        Assert.Equal(new() { ["code"] = message }, await Errors(response!));
        Assert.Null(await SignedInName(client));
    }

    [Fact(DisplayName = "Un código ya usado no sirve para entrar otra vez")]
    public async Task Code_works_only_once()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var code = await RequestCode(server, server.CreateClient(), "71234567");
        Assert.Equal(HttpStatusCode.OK, (await SignInWithCode(server.CreateClient(), "71234567", code)).StatusCode);

        var client = server.CreateClient();
        var errors = await Errors(await SignInWithCode(client, "71234567", code));

        Assert.Equal(new() { ["code"] = "Pide un código para este celular" }, errors);
        Assert.Null(await SignedInName(client));
    }

    [Fact(DisplayName = "Un celular sin cuenta recibe la misma respuesta al pedir el código, y solo se avisa después del código correcto")]
    public async Task Missing_account_is_only_revealed_with_the_right_code()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();

        var code = await RequestCode(server, client, "69876543");
        var wrong = await Errors(await SignInWithCode(client, "69876543", WrongCode(code)));
        var right = await Errors(await SignInWithCode(client, "69876543", code));

        Assert.Equal(new() { ["code"] = "El código no es correcto" }, wrong);
        Assert.Equal(new() { ["phone"] = "Este celular todavía no tiene cuenta" }, right);
        Assert.Null(await SignedInName(client));
    }

    [Theory(DisplayName = "Si falta el celular o no es válido, no se envía el código e indica cómo corregirlo")]
    [InlineData(null, "Falta el celular")]
    [InlineData("  ", "Falta el celular")]
    [InlineData("7123456", "Escribe los 8 números del celular. Empieza con 6 o 7")]
    public async Task Invalid_phones_are_rejected(string? phone, string message)
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();

        var request = await Errors(await client.PostAsJsonAsync("/api/session/code", new { phone }));
        var signIn = await Errors(await SignInWithCode(client, phone, "123456"));

        Assert.Equal(new() { ["phone"] = message }, request);
        Assert.Equal(new() { ["phone"] = message }, signIn);
        Assert.Empty(server.SentCodes);
    }

    // --- ayudas ---

    private static async Task<string> RequestCode(SignUpServer server, HttpClient client, string phone)
    {
        var response = await client.PostAsJsonAsync("/api/session/code", new { phone });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        return server.SentCodes[^1];
    }

    private static Task<HttpResponseMessage> SignInWithCode(HttpClient client, string? phone, string? code) =>
        client.PostAsJsonAsync("/api/session/with-code", new { phone, code });

    private static Task<HttpResponseMessage> SignInWithPassword(HttpClient client, string password) =>
        client.PostAsJsonAsync("/api/session", new { phone = "71234567", password });
}
