namespace UbiCan.Api;

public class Account
{
    public Guid Id { get; init; } = Guid.CreateVersion7();

    /// <summary>Dato sensible: solo para identificar a alguien si hay un abuso. No incluir en ninguna respuesta.</summary>
    public required string IdCard { get; init; }
    public required string FullName { get; init; }
    public required string Phone { get; init; }
    public string? Email { get; init; }
    public required string PasswordHash { get; init; }
    public required DateTime CreatedAt { get; init; }
}

/// <summary>El último código enviado a un celular. Pedir otro lo reemplaza.</summary>
public class VerificationCode
{
    public const int MaxAttempts = 5;
    public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(10);

    public required string Phone { get; init; }
    public required string CodeHash { get; set; }
    public DateTime ExpiresAt { get; set; }
    public int FailedAttempts { get; set; }
}

/// <summary>Los intentos seguidos de entrar con un celular, tenga cuenta o no. Entrar correctamente los borra.</summary>
public class SignInAttempts
{
    public const int Max = 5;
    public static readonly TimeSpan BlockTime = TimeSpan.FromMinutes(15);

    public required string Phone { get; init; }
    public int Count { get; set; }
    public DateTime LastAt { get; set; }
}
