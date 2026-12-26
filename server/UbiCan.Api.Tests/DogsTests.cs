using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;

namespace UbiCan.Api.Tests;

public class DogsTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Un perrito registrado con todos sus datos aparece en la lista con sus características, zona y ciudad")]
    public async Task Registered_dog_appears_in_the_list()
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var client = server.CreateClient();

        var response = await client.PostAsJsonAsync("/api/dogs", new
        {
            size = "medium",
            color = "Café con blanco",
            breed = "Mestizo",
            sex = "female",
            collar = "Rojo",
            description = "Cojea de una pata",
            address = "Av. Arce 2345",
            zone = "Sopocachi",
            city = "La Paz",
        });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var dog = Assert.Single(await GetDogs(client));
        Assert.Equal("medium", Text(dog, "size"));
        Assert.Equal("Café con blanco", Text(dog, "color"));
        Assert.Equal("Mestizo", Text(dog, "breed"));
        Assert.Equal("female", Text(dog, "sex"));
        Assert.Equal("Rojo", Text(dog, "collar"));
        Assert.Equal("Cojea de una pata", Text(dog, "description"));
        Assert.Equal("Sopocachi", Text(dog, "zone"));
        Assert.Equal("La Paz", Text(dog, "city"));
    }

    [Fact(DisplayName = "Se puede registrar solo con tamaño, color, zona y ciudad")]
    public async Task Only_required_data_is_enough()
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var client = server.CreateClient();

        var response = await client.PostAsJsonAsync("/api/dogs", RequiredData());

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal("Negro", Text(Assert.Single(await GetDogs(client)), "color"));
    }

    [Theory(DisplayName = "Si falta un dato obligatorio, el registro se rechaza e indica cuál falta")]
    [InlineData("size", null)]
    [InlineData("color", null)]
    [InlineData("zone", null)]
    [InlineData("city", null)]
    [InlineData("color", "  ")]
    [InlineData("zone", "  ")]
    [InlineData("city", "  ")]
    public async Task Missing_required_data_is_rejected(string field, string? value)
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var data = RequiredData();
        data[field] = value;

        var response = await server.CreateClient().PostAsJsonAsync("/api/dogs", data);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        Assert.Equal(field, Assert.Single(body!["errors"]!.AsObject()).Key);
    }

    [Fact(DisplayName = "Un registro rechazado no aparece en la lista")]
    public async Task Rejected_dog_is_not_listed()
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var data = RequiredData();
        data.Remove("zone");

        await client.PostAsJsonAsync("/api/dogs", data);

        Assert.Empty(await GetDogs(client));
    }

    [Fact(DisplayName = "La lista muestra primero el más reciente")]
    public async Task Most_recent_dog_goes_first()
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var client = server.CreateClient();

        foreach (var color in new[] { "Negro", "Blanco", "Café" })
            await client.PostAsJsonAsync("/api/dogs", RequiredData(color));

        Assert.Equal(["Café", "Blanco", "Negro"], (await GetDogs(client)).Select(dog => Text(dog, "color")));
    }

    [Fact(DisplayName = "La lista no incluye la dirección")]
    public async Task Address_is_not_exposed()
    {
        await using var server = PostgresFixture.StartServer(postgres.NewDatabase());
        var client = server.CreateClient();
        var data = RequiredData();
        data["address"] = "Calle Secreta 123";

        await client.PostAsJsonAsync("/api/dogs", data);

        var list = await client.GetStringAsync("/api/dogs");
        Assert.Contains("Equipetrol", list);
        Assert.DoesNotContain("Calle Secreta 123", list);
    }

    [Fact(DisplayName = "Los perritos siguen en la lista después de reiniciar el servidor")]
    public async Task Dogs_survive_a_restart()
    {
        var database = postgres.NewDatabase();
        await using (var server = PostgresFixture.StartServer(database))
            await server.CreateClient().PostAsJsonAsync("/api/dogs", RequiredData());

        await using var restarted = PostgresFixture.StartServer(database);

        Assert.Equal("Negro", Text(Assert.Single(await GetDogs(restarted.CreateClient())), "color"));
    }

    private static async Task<JsonObject[]> GetDogs(HttpClient client) =>
        (await client.GetFromJsonAsync<JsonObject[]>("/api/dogs"))!;

    private static string? Text(JsonObject dog, string field) => dog[field]?.GetValue<string>();

    private static JsonObject RequiredData(string color = "Negro") => new()
    {
        ["size"] = "small",
        ["color"] = color,
        ["zone"] = "Equipetrol",
        ["city"] = "Santa Cruz",
    };
}
