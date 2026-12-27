using System.Security.Claims;
using Microsoft.EntityFrameworkCore;

namespace UbiCan.Api;

public record RegisterDogRequest(
    DogSize? Size, string? Color, string? Breed, DogSex? Sex, string? Collar, string? Description,
    string? Address, string? Zone, string? City);

public record DogListItem(
    Guid Id, DogSize Size, string Color, string? Breed, DogSex? Sex, string? Collar, string? Description,
    string Zone, string City);

public static class DogEndpoints
{
    public static void MapDogs(this WebApplication app)
    {
        app.MapPost("/api/dogs", Register);
        app.MapGet("/api/dogs", List);
    }

    private static async Task<IResult> Register(RegisterDogRequest request, ClaimsPrincipal user, UbiCanDb db)
    {
        if (await AccountEndpoints.FindSignedIn(user, db) is not { } account)
            return Results.Unauthorized();

        var errors = FindMissingData(request);
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        db.Dogs.Add(new Dog
        {
            Size = request.Size!.Value,
            Color = request.Color!,
            Breed = request.Breed,
            Sex = request.Sex,
            Collar = request.Collar,
            Description = request.Description,
            Sightings =
            [
                new Sighting
                {
                    AccountId = account.Id,
                    Address = request.Address,
                    Zone = request.Zone!,
                    City = request.City!,
                },
            ],
        });
        await db.SaveChangesAsync();
        return Results.Created();
    }

    private static Dictionary<string, string[]> FindMissingData(RegisterDogRequest request)
    {
        var errors = new Dictionary<string, string[]>();
        if (request.Size is null) errors["size"] = ["Falta el tamaño"];
        if (string.IsNullOrWhiteSpace(request.Color)) errors["color"] = ["Falta el color"];
        if (string.IsNullOrWhiteSpace(request.Zone)) errors["zone"] = ["Falta la zona"];
        if (string.IsNullOrWhiteSpace(request.City)) errors["city"] = ["Falta la ciudad"];
        return errors;
    }

    private static Task<List<DogListItem>> List(UbiCanDb db) =>
        db.Dogs
            .Select(dog => new { Dog = dog, Last = dog.Sightings.OrderByDescending(s => s.CreatedAt).First() })
            .OrderByDescending(x => x.Last.CreatedAt)
            .Select(x => new DogListItem(
                x.Dog.Id, x.Dog.Size, x.Dog.Color, x.Dog.Breed, x.Dog.Sex, x.Dog.Collar, x.Dog.Description,
                x.Last.Zone, x.Last.City))
            .ToListAsync();
}
