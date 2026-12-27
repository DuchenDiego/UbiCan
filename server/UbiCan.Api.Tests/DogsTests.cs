using System.Net;
using System.Net.Http.Json;
using System.Text.Json.Nodes;
using Npgsql;
using static UbiCan.Api.Tests.AccountSteps;

namespace UbiCan.Api.Tests;

public class DogsTests(PostgresFixture postgres) : IClassFixture<PostgresFixture>
{
    [Fact(DisplayName = "Un perrito registrado con todos sus datos aparece en la lista con sus características, zona y ciudad")]
    public async Task Registered_dog_appears_in_the_list()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);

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
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);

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
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);
        var data = RequiredData();
        data[field] = value;

        var response = await client.PostAsJsonAsync("/api/dogs", data);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonObject>();
        Assert.Equal(field, Assert.Single(body!["errors"]!.AsObject()).Key);
    }

    [Fact(DisplayName = "Un registro rechazado no aparece en la lista")]
    public async Task Rejected_dog_is_not_listed()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);
        var data = RequiredData();
        data.Remove("zone");

        await client.PostAsJsonAsync("/api/dogs", data);

        Assert.Empty(await GetDogs(client));
    }

    [Fact(DisplayName = "La lista muestra primero el más reciente")]
    public async Task Most_recent_dog_goes_first()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);

        foreach (var color in new[] { "Negro", "Blanco", "Café" })
            await client.PostAsJsonAsync("/api/dogs", RequiredData(color));

        Assert.Equal(["Café", "Blanco", "Negro"], (await GetDogs(client)).Select(dog => Text(dog, "color")));
    }

    [Fact(DisplayName = "La lista no incluye la dirección")]
    public async Task Address_is_not_exposed()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = await SignedInClient(server);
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
        await using (var server = new SignUpServer(database))
        {
            var client = await SignedInClient(server);
            await client.PostAsJsonAsync("/api/dogs", RequiredData());
        }

        await using var restarted = new SignUpServer(database);

        Assert.Equal("Negro", Text(Assert.Single(await GetDogs(restarted.CreateClient())), "color"));
    }

    [Fact(DisplayName = "Sin sesión, el registro se rechaza y el perrito no aparece en la lista")]
    public async Task Registering_requires_a_session()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        var client = server.CreateClient();

        var response = await client.PostAsJsonAsync("/api/dogs", RequiredData());

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Empty(await GetDogs(client));
    }

    [Fact(DisplayName = "Con sesión, el perrito aparece en la lista y queda guardada la cuenta que lo registró")]
    public async Task Sighting_remembers_who_registered_it()
    {
        var database = postgres.NewDatabase();
        await using var server = new SignUpServer(database);
        var other = SignUpData();
        other["idCard"] = "7654321";
        other["phone"] = "69876543";
        await CreateAccount(server, other);
        var client = await SignedInClient(server);

        await client.PostAsJsonAsync("/api/dogs", RequiredData());

        Assert.Single(await GetDogs(client));
        // Quién registró no se muestra en ningún lado: solo se puede comprobar en la base de datos.
        await using var source = NpgsqlDataSource.Create(database);
        await using var query = source.CreateCommand("""
            SELECT a."Phone" FROM "Sightings" s JOIN "Accounts" a ON a."Id" = s."AccountId"
            """);
        Assert.Equal("71234567", await query.ExecuteScalarAsync());
    }

    [Fact(DisplayName = "Sin sesión se puede ver la lista, y no incluye quién registró cada perrito")]
    public async Task Anyone_can_see_the_list_but_not_who_registered()
    {
        await using var server = new SignUpServer(postgres.NewDatabase());
        await (await SignedInClient(server)).PostAsJsonAsync("/api/dogs", RequiredData());

        var dog = Assert.Single(await GetDogs(server.CreateClient()));

        Assert.Equal(
            ["breed", "city", "collar", "color", "description", "id", "sex", "size", "zone"],
            dog.Select(field => field.Key).Order());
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
