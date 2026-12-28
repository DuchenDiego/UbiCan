using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace UbiCan.Api;

/// <summary>Los datos del registro. Se envían dos veces: al pedir el código y, con él, al crear la cuenta.</summary>
public record SignUpRequest(
    string? IdCard, string? FullName, string? Phone, string? Password, string? Email, string? Code);

public record SignInRequest(string? Phone, string? Password);

public record SignInCodeRequest(string? Phone, string? Code);

/// <summary>Lo único que se devuelve de una cuenta: nunca el carnet.</summary>
public record SessionUser(string FullName);

public static partial class AccountEndpoints
{
    public static void MapAccounts(this WebApplication app)
    {
        app.MapPost("/api/accounts/code", SendCode);
        app.MapPost("/api/accounts", Create);
        app.MapGet("/api/session", GetSession);
        app.MapPost("/api/session", OpenSession);
        app.MapDelete("/api/session", CloseSession);
        app.MapPost("/api/session/code", SendSignInCode);
        app.MapPost("/api/session/with-code", OpenSessionWithCode);
    }

    private static async Task<IResult> SendCode(
        SignUpRequest request, UbiCanDb db, ICodeSender sender, IPasswordHasher<object> hasher, TimeProvider clock)
    {
        var errors = FindErrors(request);
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        await IssueCode(NormalizePhone(request.Phone)!, db, sender, hasher, clock);
        return Results.NoContent();
    }

    private static async Task IssueCode(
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

    private static async Task<IResult> Create(
        SignUpRequest request, UbiCanDb db, IPasswordHasher<object> hasher, TimeProvider clock, HttpContext http)
    {
        var errors = FindErrors(request);
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        var phone = NormalizePhone(request.Phone)!;
        var idCard = NormalizeIdCard(request.IdCard)!;

        if (await FindCodeError(phone, request.Code, db, hasher, clock) is { } codeError)
            return Error("code", codeError);

        // Solo se avisa con el código correcto: si no, cualquiera podría averiguar quién usa UbiCan.
        var taken = await db.Accounts.AnyAsync(a => a.Phone == phone) ? ("phone", "Este celular ya tiene cuenta")
            : await db.Accounts.AnyAsync(a => a.IdCard == idCard) ? ("idCard", "Este carnet ya tiene cuenta")
            : default((string Field, string Message)?);
        if (taken is { } error)
        {
            await db.VerificationCodes.Where(c => c.Phone == phone)
                .ExecuteUpdateAsync(set => set.SetProperty(c => c.FailedAttempts, 0));
            return Error(error.Field, error.Message);
        }

        var account = new Account
        {
            IdCard = idCard,
            FullName = request.FullName!.Trim(),
            Phone = phone,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            PasswordHash = hasher.HashPassword(request, request.Password!),
            CreatedAt = clock.GetUtcNow().UtcDateTime,
        };
        db.Accounts.Add(account);
        await db.SaveChangesAsync();
        await db.VerificationCodes.Where(code => code.Phone == phone).ExecuteDeleteAsync();

        await SignIn(http, account);
        return Results.Created((string?)null, new SessionUser(account.FullName));
    }

    private static async Task<IResult> OpenSession(
        SignInRequest request, UbiCanDb db, IPasswordHasher<object> hasher, TimeProvider clock, HttpContext http)
    {
        var errors = new Dictionary<string, string[]>();
        if (FindPhoneError(request.Phone) is { } phoneError) errors["phone"] = [phoneError];
        if (string.IsNullOrWhiteSpace(request.Password)) errors["password"] = ["Falta la contraseña"];
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        var phone = NormalizePhone(request.Phone)!;
        if (!await CountSignInAttempt(phone, db, clock))
            return Error("password", "Demasiados intentos. Hay que esperar 15 minutos para volver a intentar");

        var account = await db.Accounts.SingleOrDefaultAsync(a => a.Phone == phone);
        if (account is null)
            hasher.HashPassword(request, request.Password!); // tarda lo mismo que comprobar una, para no revelar que no hay cuenta
        if (account is null || hasher.VerifyHashedPassword(account, account.PasswordHash, request.Password!)
            == PasswordVerificationResult.Failed)
            return Error("password", "El celular o la contraseña no son correctos");

        await db.SignInAttempts.Where(attempts => attempts.Phone == phone).ExecuteDeleteAsync();
        await SignIn(http, account);
        return Results.Ok(new SessionUser(account.FullName));
    }

    private static async Task<IResult> SendSignInCode(
        SignInCodeRequest request, UbiCanDb db, ICodeSender sender, IPasswordHasher<object> hasher, TimeProvider clock)
    {
        if (FindPhoneError(request.Phone) is { } phoneError)
            return Error("phone", phoneError);

        await IssueCode(NormalizePhone(request.Phone)!, db, sender, hasher, clock);
        return Results.NoContent();
    }

    private static async Task<IResult> OpenSessionWithCode(
        SignInCodeRequest request, UbiCanDb db, IPasswordHasher<object> hasher, TimeProvider clock, HttpContext http)
    {
        if (FindPhoneError(request.Phone) is { } phoneError)
            return Error("phone", phoneError);

        var phone = NormalizePhone(request.Phone)!;
        if (await FindCodeError(phone, request.Code, db, hasher, clock) is { } codeError)
            return Error("code", codeError);

        await db.VerificationCodes.Where(c => c.Phone == phone).ExecuteDeleteAsync(); // cada código sirve una sola vez

        var account = await db.Accounts.SingleOrDefaultAsync(a => a.Phone == phone);
        if (account is null)
            return Error("phone", "Este celular todavía no tiene cuenta");

        await db.SignInAttempts.Where(attempts => attempts.Phone == phone).ExecuteDeleteAsync();
        await SignIn(http, account);
        return Results.Ok(new SessionUser(account.FullName));
    }

    /// <summary>
    /// Cuenta el intento, o devuelve false si el celular está bloqueado. Se hace antes de comprobar la contraseña y
    /// en una sola instrucción, para que probar muchas a la vez no salte el límite.
    /// </summary>
    private static async Task<bool> CountSignInAttempt(string phone, UbiCanDb db, TimeProvider clock)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var counted = await db.Database.ExecuteSqlAsync($"""
            INSERT INTO "SignInAttempts" AS saved ("Phone", "Count", "LastAt") VALUES ({phone}, 1, {now})
            ON CONFLICT ("Phone") DO UPDATE SET "LastAt" = {now},
                "Count" = CASE WHEN saved."Count" < {SignInAttempts.Max} THEN saved."Count" + 1 ELSE 1 END
            WHERE saved."Count" < {SignInAttempts.Max} OR saved."LastAt" <= {now - SignInAttempts.BlockTime}
            """);
        return counted == 1;
    }

