using System.Net;
using System.Text;
using System.Text.Json;
using Autora.Foundry;
using Autora.Middleware;
using Azure.Core;
using Azure.Identity;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Autora.Tests;

public sealed class FoundryTests
{
    private static ConnectFoundryRequest Settings => new("https://demo.openai.azure.com", "demo-model",
        "00000000-0000-0000-0000-000000000001");

    private static GenerateScenarioRequest Brief(string connectionId = "test") => new(connectionId,
        "Energy & Utilities", "Evaluate datacenters on existing power-station sites.",
        [new("s1", "Configured Sender"), new("s2", "Second Sender")]);

    private const string EmailBody = """
        Hi team,

        The initial site review gives us a workable starting point, but the access arrangements need resolving before we recommend a preferred option. The existing service entrance could support the first survey without interrupting daily operations. However, the alternative entrance would require a separate access window and additional supervision, which would add time to an already tight review schedule.

        For this evaluation, we have allowed two survey days and a small contingency for follow-up questions. Keeping the existing entrance avoids using that contingency immediately. The trade-off is that deliveries would need to remain outside the survey window. That is manageable if we agree the timetable before inviting further work, rather than asking everyone to accommodate changes at short notice.

        Please review the two access options and confirm which assumptions still need checking by 14:00 on Day 5. We should capture any unresolved constraints alongside the recommendation, including their effect on timing and the person responsible for resolving them. I will consolidate the responses into the decision summary and flag anything that could prevent us moving to the next evaluation stage.

        Thanks for helping turn the initial findings into a clear, practical recommendation.
        """;

    private const string MeetingBody = """
        We need to agree which site access option should move forward and what evidence is still required before the recommendation is ready. The earlier access review identified a scheduling conflict between survey work and routine deliveries. This session should resolve that conflict rather than repeat the initial findings.

        Agenda:
        - Compare the existing entrance with the alternative access window, including disruption and supervision needs.
        - Test whether the two-day survey allowance remains credible and identify where contingency might be needed.
        - Agree the preferred option, any conditions attached to it, and the remaining questions.

        Before the meeting, review the access options described in the earlier correspondence and bring any constraints that change the timing assumptions. No separate presentation is needed.

        We should leave with one agreed recommendation, named responsibilities for the outstanding checks, and deadlines that support the Day 7 handover. I will circulate the decision summary afterwards so the next review starts from the same assumptions.
        """;

    private static ScenarioDraftResponse Draft() => new("Site evaluation week", "A fictional feasibility review.",
        [new("s1", "Programme lead"), new("s2", "Commercial lead")],
        Enumerable.Range(0, 7).Select(day => new ScenarioDayResponse(
            Enumerable.Range(day * 2 + 1, 2).Select(number => new ActivityResponse(
                $"AI-MAIL-{number:00}", "Energy & Utilities | Site evaluation",
                EmailBody,
                number % 2 == 1 ? "s1" : "s2", number > 2 ? ["AI-MAIL-01"] : [])).ToArray(),
            day < 4 ? [new($"AI-MTG-{day + 1:00}", "Energy & Utilities | Decision checkpoint",
                MeetingBody, "s2", [], "09:00", "09:30")] : []
        )).ToArray());

    private static HttpResponseMessage Completion(ScenarioDraftResponse? draft = null, string reason = "stop") =>
        new(HttpStatusCode.OK)
        {
            Content = new StringContent(JsonSerializer.Serialize(new
            {
                choices = new[] { new { finish_reason = reason, message = new
                {
                    content = JsonSerializer.Serialize(draft ?? Draft(), ScenarioContract.JsonOptions),
                    refusal = (string?)null,
                } } },
            }), Encoding.UTF8, "application/json"),
        };

