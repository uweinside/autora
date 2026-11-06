export function senderRoster(accounts) {
  return [...accounts].sort((left, right) => left.homeAccountId.localeCompare(right.homeAccountId))
    .map((account, index) => ({
      key: `s${index + 1}`,
      displayName: account.name?.trim() || '',
      accountId: account.homeAccountId,
      username: account.username,
    }));
}

export function rosterSignature(accounts) {
  return JSON.stringify(senderRoster(accounts));
}

export function validateGeneratedScenario(scenario, industry, roster) {
  const text = (value, limit) => typeof value === 'string' && value.trim().length > 0 && value.length <= limit;
  const invalid = () => { throw new Error('The local service returned an invalid or incorrectly assigned scenario. Your previous preview is unchanged.'); };
  if (!scenario || !/^ai-[a-f0-9]{32}$/.test(scenario.id) || scenario.industry !== industry.trim()
    || !text(scenario.title, 160) || !text(scenario.description, 1000)
    || !Array.isArray(scenario.week) || scenario.week.length !== 7
    || !Array.isArray(scenario.stakeholders) || scenario.stakeholders.length !== roster.length) invalid();
  const keys = new Set(roster.map((person) => person.key));
  if (scenario.stakeholders.some((person) => !person || !keys.has(person.key) || !text(person.role, 100))
    || new Set(scenario.stakeholders.map((person) => person.key)).size !== keys.size) invalid();
  const refs = new Map();
  const activities = [];
  let meetings = 0;
  scenario.week.forEach((day, index) => {
    if (!day || !Array.isArray(day.emails) || day.emails.length !== 2
      || !Array.isArray(day.meetings) || day.meetings.length > 1) invalid();
    meetings += day.meetings.length;
    for (const [kind, items] of [['MAIL', day.emails], ['MTG', day.meetings]]) {
      for (const activity of items) {
        if (!activity || !(kind === 'MAIL' ? /^AI-MAIL-(?:0[1-9]|1[0-4])$/ : /^AI-MTG-0[1-4]$/).test(activity.sourceRef)
          || refs.has(activity.sourceRef) || !keys.has(activity.senderKey)
          || !text(activity.subject, 200) || !text(activity.body, 4000)
          || activity.body.trim().split(/\s+/).length < (kind === 'MAIL' ? 150 : 120)
          || !activity.subject.startsWith(`${industry.trim()} | `)
          || /\bAI-(?:MAIL|MTG)-\d+\b/i.test(`${activity.subject}\n${activity.body}`)
          || /^\s*(?:Owner|Source|Related)\s*:/im.test(activity.body)
          || !Array.isArray(activity.relatedSourceRefs) || activity.relatedSourceRefs.length > 6
          || new Set(activity.relatedSourceRefs).size !== activity.relatedSourceRefs.length) invalid();
        if (kind === 'MTG' && (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(activity.startTime)
          || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(activity.endTime)
          || activity.startTime >= activity.endTime)) invalid();
        if (kind === 'MAIL' && (activity.startTime != null || activity.endTime != null)) invalid();
        refs.set(activity.sourceRef, index);
        activities.push({ activity, day: index });
      }
    }
  });
  if (meetings !== 4 || roster.some((person) => !activities.some(({ activity }) => activity.senderKey === person.key))) invalid();
  for (const { activity, day } of activities) {
    if (activity.relatedSourceRefs.some((ref) => ref === activity.sourceRef || !refs.has(ref) || refs.get(ref) > day)) invalid();
  }
  return scenario;
}

export async function foundryRequest(path, payload, signal) {
  let response;
  try {
    response = await fetch(`/api/foundry/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Autora-Client': '1' },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('The local Foundry service is unavailable. Start the portable launcher or npm run dev:api, then try again.');
  }
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('The local Foundry service did not return JSON. Start the updated launcher or npm run dev:api.');
  }
  if (!response.ok) throw new Error(body.detail || body.title || `Foundry request failed (${response.status}).`);
  return body;
}
