using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace UbiCan.Api.Tests;

public class AccountsTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Con los datos y el código correctos, la cuenta queda creada y la sesión muestra mi nombre")]
    public async Task Account_is_created_and_signed_in()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var data = SignUpData();
        data["email"] = "ana@example.com";

        var code = await server.RequestCode(client, data);
        var response = await Create(client, data, code);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Ana Flores", await SignedInName(client));
    }

    [Fact(DisplayName = "Se puede crear la cuenta sin email")]
    public async Task Email_is_optional()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var data = SignUpData();

        var response = await Create(client, data, await server.RequestCode(client, data));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Theory(DisplayName = "Si falta un dato obligatorio, no se envía el código e indica cuál falta")]
    [InlineData("idCard", "Falta el carnet")]
    [InlineData("fullName", "Falta el nombre completo")]
    [InlineData("phone", "Falta el celular")]
    [InlineData("password", "Falta la contraseña")]
    public async Task Missing_required_data_is_rejected(string field, string message)
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();

        foreach (var blank in new[] { null, "  " })
        {
            var data = SignUpData();
            data[field] = blank;
            var errors = await Errors(await client.PostAsJsonAsync("/api/accounts/code", data));
            Assert.Equal(new() { [field] = message }, errors);
        }

        Assert.Empty(server.SentCodes);
    }

    [Fact(DisplayName = "Una contraseña de 7 caracteres se rechaza y una de 8 se acepta")]
    public async Task Password_needs_eight_characters()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var data = SignUpData();

        data["password"] = "1234567";
        var errors = await Errors(await client.PostAsJsonAsync("/api/accounts/code", data));
        Assert.Equal(new() { ["password"] = "La contraseña debe tener al menos 8 caracteres" }, errors);

        data["password"] = "12345678";
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/accounts/code", data)).StatusCode);
    }

    [Theory(DisplayName = "Un carnet o celular con formato inválido se rechaza e indica cuál")]
    [InlineData("idCard", "1234")]
    [InlineData("idCard", "123456789")]
    [InlineData("idCard", "abcdefg")]
    [InlineData("phone", "7123456")]
    [InlineData("phone", "712345678")]
    [InlineData("phone", "41234567")]
    public async Task Invalid_format_is_rejected(string field, string value)
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var data = SignUpData();
        data[field] = value;

        var errors = await Errors(await server.CreateClient().PostAsJsonAsync("/api/accounts/code", data));

        Assert.Equal([field], errors.Keys);
        Assert.Empty(server.SentCodes);
    }

    [Fact(DisplayName = "Con un código incorrecto veo el motivo y la cuenta no se crea")]
    public async Task Wrong_code_is_rejected()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var code = await server.RequestCode(client, SignUpData());

        var errors = await Errors(await Create(client, SignUpData(), WrongCode(code)));

        Assert.Equal(new() { ["code"] = "El código no es correcto" }, errors);
        Assert.Null(await SignedInName(client));
        // El carnet y el celular siguen libres: la cuenta no existe.
        Assert.Equal(HttpStatusCode.Created, (await Create(client, SignUpData(), code)).StatusCode);
    }

    [Fact(DisplayName = "A los 10 minutos el código vence y veo el motivo")]
    public async Task Code_expires()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var code = await server.RequestCode(client, SignUpData());

        server.Advance(TimeSpan.FromMinutes(10));
        var errors = await Errors(await Create(client, SignUpData(), code));

        Assert.Equal(new() { ["code"] = "El código venció. Pide otro" }, errors);
    }

    [Fact(DisplayName = "A los 9 minutos el código todavía sirve")]
    public async Task Code_is_valid_before_expiring()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var code = await server.RequestCode(client, SignUpData());

        server.Advance(TimeSpan.FromMinutes(9));

        Assert.Equal(HttpStatusCode.Created, (await Create(client, SignUpData(), code)).StatusCode);
    }

    [Fact(DisplayName = "Después de 5 intentos fallidos, ni el código correcto sirve")]
    public async Task Too_many_attempts_block_the_code()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var code = await server.RequestCode(client, SignUpData());
        for (var i = 0; i < 5; i++)
            await Create(client, SignUpData(), WrongCode(code));

        var errors = await Errors(await Create(client, SignUpData(), code));

        Assert.Equal(new() { ["code"] = "Demasiados intentos. Pide otro código" }, errors);
    }

    [Fact(DisplayName = "Al pedir otro código, el nuevo sirve y el anterior deja de servir")]
    public async Task New_code_replaces_the_previous_one()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var first = await server.RequestCode(client, SignUpData());
        var second = await server.RequestCode(client, SignUpData());
        // Los códigos son al azar: una vez en un millón saldrían iguales.
        while (second == first) second = await server.RequestCode(client, SignUpData());

        Assert.Equal(["code"], (await Errors(await Create(client, SignUpData(), first))).Keys);
        Assert.Equal(HttpStatusCode.Created, (await Create(client, SignUpData(), second)).StatusCode);
    }


    [Fact(DisplayName = "Un carnet que ya tiene cuenta se rechaza, aunque esté escrito distinto")]
    public async Task Id_card_is_unique()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var other = server.CreateClient();
        var data = SignUpData();
        data["phone"] = "69876543";
        var code = await server.RequestCode(other, data);

        // Corregir el carnet no gasta el código, por más veces que haga falta.
        foreach (var sameIdCard in new[] { "1234567-1A", "1234567 1a", "12345671A", " 1234567-1a ", "1234567 - 1A", "1234567-1A" })
        {
            data["idCard"] = sameIdCard;
            var errors = await Errors(await Create(other, data, code));
            Assert.Equal(new() { ["idCard"] = "Este carnet ya tiene cuenta" }, errors);
        }

        data["idCard"] = "7654321";
        Assert.Equal(HttpStatusCode.Created, (await Create(other, data, code)).StatusCode);
    }

    [Fact(DisplayName = "Un celular que ya tiene cuenta se rechaza")]
    public async Task Phone_is_unique()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var other = server.CreateClient();
        var data = SignUpData();
        data["idCard"] = "7654321";
        data["phone"] = "7123-4567";

        var errors = await Errors(await Create(other, data, await server.RequestCode(other, data)));

        Assert.Equal(new() { ["phone"] = "Este celular ya tiene cuenta" }, errors);
    }

    [Fact(DisplayName = "No se avisa que un carnet o celular ya tiene cuenta sin el código correcto")]
    public async Task Existing_accounts_are_not_revealed_without_the_code()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());
        var stranger = server.CreateClient();

        var code = await server.RequestCode(stranger, SignUpData());
        var errors = await Errors(await Create(stranger, SignUpData(), WrongCode(code)));

        Assert.Equal(["code"], errors.Keys);
    }


    [Fact(DisplayName = "Ninguna respuesta del servidor incluye el carnet ni la contraseña")]
    public async Task Sensitive_data_is_never_returned()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var code = await server.RequestCode(client, SignUpData());

        HttpResponseMessage[] responses =
        [
            await client.PostAsJsonAsync("/api/accounts/code", SignUpData()),
            await Create(client, SignUpData(), WrongCode(code)),
            await Create(client, SignUpData(), server.SentCodes[^1]),
            await client.GetAsync("/api/session"),
        ];

        Assert.Equal([204, 400, 201, 200], responses.Select(r => (int)r.StatusCode));
        foreach (var response in responses)
        {
            var everything = response.Headers + await response.Content.ReadAsStringAsync();
            Assert.DoesNotContain("1234567", everything);
            Assert.DoesNotContain("perrito-feliz", everything);
        }
    }

    [Fact(DisplayName = "Sin sesión, el servidor no devuelve ningún usuario")]
    public async Task No_session_means_no_user()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await CreateAccount(server, SignUpData());

        Assert.Null(await SignedInName(server.CreateClient()));
    }


    // --- ayudas ---

    private static JsonObject SignUpData() => new()
    {
        ["idCard"] = "1234567-1A",
        ["fullName"] = "Ana Flores",
        ["phone"] = "71234567",
        ["password"] = "perrito-feliz",
    };

    private static Task<HttpResponseMessage> Create(HttpClient client, JsonObject data, string code)
    {
        var body = data.DeepClone().AsObject();
        body["code"] = code;
        return client.PostAsJsonAsync("/api/accounts", body);
    }

    private static async Task CreateAccount(SignUpServer server, JsonObject data)
    {
        var client = server.CreateClient();
        (await Create(client, data, await server.RequestCode(client, data))).EnsureSuccessStatusCode();
    }

    private static string WrongCode(string code) => code == "000000" ? "111111" : "000000";

    private static async Task<string?> SignedInName(HttpClient client)
    {
        var response = await client.GetAsync("/api/session");
        response.EnsureSuccessStatusCode();
        return response.StatusCode == HttpStatusCode.NoContent
            ? null
            : (await response.Content.ReadFromJsonAsync<JsonObject>())!["fullName"]!.GetValue<string>();
    }

    /// <summary>Los errores de una respuesta 400, por campo.</summary>
    private static async Task<Dictionary<string, string>> Errors(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        return body!["errors"]!.AsObject().ToDictionary(e => e.Key, e => e.Value![0]!.GetValue<string>());
    }
}