    [Fact]
    public void CompletePreservesAssignmentsAndKeepsTechnicalMetadataOutOfBodies()
    {
        var scenario = ScenarioContract.Complete(Draft(), Brief());
        Assert.StartsWith("ai-", scenario.Id);
        Assert.Equal(7, scenario.Week.Length);
        Assert.Equal(14, scenario.Week.Sum(day => day.Emails.Length));
        Assert.Equal(4, scenario.Week.Sum(day => day.Meetings.Length));
        Assert.Equal("s1", scenario.Week[0].Emails[0].SenderKey);
        Assert.Equal("s2", scenario.Week[0].Emails[1].SenderKey);
        Assert.All(scenario.Week.SelectMany(day => day.Emails), email => Assert.Equal(EmailBody, email.Body));
        Assert.All(scenario.Week.SelectMany(day => day.Meetings), meeting => Assert.Equal(MeetingBody, meeting.Body));
        Assert.Equal("AI-MAIL-01", scenario.Week[0].Emails[0].SourceRef);
        Assert.Equal(["AI-MAIL-01"], scenario.Week[1].Emails[0].RelatedSourceRefs);
        Assert.Equal("Programme lead", scenario.Stakeholders[0].Role);
        Assert.NotEqual(scenario.Id, ScenarioContract.Complete(Draft(), Brief()).Id);
    }

    [Theory]
    [InlineData(false, 149, false)]
    [InlineData(false, 150, true)]
    [InlineData(true, 119, false)]
    [InlineData(true, 120, true)]
    public void EnforcesMinimumBodyWordCounts(bool meeting, int words, bool valid)
    {
        var draft = Draft();
        var activities = meeting ? draft.Week[0].Meetings : draft.Week[0].Emails;
        activities[0] = activities[0] with { Body = string.Join(" \n", Enumerable.Repeat("detail", words)) };
        if (valid) ScenarioContract.Complete(draft, Brief());
        else Assert.Equal(502, Assert.Throws<FoundryException>(() => ScenarioContract.Complete(draft, Brief())).StatusCode);
    }

    [Theory]
    [InlineData(4000)]
    [InlineData(4001)]
    public void EnforcesMaximumBodyCharacterCount(int length)
    {
        var draft = Draft();
        var prefix = string.Concat(Enumerable.Repeat("detail ", 150));
        draft.Week[0].Emails[0] = draft.Week[0].Emails[0] with { Body = prefix + new string('x', length - prefix.Length) };
        if (length == 4000) ScenarioContract.Complete(draft, Brief());
        else Assert.Equal(502, Assert.Throws<FoundryException>(() => ScenarioContract.Complete(draft, Brief())).StatusCode);
    }

    [Theory]
    [InlineData("unknown-sender")]
    [InlineData("duplicate-source")]
    [InlineData("future-reference")]
    [InlineData("missing-reference")]
    [InlineData("self-reference")]
    [InlineData("reversed-time")]
    [InlineData("invalid-time")]
    [InlineData("missing-day")]
    [InlineData("missing-meeting")]
    [InlineData("invented-role")]
    [InlineData("oversized-body")]
    [InlineData("wrong-industry")]
    [InlineData("missing-sender-activity")]
    [InlineData("inline-future-reference")]
    [InlineData("inline-existing-reference")]
    [InlineData("technical-subject")]
    [InlineData("owner-footer")]
    [InlineData("source-footer")]
    [InlineData("related-footer")]
    [InlineData("brief-email")]
    [InlineData("brief-invitation")]
    public void RejectsInvalidGeneratedWeeks(string fault)
    {
        var draft = Draft();
        var email = draft.Week[0].Emails[0];
        switch (fault)
        {
            case "unknown-sender": draft.Week[0].Emails[0] = email with { SenderKey = "s3" }; break;
            case "duplicate-source": draft.Week[0].Emails[1] = draft.Week[0].Emails[1] with { SourceRef = email.SourceRef }; break;
            case "future-reference": draft.Week[0].Emails[0] = email with { RelatedSourceRefs = ["AI-MAIL-14"] }; break;
            case "missing-reference": draft.Week[0].Emails[0] = email with { RelatedSourceRefs = ["AI-MAIL-99"] }; break;
            case "self-reference": draft.Week[0].Emails[0] = email with { RelatedSourceRefs = ["AI-MAIL-01"] }; break;
            case "reversed-time": draft.Week[0].Meetings[0] = draft.Week[0].Meetings[0] with { EndTime = "08:00" }; break;
            case "invalid-time": draft.Week[0].Meetings[0] = draft.Week[0].Meetings[0] with { StartTime = "25:00" }; break;
            case "missing-day": draft = draft with { Week = draft.Week[..6] }; break;
            case "missing-meeting": draft.Week[0] = draft.Week[0] with { Meetings = [] }; break;
            case "invented-role": draft.Stakeholders[0] = new("s3", "Invented stakeholder"); break;
            case "oversized-body": draft.Week[0].Emails[0] = email with { Body = new string('x', 4001) }; break;
            case "wrong-industry": draft.Week[0].Emails[0] = email with { Subject = "Retail | Wrong industry" }; break;
            case "inline-future-reference": draft.Week[0].Emails[0] = email with { Body = email.Body + "\nSee AI-MAIL-14 for the completed decision." }; break;
            case "inline-existing-reference": draft.Week[0].Emails[0] = email with { Body = email.Body + "\nSee AI-MAIL-01 for details." }; break;
            case "technical-subject": draft.Week[0].Emails[0] = email with { Subject = email.Subject + " AI-MAIL-01" }; break;
            case "owner-footer": draft.Week[0].Emails[0] = email with { Body = email.Body + "\nOwner: Configured Sender (Programme lead)." }; break;
            case "source-footer": draft.Week[0].Emails[0] = email with { Body = email.Body + "\nsource: internal reference" }; break;
            case "related-footer": draft.Week[0].Meetings[0] = draft.Week[0].Meetings[0] with { Body = MeetingBody + "\nRelated: earlier correspondence" }; break;
            case "brief-email": draft.Week[0].Emails[0] = email with { Body = "Please review the revised draft." }; break;
            case "brief-invitation": draft.Week[0].Meetings[0] = draft.Week[0].Meetings[0] with { Body = "Discuss the next steps." }; break;
            case "missing-sender-activity":
                foreach (var day in draft.Week)
                {
                    for (var index = 0; index < day.Emails.Length; index++) day.Emails[index] = day.Emails[index] with { SenderKey = "s1" };
                    for (var index = 0; index < day.Meetings.Length; index++) day.Meetings[index] = day.Meetings[index] with { SenderKey = "s1" };
                }
                break;
        }
        Assert.Equal(502, Assert.Throws<FoundryException>(() => ScenarioContract.Complete(draft, Brief())).StatusCode);
    }

