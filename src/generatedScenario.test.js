import { describe, expect, it } from 'vitest';
import { rosterSignature, senderRoster, validateGeneratedScenario } from './generatedScenario.js';
import { generatedScenarioFixture } from './test/generatedScenarioFixture.js';

const accounts = [
  { homeAccountId: 'private-b', name: 'Second Sender', username: 'second@example.com' },
  { homeAccountId: 'private-a', name: 'First Sender', username: 'first@example.com' },
];

describe('generated scenario contract', () => {
  it('creates stable opaque aliases, independent of account order', () => {
    expect(senderRoster(accounts)).toEqual([
      { key: 's1', displayName: 'First Sender', accountId: 'private-a', username: 'first@example.com' },
      { key: 's2', displayName: 'Second Sender', accountId: 'private-b', username: 'second@example.com' },
    ]);
    expect(rosterSignature(accounts)).toBe(rosterSignature([...accounts].reverse()));
    expect(rosterSignature(accounts)).not.toBe(rosterSignature(accounts.slice(1)));
  });

  it('accepts a substantial sender-bound week with technical references only in metadata', () => {
    const scenario = generatedScenarioFixture(['s1', 's2']);
    expect(validateGeneratedScenario(scenario, 'Energy & Utilities', senderRoster(accounts))).toBe(scenario);
    for (const day of scenario.week) {
      for (const activity of [...day.emails, ...day.meetings]) {
        expect(activity.body).not.toMatch(/\bAI-(?:MAIL|MTG)-\d+\b|^\s*(Owner|Source|Related)\s*:/im);
      }
    }
    expect(scenario.week[1].emails[0].relatedSourceRefs).toEqual(['AI-MAIL-01']);
  });

  it.each([
    ['emails', 149, false],
    ['emails', 150, true],
    ['meetings', 119, false],
    ['meetings', 120, true],
  ])('enforces the %s minimum at %i words', (kind, words, valid) => {
    const scenario = generatedScenarioFixture(['s1', 's2']);
    scenario.week[0][kind][0].body = Array(words).fill('detail').join(' \n');
    const validate = () => validateGeneratedScenario(scenario, 'Energy & Utilities', senderRoster(accounts));
    if (valid) expect(validate()).toBe(scenario);
    else expect(validate).toThrow(/invalid/);
  });

  it.each([4000, 4001])('enforces the body character limit at %i characters', (length) => {
    const scenario = generatedScenarioFixture(['s1', 's2']);
    const prefix = 'detail '.repeat(150);
    scenario.week[0].emails[0].body = prefix + 'x'.repeat(length - prefix.length);
    const validate = () => validateGeneratedScenario(scenario, 'Energy & Utilities', senderRoster(accounts));
    if (length === 4000) expect(validate()).toBe(scenario);
    else expect(validate).toThrow(/invalid/);
  });

  it.each([
    ['missing day', (scenario) => scenario.week.pop()],
    ['wrong counts', (scenario) => scenario.week[0].emails.pop()],
    ['unknown sender', (scenario) => { scenario.week[0].emails[0].senderKey = 's3'; }],
    ['duplicate source', (scenario) => { scenario.week[0].emails[1].sourceRef = 'AI-MAIL-01'; }],
    ['future reference', (scenario) => { scenario.week[0].emails[0].relatedSourceRefs = ['AI-MAIL-14']; }],
    ['invalid times', (scenario) => { scenario.week[0].meetings[0].endTime = '08:00'; }],
    ['wrong industry', (scenario) => { scenario.industry = 'Retail'; }],
    ['invented stakeholder', (scenario) => { scenario.stakeholders[1].key = 's3'; }],
    ['empty role', (scenario) => { scenario.stakeholders[0].role = ''; }],
    ['owner footer', (scenario) => { scenario.week[0].emails[0].body += '\nOwner: First Sender'; }],
    ['source footer', (scenario) => { scenario.week[0].emails[0].body += '\nsource: internal reference'; }],
    ['related footer', (scenario) => { scenario.week[0].meetings[0].body += '\nRelated: earlier correspondence'; }],
    ['technical ID in prose', (scenario) => { scenario.week[0].emails[0].body += '\nSee AI-MAIL-01 for details.'; }],
    ['technical ID in subject', (scenario) => { scenario.week[0].emails[0].subject += ' AI-MAIL-01'; }],
    ['brief email', (scenario) => { scenario.week[0].emails[0].body = 'Please review the revised draft.'; }],
    ['brief invitation', (scenario) => { scenario.week[0].meetings[0].body = 'Discuss the next steps.'; }],
  ])('rejects %s', (_name, mutate) => {
    const scenario = generatedScenarioFixture(['s1', 's2']);
    mutate(scenario);
    expect(() => validateGeneratedScenario(scenario, 'Energy & Utilities', senderRoster(accounts))).toThrow(/invalid/);
  });
});
