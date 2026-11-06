using Microsoft.AspNetCore.Http.HttpResults;

namespace Autora.Foundry;

public static class FoundryEndpoints
{
    public static void MapFoundry(this WebApplication application)
    {
        var endpoints = application.MapGroup("/api/foundry").WithTags("Foundry");
        endpoints.MapPost("/connect", async Task<Ok<FoundryConnectionResponse>> (
            ConnectFoundryRequest request, IFoundryService service, CancellationToken cancellationToken) =>
            TypedResults.Ok(await service.ConnectAsync(request, cancellationToken)))
            .WithName("ConnectFoundry").WithSummary("Connect to Foundry using Azure CLI")
            .WithDescription("Uses an existing az login session on this computer. Does not open sign-in or require an app registration. Tokens remain on the server.")
            .ProducesProblem(400).ProducesProblem(401).ProducesProblem(409).ProducesProblem(504);
        endpoints.MapPost("/generate", async Task<Ok<GeneratedScenarioResponse>> (
            GenerateScenarioRequest request, IFoundryService service, CancellationToken cancellationToken) =>
            TypedResults.Ok(await service.GenerateAsync(request, cancellationToken)))
            .WithName("GenerateScenario").WithSummary("Generate and validate a seven-day scenario")
            .WithDescription("Uses only the supplied sender-backed stakeholders. This action never calls Microsoft Graph.")
            .ProducesProblem(400).ProducesProblem(401).ProducesProblem(403).ProducesProblem(404)
            .ProducesProblem(409).ProducesProblem(422).ProducesProblem(429).ProducesProblem(502).ProducesProblem(504);
    }
}
