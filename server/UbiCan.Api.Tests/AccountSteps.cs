using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace UbiCan.Api.Tests;

/// <summary>Pasos que comparten los tests de cuentas.</summary>
internal static class AccountSteps
{
    public static JsonObject SignUpData() => new()
    {
        ["idCard"] = "1234567-1A",
        ["fullName"] = "Ana Flores",
        ["phone"] = "71234567",
        ["password"] = "perrito-feliz",
    };

    public static Task<HttpResponseMessage> Create(HttpClient client, JsonObject data, string code)
    {
        var body = data.DeepClone().AsObject();
        body["code"] = code;
        return client.PostAsJsonAsync("/api/accounts", body);
    }

    public static async Task CreateAccount(SignUpServer server, JsonObject data)
    {
        var client = server.CreateClient();
        (await Create(client, data, await server.RequestCode(client, data))).EnsureSuccessStatusCode();
    }

    /// <summary>Alguien que acaba de crear su cuenta.</summary>
    public static async Task<HttpClient> SignedInClient(SignUpServer server)
    {
        var client = server.CreateClient();
        (await Create(client, SignUpData(), await server.RequestCode(client, SignUpData()))).EnsureSuccessStatusCode();
        return client;
    }

    public static string WrongCode(string code) => code == "000000" ? "111111" : "000000";

    public static async Task<string?> SignedInName(HttpClient client)
    {
        var response = await client.GetAsync("/api/session");
        response.EnsureSuccessStatusCode();
        return response.StatusCode == HttpStatusCode.NoContent
            ? null
            : (await response.Content.ReadFromJsonAsync<JsonObject>())!["fullName"]!.GetValue<string>();
    }

    /// <summary>Los errores de una respuesta 400, por campo.</summary>
    public static async Task<Dictionary<string, string>> Errors(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        return body!["errors"]!.AsObject().ToDictionary(e => e.Key, e => e.Value![0]!.GetValue<string>());
    }
}