    private static IResult Error(string field, string message) =>
        Results.ValidationProblem(new Dictionary<string, string[]> { [field] = [message] });

    private static async Task<string?> FindCodeError(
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

    private static Task SignIn(HttpContext http, Account account)
    {
        var identity = new ClaimsIdentity(
            [new Claim(ClaimTypes.NameIdentifier, account.Id.ToString())],
            CookieAuthenticationDefaults.AuthenticationScheme);
        return http.SignInAsync(new ClaimsPrincipal(identity), new AuthenticationProperties { IsPersistent = true });
    }

    /// <summary>Quién está conectado, o una respuesta vacía si no hay nadie.</summary>
    private static async Task<IResult> GetSession(ClaimsPrincipal user, UbiCanDb db)
    {
        var account = await FindSignedIn(user, db);
        return account is null ? Results.NoContent() : Results.Ok(new SessionUser(account.FullName));
    }

    /// <summary>Cierra la sesión solo en el dispositivo que lo pide.</summary>
    private static async Task CloseSession(HttpContext http)
    {
        await http.SignOutAsync();
        http.Response.StatusCode = StatusCodes.Status204NoContent;
    }

    /// <summary>La cuenta conectada, o null si no hay sesión.</summary>
    public static async Task<Account?> FindSignedIn(ClaimsPrincipal user, UbiCanDb db) =>
        Guid.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
            ? await db.Accounts.FindAsync(id)
            : null;

    private static Dictionary<string, string[]> FindErrors(SignUpRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(request.IdCard)) errors["idCard"] = ["Falta el carnet"];
        else if (NormalizeIdCard(request.IdCard) is null)
            errors["idCard"] = ["Escribe de 5 a 8 números y, si tiene, el complemento. Ejemplo: 1234567-1A"];

        if (string.IsNullOrWhiteSpace(request.FullName)) errors["fullName"] = ["Falta el nombre completo"];

        if (FindPhoneError(request.Phone) is { } phoneError) errors["phone"] = [phoneError];

        if (string.IsNullOrWhiteSpace(request.Password)) errors["password"] = ["Falta la contraseña"];
        else if (request.Password.Length < 8)
            errors["password"] = ["La contraseña debe tener al menos 8 caracteres"];

        return errors;
    }

    private static string? FindPhoneError(string? phone) =>
        string.IsNullOrWhiteSpace(phone) ? "Falta el celular"
        : NormalizePhone(phone) is null ? "Escribe los 8 números del celular. Empieza con 6 o 7"
        : null;

    /// <summary>El carnet escrito siempre igual (1234567-1A), o null si no es válido.</summary>
    private static string? NormalizeIdCard(string? text)
    {
        var match = IdCardFormat().Match(text?.Trim().ToUpperInvariant() ?? "");
        if (!match.Success) return null;
        var complement = match.Groups["complement"].Value;
        return match.Groups["number"].Value + (complement == "" ? "" : $"-{complement}");
    }

    /// <summary>El celular sin espacios ni guiones, o null si no es válido.</summary>
    private static string? NormalizePhone(string? text)
    {
        var digits = text?.Replace(" ", "").Replace("-", "") ?? "";
        return PhoneFormat().IsMatch(digits) ? digits : null;
    }

    [GeneratedRegex(@"\A(?<number>[0-9]{5,8})(?:[\s-]*(?<complement>[0-9][A-Z]))?\z")]
    private static partial Regex IdCardFormat();

    [GeneratedRegex(@"\A[67][0-9]{7}\z")]
    private static partial Regex PhoneFormat();
}
