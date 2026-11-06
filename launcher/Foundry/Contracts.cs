namespace Autora.Foundry;

/// <summary>Connection settings for an Azure OpenAI deployment in Microsoft Foundry.</summary>
public sealed record ConnectFoundryRequest(
    string Endpoint, string Deployment, string TenantId);

/// <summary>An authenticated, process-local Foundry connection. No credentials leave the server.</summary>
public sealed record FoundryConnectionResponse(string ConnectionId);

/// <summary>A sender-backed stakeholder; the key is an opaque scenario-local alias.</summary>
public sealed record StakeholderRequest(string Key, string DisplayName);

/// <summary>A brief and the configured sender roster used to generate a fictional week.</summary>
public sealed record GenerateScenarioRequest(
    string ConnectionId, string Industry, string? UseCase, StakeholderRequest[] Stakeholders);

/// <summary>A scenario-specific role assigned to a configured stakeholder.</summary>
public sealed record StakeholderResponse(string Key, string Role);

/// <summary>An email or meeting assigned to an explicit sender or organizer.</summary>
public sealed record ActivityResponse(
    string SourceRef, string Subject, string Body, string SenderKey, string[] RelatedSourceRefs,
    string? StartTime = null, string? EndTime = null);

/// <summary>One relative day of the generated week.</summary>
public sealed record ScenarioDayResponse(ActivityResponse[] Emails, ActivityResponse[] Meetings);

/// <summary>The structured model output, before validation and local scenario identity are added.</summary>
public sealed record ScenarioDraftResponse(
    string Title, string Description, StakeholderResponse[] Stakeholders, ScenarioDayResponse[] Week);

/// <summary>A validated scenario compatible with the existing activity preview and delivery flow.</summary>
public sealed record GeneratedScenarioResponse(
    string Id, string Industry, string Title, string Description,
    StakeholderResponse[] Stakeholders, ScenarioDayResponse[] Week);