    [Theory]
    [InlineData("http://demo.openai.azure.com")]
    [InlineData("https://demo.openai.azure.com.attacker.example")]
    [InlineData("https://localhost")]
    [InlineData("https://demo.openai.azure.com:8443")]
    [InlineData("https://demo.openai.azure.com/?key=secret")]
    [InlineData("https://user@demo.openai.azure.com")]
    [InlineData("https://demo.services.ai.azure.com/api/projects/project")]
    public void RejectsUnsafeOrUnsupportedEndpoints(string endpoint) =>
        Assert.Equal(400, Assert.Throws<FoundryException>(() =>
            FoundryService.ValidateConnection(Settings with { Endpoint = endpoint })).StatusCode);

    [Fact]
    public void AcceptsCliSettingsWithoutAnAppClientIdAndRequiresAValidTenant()
    {
        Assert.Equal("https://demo.openai.azure.com/openai/v1/", FoundryService.ValidateConnection(Settings).ToString());
        Assert.Equal(400, Assert.Throws<FoundryException>(() =>
            FoundryService.ValidateConnection(Settings with { TenantId = "not-a-tenant" })).StatusCode);
    }

    [Theory]
    [InlineData("unavailable")]
    [InlineData("failed")]
    [InlineData("required")]
    public async Task ReportsCliRecoveryWithoutExposingCredentialDetails(string kind)
    {
        Exception error = kind switch
        {
            "unavailable" => new CredentialUnavailableException("sensitive CLI output"),
            "failed" => new AuthenticationFailedException("sensitive CLI output"),
            _ => new AuthenticationRequiredException("sensitive CLI output", new TokenRequestContext([])),
        };
        var context = new DefaultHttpContext();
        using var body = new MemoryStream();
        context.Response.Body = body;
        var handler = new ApiExceptionHandler(NullLogger<ApiExceptionHandler>.Instance);
        Assert.True(await handler.TryHandleAsync(context, error, CancellationToken.None));
        Assert.Equal(401, context.Response.StatusCode);
        using var response = JsonDocument.Parse(body.ToArray());
        Assert.Equal("Azure CLI sign-in required", response.RootElement.GetProperty("title").GetString());
        var detail = response.RootElement.GetProperty("detail").GetString();
        Assert.Contains("az login --tenant", detail);
        Assert.Contains("installed", detail);
        Assert.DoesNotContain("sensitive", Encoding.UTF8.GetString(body.ToArray()));
    }

