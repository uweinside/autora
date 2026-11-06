using System.Text.Json;
using Autora.Foundry;
using Azure.Identity;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Autora.Middleware;

public sealed class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken cancellationToken)
    {
        var (status, title, detail) = exception switch
        {
            FoundryException error => (error.StatusCode, error.Title, error.Message),
            AuthenticationFailedException or AuthenticationRequiredException or CredentialUnavailableException =>
                (401, "Azure CLI sign-in required", "Ensure Azure CLI is installed on the computer running Autora. Run az login --tenant <your-tenant-id> with an account that has access to the Foundry resource, then connect again. If your session expired, run az login again. Restart Autora after installing Azure CLI so it can find az."),
            OperationCanceledException => (504, "Foundry operation timed out", "Connection or generation was cancelled or exceeded three minutes. Try again when ready."),
            JsonException => (502, "Invalid Foundry response", "The model returned an invalid scenario. Your previous preview is unchanged. Try generating again."),
            HttpRequestException => (502, "Foundry connection failed", "Check internet access and the configured resource endpoint, then try again."),
            _ => (500, "Local service error", "The local service could not complete this operation. Check the launcher console."),
        };
        // Never log prompts, credential exception details, or upstream response bodies.
        logger.LogWarning("API operation failed: {Type}, status {Status}", exception.GetType().Name, status);
        context.Response.StatusCode = status;
        await context.Response.WriteAsJsonAsync(new ProblemDetails
        {
            Status = status, Title = title, Detail = detail, Instance = context.Request.Path,
        }, cancellationToken);
        return true;
    }
}
