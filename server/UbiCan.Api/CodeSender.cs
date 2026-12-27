namespace UbiCan.Api;

public interface ICodeSender
{
    Task Send(string phone, string code);
}

/// <summary>Muestra el código en el registro del servidor. Solo para desarrollo: el envío real es la historia 3d.</summary>
public class LogCodeSender(ILogger<LogCodeSender> log, IHostEnvironment environment) : ICodeSender
{
    public Task Send(string phone, string code)
    {
        if (!environment.IsDevelopment())
            throw new InvalidOperationException("Falta configurar el envío real de códigos (historia 3d).");

        log.LogInformation("Código para {Phone}: {Code}", phone, code);
        return Task.CompletedTask;
    }
}