    [Fact]
    public void RejectsPrivateIdentifiersAndOversizedInput()
    {
        Assert.Throws<FoundryException>(() => ScenarioContract.ValidateRequest(Brief() with
        {
            Stakeholders = [new("real-account-id", "Sender")],
        }));
        Assert.Throws<FoundryException>(() => ScenarioContract.ValidateRequest(Brief() with
        {
            Stakeholders = [new("s1", "sender@example.com")],
        }));
        Assert.Throws<FoundryException>(() => ScenarioContract.ValidateRequest(Brief() with { UseCase = new string('x', 2001) }));
        ScenarioContract.ValidateRequest(Brief() with { UseCase = null });
        ScenarioContract.ValidateRequest(Brief() with { UseCase = new string('x', 2000) });
    }

    [Fact]
    public async Task GeneratesThroughAzureOnlyWithSeparateCredentialAndStructuredSchema()
    {
        var handler = new MockHandler();
        using var client = new HttpClient(handler);
        using var service = new FoundryService(client, new MockAuthentication());
        var connection = await service.ConnectAsync(Settings, CancellationToken.None);
        var scenario = await service.GenerateAsync(Brief(connection.ConnectionId), CancellationToken.None);
        Assert.Equal("s2", scenario.Week[0].Meetings[0].SenderKey);
        Assert.Equal("https://demo.openai.azure.com/openai/v1/chat/completions", handler.RequestUri);
        Assert.Equal("Bearer", handler.AuthenticationScheme);
        using var payload = JsonDocument.Parse(handler.Body!);
        Assert.Equal("demo-model", payload.RootElement.GetProperty("model").GetString());
        Assert.True(payload.RootElement.GetProperty("response_format").GetProperty("json_schema").GetProperty("strict").GetBoolean());
        var instructions = payload.RootElement.GetProperty("messages")[0].GetProperty("content").GetString();
        Assert.Contains("180-260 words", instructions);
        Assert.Contains("140-220 words", instructions);
        Assert.Contains("a hard minimum of 150 words", instructions);
        Assert.Contains("a hard minimum of 120 words", instructions);
        Assert.Contains("Technical IDs belong ONLY in sourceRef and relatedSourceRefs", instructions);
        Assert.Contains("Do not add Owner:, Source: or Related:", instructions);
        Assert.Contains("credible complication, competing options", instructions);
        var definitions = payload.RootElement.GetProperty("response_format").GetProperty("json_schema")
            .GetProperty("schema").GetProperty("$defs");
        Assert.Contains("never fewer than 150", definitions.GetProperty("email").GetProperty("properties")
            .GetProperty("body").GetProperty("description").GetString());
        Assert.Contains("never fewer than 120", definitions.GetProperty("meeting").GetProperty("properties")
            .GetProperty("body").GetProperty("description").GetString());
        Assert.Contains("Configured Sender", handler.Body);
        Assert.DoesNotContain("recipient", payload.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!);
        Assert.DoesNotContain("graph.microsoft.com", handler.RequestUri);
    }

    [Theory]
    [InlineData(401, 403)]
    [InlineData(403, 403)]
    [InlineData(404, 404)]
    [InlineData(429, 429)]
    [InlineData(400, 422)]
    [InlineData(500, 502)]
    public async Task MapsUpstreamFailuresWithoutLeakingResponseBodies(int upstream, int expected)
    {
        var handler = new MockHandler { Response = () => new((HttpStatusCode)upstream) { Content = new StringContent("sensitive upstream details") } };
        using var client = new HttpClient(handler);
        using var service = new FoundryService(client, new MockAuthentication());
        var connection = await service.ConnectAsync(Settings, CancellationToken.None);
        var error = await Assert.ThrowsAsync<FoundryException>(() => service.GenerateAsync(Brief(connection.ConnectionId), CancellationToken.None));
        Assert.Equal(expected, error.StatusCode);
        Assert.DoesNotContain("sensitive", error.Message);
    }

