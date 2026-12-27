namespace UbiCan.Api;

public enum DogSize { Small, Medium, Large }

public enum DogSex { Male, Female }

/// <summary>La ficha de un perrito. Dónde se lo vio está en sus avistamientos.</summary>
public class Dog
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
    public required DogSize Size { get; init; }
    public required string Color { get; init; }
    public string? Breed { get; init; }
    public DogSex? Sex { get; init; }
    public string? Collar { get; init; }
    public string? Description { get; init; }
    public List<Sighting> Sightings { get; init; } = [];
}

public class Sighting
{
    public Guid Id { get; init; } = Guid.CreateVersion7();
    public Guid DogId { get; init; }

    /// <summary>Quién lo registró. Solo para actuar ante un abuso: no incluir en ninguna respuesta.</summary>
    public required Guid AccountId { get; init; }
    public string? Address { get; init; }
    public required string Zone { get; init; }
    public required string City { get; init; }
    public DateTime CreatedAt { get; init; } = DateTime.UtcNow;
}
