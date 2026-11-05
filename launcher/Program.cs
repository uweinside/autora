using System.Diagnostics;
using System.Reflection;
using Microsoft.AspNetCore.StaticFiles;

const string address = "http://localhost:5173";
const string resourcePrefix = "wwwroot/";

if (args.Any(argument => argument != "--no-browser"))
{
    Console.Error.WriteLine("Usage: AutoraActivitySimulator.exe [--no-browser]");
    return 1;
}

try
{
    var assembly = Assembly.GetExecutingAssembly();
    var resources = assembly.GetManifestResourceNames()
        .Where(name => name.StartsWith(resourcePrefix, StringComparison.Ordinal))
        .ToDictionary(
            name => "/" + name[resourcePrefix.Length..].Replace('\\', '/'),
            name => name,
            StringComparer.Ordinal);
    if (!resources.ContainsKey("/index.html"))
        throw new InvalidOperationException("The bundled website is missing. Rebuild the portable package.");

    var builder = WebApplication.CreateBuilder(new WebApplicationOptions
    {
        Args = [],
        ContentRootPath = AppContext.BaseDirectory,
    });
    builder.WebHost.ConfigureKestrel(options => options.ListenLocalhost(5173));
    await using var application = builder.Build();
    var contentTypes = new FileExtensionContentTypeProvider();

    application.Use(async (context, next) =>
    {
        // Only accept the registered browser origin, including its fixed port.
        if (!string.Equals(context.Request.Host.Value, "localhost:5173", StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsync("Use http://localhost:5173 to open this application.");
            return;
        }

        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        await next(context);
    });

    application.MapMethods("/{**path}", ["GET", "HEAD"], (HttpContext context) =>
    {
        var path = context.Request.Path.Value == "/" ? "/index.html" : context.Request.Path.Value!;
        if (!resources.TryGetValue(path, out var resource))
            return Results.NotFound();

        var stream = assembly.GetManifestResourceStream(resource)
            ?? throw new InvalidOperationException($"Bundled asset could not be opened: {path}");
        contentTypes.TryGetContentType(path, out var contentType);
        return Results.Stream(stream, contentType ?? "application/octet-stream");
    });

    await application.StartAsync();
    Console.WriteLine($"\nAutora Activity Simulator is running at {address}");
    Console.WriteLine("Keep this window open while using the app. Press Enter or Ctrl+C to stop.");

    if (!args.Contains("--no-browser"))
    {
        try
        {
            Process.Start(new ProcessStartInfo(address) { UseShellExecute = true })?.Dispose();
        }
        catch (Exception error) when (error is System.ComponentModel.Win32Exception or InvalidOperationException)
        {
            Console.Error.WriteLine($"Could not open your browser: {error.Message}");
            Console.Error.WriteLine($"Open {address} manually.");
        }
    }

    _ = Task.Run(() =>
    {
        if (Console.ReadLine() is not null)
            application.Lifetime.StopApplication();
    });

    await application.WaitForShutdownAsync();
    return 0;
}
catch (Exception error)
{
    Console.Error.WriteLine($"\nCould not start Autora Activity Simulator: {error.Message}");
    Console.Error.WriteLine("If port 5173 is already in use, close the other simulator or development server and try again.");
    if (!Console.IsInputRedirected)
    {
        Console.Error.WriteLine("Press Enter to close.");
        Console.ReadLine();
    }
    return 1;
}