    [Fact]
    public async Task RejectsExpiredConnectionAndSupportsCancellation()
    {
        var handler = new MockHandler();
        using var client = new HttpClient(handler);
        using var service = new FoundryService(client, new MockAuthentication());
        var first = await service.ConnectAsync(Settings, CancellationToken.None);
        await service.ConnectAsync(Settings, CancellationToken.None);
        Assert.Equal(401, (await Assert.ThrowsAsync<FoundryException>(() =>
            service.GenerateAsync(Brief(first.ConnectionId), CancellationToken.None))).StatusCode);
        Assert.Null(handler.RequestUri);
        using var cancelled = new CancellationTokenSource();
        cancelled.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => service.ConnectAsync(Settings, cancelled.Token));
    }

    [Fact]
    public async Task SerializesPaidOperationsAndReleasesTheLockAfterCancellation()
    {
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var firstRequest = true;
        var handler = new MockHandler
        {
            PendingResponse = async cancellationToken =>
            {
                if (firstRequest)
                {
                    firstRequest = false;
                    started.SetResult();
                    await Task.Delay(Timeout.Infinite, cancellationToken);
                }
                return Completion();
            },
        };
        using var client = new HttpClient(handler);
        using var service = new FoundryService(client, new MockAuthentication());
        var connection = await service.ConnectAsync(Settings, CancellationToken.None);
        using var cancelled = new CancellationTokenSource();
        var generation = service.GenerateAsync(Brief(connection.ConnectionId), cancelled.Token);
        await started.Task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Equal(409, (await Assert.ThrowsAsync<FoundryException>(() =>
            service.GenerateAsync(Brief(connection.ConnectionId), CancellationToken.None))).StatusCode);
        Assert.Equal(409, (await Assert.ThrowsAsync<FoundryException>(() =>
            service.ConnectAsync(Settings, CancellationToken.None))).StatusCode);
        cancelled.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => generation);
        var scenario = await service.GenerateAsync(Brief(connection.ConnectionId), CancellationToken.None);
        Assert.Equal(7, scenario.Week.Length);
    }

    [Fact]
    public async Task RejectsRefusalsTruncatedAndMalformedOutput()
    {
        using var truncated = Completion(reason: "length");
        Assert.Equal(502, (await Assert.ThrowsAsync<FoundryException>(() =>
            FoundryService.ReadCompletionAsync(truncated.Content, CancellationToken.None))).StatusCode);
        using var refused = new StringContent("""{"choices":[{"finish_reason":"stop","message":{"refusal":"No","content":null}}]}""");
        Assert.Equal(422, (await Assert.ThrowsAsync<FoundryException>(() =>
            FoundryService.ReadCompletionAsync(refused, CancellationToken.None))).StatusCode);
        using var malformed = new StringContent("""{"choices":{}}""");
        await Assert.ThrowsAsync<FoundryException>(() => FoundryService.ReadCompletionAsync(malformed, CancellationToken.None));
        using var invalidJson = new StringContent("""{"choices":[{"finish_reason":"stop","message":{"content":"not JSON"}}]}""");
        await Assert.ThrowsAsync<JsonException>(() => FoundryService.ReadCompletionAsync(invalidJson, CancellationToken.None));
    }

    private sealed class MockAuthentication : IFoundryAuthentication
    {
        public Task<TokenCredential> SignInAsync(ConnectFoundryRequest request, CancellationToken cancellationToken) =>
            Task.FromResult<TokenCredential>(new MockCredential());
    }

    private sealed class MockCredential : TokenCredential
    {
        public override AccessToken GetToken(TokenRequestContext requestContext, CancellationToken cancellationToken) =>
            new("test-foundry-token", DateTimeOffset.UtcNow.AddHours(1));
        public override ValueTask<AccessToken> GetTokenAsync(TokenRequestContext requestContext, CancellationToken cancellationToken) =>
            ValueTask.FromResult(GetToken(requestContext, cancellationToken));
    }

    private sealed class MockHandler : HttpMessageHandler
    {
        public Func<HttpResponseMessage> Response { get; init; } = () => Completion();
        public Func<CancellationToken, Task<HttpResponseMessage>>? PendingResponse { get; init; }
        public string? RequestUri { get; private set; }
        public string? Body { get; private set; }
        public string? AuthenticationScheme { get; private set; }
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestUri = request.RequestUri!.ToString();
            AuthenticationScheme = request.Headers.Authorization?.Scheme;
            Body = await request.Content!.ReadAsStringAsync(cancellationToken);
            return PendingResponse is null ? Response() : await PendingResponse(cancellationToken);
        }
    }
}
