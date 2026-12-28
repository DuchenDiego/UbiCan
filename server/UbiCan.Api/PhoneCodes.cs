using System.Security.Cryptography;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace UbiCan.Api;

/// <summary>Los códigos que se envían al celular, tanto para crear la cuenta como para entrar.</summary>
public static class PhoneCodes
{
    /// <summary>Envía un código nuevo, que reemplaza al anterior de ese celular.</summary>
    public static async Task Issue(
        string phone, UbiCanDb db, ICodeSender sender, IPasswordHasher<object> hasher, TimeProvider clock)
    {
        var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6");
        var saved = await db.VerificationCodes.FindAsync(phone);
        if (saved is null)
            db.VerificationCodes.Add(saved = new VerificationCode { Phone = phone, CodeHash = "" });
        saved.CodeHash = hasher.HashPassword(saved, code);
        saved.ExpiresAt = clock.GetUtcNow().UtcDateTime + VerificationCode.Lifetime;
        saved.FailedAttempts = 0;
        await db.SaveChangesAsync();

        await sender.Send(phone, code);
    }

    /// <summary>Qué tiene de malo el código, o null si es correcto. Cada llamada cuenta como un intento.</summary>
    public static async Task<string?> FindError(
        string phone, string? code, UbiCanDb db, IPasswordHasher<object> hasher, TimeProvider clock)
    {
        if (string.IsNullOrWhiteSpace(code)) return "Falta el código";

        // El intento se cuenta antes de comparar, para que probar muchos códigos a la vez no salte el límite.
        var now = clock.GetUtcNow().UtcDateTime;
        var counted = await db.VerificationCodes
            .Where(c => c.Phone == phone && c.FailedAttempts < VerificationCode.MaxAttempts)
            .ExecuteUpdateAsync(set => set.SetProperty(c => c.FailedAttempts, c => c.FailedAttempts + 1));

        var saved = await db.VerificationCodes.AsNoTracking().SingleOrDefaultAsync(c => c.Phone == phone);
        if (saved is null) return "Pide un código para este celular";
        if (saved.ExpiresAt <= now) return "El código venció. Pide otro";
        if (counted == 0) return "Demasiados intentos. Pide otro código";
        return hasher.VerifyHashedPassword(saved, saved.CodeHash, code.Trim()) == PasswordVerificationResult.Failed
            ? "El código no es correcto"
            : null;
    }
}
