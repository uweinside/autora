import { describe, expect, it } from 'vitest';
import { SCENARIOS } from './content.js';

describe('industry scenario catalog', () => {
  it('contains exactly the three requested industries, with Utilities first', () => {
    expect(SCENARIOS.map((scenario) => scenario.industry)).toEqual(['Utilities', 'Retail', 'Automotive']);
    expect(new Set(SCENARIOS.map((scenario) => scenario.id)).size).toBe(SCENARIOS.length);
  });

  it.each([
    ['utilities', 14, 4],
    ['retail', 12, 4],
    ['automotive', 14, 5],
  ])('%s has the documented activity counts', (id, emails, meetings) => {
    const { week } = SCENARIOS.find((scenario) => scenario.id === id);
    expect(week.flatMap((day) => day.emails)).toHaveLength(emails);
    expect(week.flatMap((day) => day.meetings)).toHaveLength(meetings);
  });

  it.each(SCENARIOS)('$industry contains a complete, self-contained seven-day story', (scenario) => {
    expect(scenario.id).toMatch(/^[a-z]+$/);
    expect(scenario.title.trim()).not.toBe('');
    expect(scenario.description.trim()).not.toBe('');
    expect(scenario.week).toHaveLength(7);
    const activities = scenario.week.flatMap((day) => [...day.emails, ...day.meetings]);
    const refs = new Set(activities.map((activity) => activity.sourceRef));
    expect(refs.size).toBe(activities.length);

    for (const day of scenario.week) {
      expect(day.emails.length).toBeGreaterThan(0);
      for (const activity of [...day.emails, ...day.meetings]) {
        expect(activity.subject).toMatch(new RegExp(`^${scenario.industry} \\| .+`));
        expect(activity.body).toContain(`Source: ${activity.sourceRef}`);
        const references = activity.body.match(/\b(?:UTL|RTL|AUT)-(?:MAIL|MTG)-\d{2}\b/g) || [];
        for (const reference of references) expect(refs.has(reference), reference).toBe(true);
      }
      for (const email of day.emails) expect(email.sourceRef).toMatch(/^[A-Z]{3}-MAIL-\d{2}$/);
      for (const meeting of day.meetings) {
        expect(meeting.sourceRef).toMatch(/^[A-Z]{3}-MTG-\d{2}$/);
        expect(meeting.startTime).toMatch(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
        expect(meeting.endTime).toMatch(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
        expect(meeting.startTime < meeting.endTime).toBe(true);
      }
    }
  });

  it('does not share content or source references between scenarios', () => {
    const activities = SCENARIOS.flatMap((scenario) => scenario.week.flatMap((day) => [...day.emails, ...day.meetings]));
    expect(new Set(activities.map((activity) => activity.sourceRef)).size).toBe(activities.length);
    expect(new Set(activities.map((activity) => activity.body)).size).toBe(activities.length);
  });
});
