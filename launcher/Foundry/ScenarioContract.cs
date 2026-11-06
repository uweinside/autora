using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;

namespace Autora.Foundry;

public static partial class ScenarioContract
{
    public static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        RespectNullableAnnotations = true,
        RespectRequiredConstructorParameters = true,
    };

    public static JsonElement Schema { get; } = LoadSchema();

    private static JsonElement LoadSchema()
    {
        using var stream = typeof(ScenarioContract).Assembly.GetManifestResourceStream("foundry-scenario-schema.json")
            ?? throw new InvalidOperationException("The generated scenario schema is missing.");
        using var document = JsonDocument.Parse(stream);
        return document.RootElement.Clone();
    }

    public static void ValidateRequest(GenerateScenarioRequest request)
    {
        if (!Text(request.ConnectionId, 100) || !Text(request.Industry, 100) ||
            (request.UseCase is not null && request.UseCase.Length > 2000) ||
            request.Stakeholders is not { Length: >= 1 and <= 3 } ||
            request.Stakeholders.Any(person => person is null || !SenderKey().IsMatch(person.Key ?? "") ||
                !Text(person.DisplayName, 100) || person.DisplayName.Contains('@')) ||
            request.Stakeholders.Select(person => person.Key).Distinct().Count() != request.Stakeholders.Length)
            throw new FoundryException(400, "Invalid generation request",
                "Provide an industry, up to 2,000 characters of use-case detail, and one to three sender display names (not email addresses).");
    }

    public static GeneratedScenarioResponse Complete(ScenarioDraftResponse draft, GenerateScenarioRequest request)
    {
        var roster = request.Stakeholders.ToDictionary(person => person.Key, person => person.DisplayName);
        if (!Text(draft.Title, 160) || !Text(draft.Description, 1000) ||
            draft.Stakeholders is null || draft.Stakeholders.Length != roster.Count ||
            draft.Stakeholders.Any(person => person is null || !roster.ContainsKey(person.Key ?? "") || !Text(person.Role, 100)) ||
            draft.Stakeholders.Select(person => person.Key).Distinct().Count() != roster.Count ||
            draft.Week is not { Length: 7 })
            throw InvalidOutput();

        var activities = new List<(ActivityResponse Activity, int Day, bool Meeting)>();
        for (var index = 0; index < draft.Week.Length; index++)
        {
            var day = draft.Week[index];
            if (day?.Emails is not { Length: 2 } || day.Meetings is not { Length: <= 1 })
                throw InvalidOutput();
            activities.AddRange(day.Emails.Select(activity => (activity, index, false)));
            activities.AddRange(day.Meetings.Select(activity => (activity, index, true)));
        }
        if (activities.Count(item => item.Meeting) != 4) throw InvalidOutput();
        var refs = new Dictionary<string, int>();
        foreach (var (activity, day, meeting) in activities)
        {
            if (activity is null || !Text(activity.Subject, 200) || !Text(activity.Body, 4000) ||
                Word().Count(activity.Body) < (meeting ? 120 : 150) ||
                InlineRef().IsMatch(activity.Subject) || InlineRef().IsMatch(activity.Body) ||
                MetadataLabel().IsMatch(activity.Body) ||
                !activity.Subject.StartsWith(request.Industry.Trim() + " | ", StringComparison.Ordinal) ||
                !roster.ContainsKey(activity.SenderKey ?? "") ||
                !(meeting ? MeetingRef() : MailRef()).IsMatch(activity.SourceRef ?? "") ||
                !refs.TryAdd(activity.SourceRef!, day) ||
                activity.RelatedSourceRefs is not { Length: <= 6 } ||
                activity.RelatedSourceRefs.Any(reference => reference is null) ||
                activity.RelatedSourceRefs.Distinct().Count() != activity.RelatedSourceRefs.Length)
                throw InvalidOutput();
            if (meeting
                ? !Time().IsMatch(activity.StartTime ?? "") || !Time().IsMatch(activity.EndTime ?? "") ||
                    string.CompareOrdinal(activity.StartTime, activity.EndTime) >= 0
                : activity.StartTime is not null || activity.EndTime is not null)
                throw InvalidOutput();
        }
        foreach (var (activity, day, _) in activities)
        {
            if (activity.RelatedSourceRefs.Any(reference =>
                reference == activity.SourceRef || !refs.TryGetValue(reference, out var referencedDay) || referencedDay > day))
                throw InvalidOutput();
        }
        if (roster.Keys.Any(key => !activities.Any(item => item.Activity.SenderKey == key))) throw InvalidOutput();
        return new($"ai-{Guid.NewGuid():N}", request.Industry.Trim(), draft.Title, draft.Description,
            draft.Stakeholders, draft.Week);
    }

    public static FoundryException InvalidOutput() => new(502, "Invalid generated scenario",
        "Foundry did not return a complete, correctly assigned seven-day week with full-length content. Emails need at least 150 words and invitations at least 120, without technical IDs or Owner/Source/Related labels in their text. Your previous preview is unchanged. Try generating again.");

    private static bool Text(string? value, int limit) => !string.IsNullOrWhiteSpace(value) && value.Length <= limit;

    [GeneratedRegex(@"^s[1-3]$")]
    private static partial Regex SenderKey();
    [GeneratedRegex(@"^AI-MAIL-(?:0[1-9]|1[0-4])$")]
    private static partial Regex MailRef();
    [GeneratedRegex(@"^AI-MTG-0[1-4]$")]
    private static partial Regex MeetingRef();
    [GeneratedRegex(@"\bAI-(?:MAIL|MTG)-\d+\b", RegexOptions.IgnoreCase)]
    private static partial Regex InlineRef();
    [GeneratedRegex(@"^\s*(?:Owner|Source|Related)\s*:", RegexOptions.IgnoreCase | RegexOptions.Multiline)]
    private static partial Regex MetadataLabel();
    [GeneratedRegex(@"\S+")]
    private static partial Regex Word();
    [GeneratedRegex(@"^(?:[01]\d|2[0-3]):[0-5]\d$")]
    private static partial Regex Time();
}
