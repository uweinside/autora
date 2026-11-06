using System.Diagnostics;
using System.Reflection;
using Microsoft.AspNetCore.StaticFiles;
using Autora.Foundry;
using Autora.Middleware;

const string address = "http://localhost:5173";
const string resourcePrefix = "wwwroot/";

if (args.Any(argument => argument is not ("--no-browser" or "--api-only")))
{
    Console.Error.WriteLine("Usage: AutoraActivitySimulator.exe [--no-browser] [--api-only]");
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
    var apiOnly = args.Contains("--api-only");
    builder.WebHost.ConfigureKestrel(options =>
    {
        options.ListenLocalhost(apiOnly ? 5174 : 5173);
        options.Limits.MaxRequestBodySize = 16_384;
    });
    builder.Services.AddProblemDetails();
    builder.Services.AddExceptionHandler<ApiExceptionHandler>();
    builder.Services.AddOpenApi();
    builder.Services.AddSingleton<IFoundryAuthentication, FoundryAuthentication>();
    builder.Services.AddHttpClient("Foundry", client => client.Timeout = Timeout.InfiniteTimeSpan)
        .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
    builder.Services.AddSingleton<IFoundryService>(services =>
        new FoundryService(services.GetRequiredService<IHttpClientFactory>().CreateClient("Foundry"),
            services.GetRequiredService<IFoundryAuthentication>()));
    await using var application = builder.Build();
    var contentTypes = new FileExtensionContentTypeProvider();
    application.UseExceptionHandler();

    application.Use(async (context, next) =>
    {
        // Only accept the registered browser origin, including its fixed port.
        var expectedHost = apiOnly ? "localhost:5174" : "localhost:5173";
        if (!string.Equals(context.Request.Host.Value, expectedHost, StringComparison.OrdinalIgnoreCase))
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsync("Use http://localhost:5173 to open this application.");
            return;
        }

        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            var origin = context.Request.Headers.Origin.ToString();
            if ((origin.Length > 0 && origin != address) ||
                context.Request.Headers["Sec-Fetch-Site"] == "cross-site" ||
                context.Request.Headers["X-Autora-Client"] != "1" ||
                !context.Request.HasJsonContentType())
            {
                await Results.Problem(statusCode: 403, title: "Local API access denied",
                    detail: "Use the simulator's same-origin JSON client to access this API.").ExecuteAsync(context);
                return;
            }
        }
        await next(context);
    });
    application.MapFoundry();
    if (application.Environment.IsDevelopment()) application.MapOpenApi();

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
    var servingAddress = apiOnly ? $"http://localhost:5174 (API only; open Vite at {address})" : address;
    Console.WriteLine($"\nAutora Activity Simulator is running at {servingAddress}");
    Console.WriteLine("Keep this window open while using the app. Press Enter or Ctrl+C to stop.");

    if (!args.Contains("--no-browser") && !apiOnly)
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
    Console.Error.WriteLine($"If port {(args.Contains("--api-only") ? 5174 : 5173)} is already in use, close the other simulator or development server and try again.");
    if (!Console.IsInputRedirected)
    {
        Console.Error.WriteLine("Press Enter to close.");
        Console.ReadLine();
    }
    return 1;
}
