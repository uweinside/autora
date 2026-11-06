// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { SCENARIOS } from './content.js';
import { generatedScenarioFixture } from './test/generatedScenarioFixture.js';

const { account, microsoft } = vi.hoisted(() => {
  const account = { homeAccountId: 'sender-1', username: 'sender@example.com', name: 'Demo Sender' };
  return {
    account,
    microsoft: {
      initialize: vi.fn(),
      getAllAccounts: vi.fn(),
      setActiveAccount: vi.fn(),
      acquireTokenSilent: vi.fn(),
      acquireTokenPopup: vi.fn(),
      loginPopup: vi.fn(),
      logoutPopup: vi.fn(),
    },
  };
});

vi.mock('@azure/msal-browser', () => ({
  PublicClientApplication: vi.fn(function () { return microsoft; }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.localStorage.setItem('msalClientId', 'test-client-id');
  microsoft.initialize.mockResolvedValue(undefined);
  microsoft.getAllAccounts.mockReturnValue([account]);
  microsoft.acquireTokenSilent.mockResolvedValue({ accessToken: 'test-token' });
  microsoft.acquireTokenPopup.mockResolvedValue({ accessToken: 'test-token' });
  microsoft.logoutPopup.mockResolvedValue(undefined);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});

describe('Foundry generation and sender-backed stakeholders', () => {
  const second = { homeAccountId: 'sender-2', username: 'second@example.com', name: 'Second Sender' };
  const third = { homeAccountId: 'sender-3', username: 'third@example.com', name: 'Third Sender' };

  async function prepareAi(accounts = [account, second, third], useCase = 'Evaluate datacenters on existing power-station sites.') {
    microsoft.getAllAccounts.mockReturnValue(accounts);
    fetch.mockImplementation(async (url) => {
      if (url === '/api/foundry/connect') return { ok: true, json: async () => ({ connectionId: 'local-connection' }) };
      if (url === '/api/foundry/generate') return { ok: true, json: async () => generatedScenarioFixture(accounts.map((_sender, index) => `s${index + 1}`)) };
      return { ok: true };
    });
    render(<App />);
    await screen.findAllByText(account.username);
    fireEvent.change(screen.getByLabelText('SCENARIO SOURCE'), { target: { value: 'ai' } });
    for (const [label, value] of [
      ['FOUNDRY RESOURCE ENDPOINT', 'https://demo.openai.azure.com'],
      ['MODEL DEPLOYMENT', 'demo-model'],
      ['FOUNDRY TENANT ID', '00000000-0000-0000-0000-000000000001'],
    ]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect using Azure CLI' }));
    await screen.findByText(/Connected using Azure CLI/);
    fireEvent.change(screen.getByLabelText('INDUSTRY'), { target: { value: 'Energy & Utilities' } });
    fireEvent.change(screen.getByLabelText('SPECIFIC USE CASE (OPTIONAL)'), { target: { value: useCase } });
    fireEvent.change(screen.getByLabelText('RECIPIENT'), { target: { value: 'recipient@example.com' } });
    fireEvent.change(screen.getByLabelText('FIRST DAY OF THE WEEK'), { target: { value: '2026-12-29' } });
  }

  async function generate() {
    fireEvent.click(screen.getByRole('button', { name: 'Generate week' }));
    await screen.findByText(/Week generated/);
  }

  it('migrates saved browser-flow settings without sending or retaining the old Foundry client ID', async () => {
    window.localStorage.setItem('autoraFoundrySettings', JSON.stringify({
      endpoint: 'https://demo.openai.azure.com',
      deployment: 'demo-model',
      tenantId: '00000000-0000-0000-0000-000000000001',
      clientId: 'obsolete-foundry-client-id',
    }));
    await prepareAi([account]);
    expect(screen.queryByText(/Could not load saved Foundry settings/)).toBeNull();
    expect(fetch.mock.calls[0][1].body).not.toContain('clientId');
    expect(window.localStorage.getItem('autoraFoundrySettings')).not.toContain('clientId');
  });

  it('reports CLI authentication failures and disables generation after a failed reconnect', async () => {
    await prepareAi([account]);
    await generate();
    fetch.mockResolvedValueOnce({ ok: false, json: async () => ({
      detail: 'Run az login --tenant <your-tenant-id>, then connect again.',
    }) });
    fireEvent.click(screen.getByRole('button', { name: 'Connect using Azure CLI' }));
    await screen.findByText(/Run az login --tenant/);
    expect(screen.getByRole('button', { name: 'Generate week' }).disabled).toBe(true);
    expect(screen.getByText('Power-station site evaluation')).toBeTruthy();
    expect(microsoft.loginPopup).not.toHaveBeenCalled();
  });

  it('checks the CLI session without a browser prompt and ignores a cancelled connection result', async () => {
    await prepareAi([account]);
    let finish;
    fetch.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    fireEvent.click(screen.getByRole('button', { name: 'Connect using Azure CLI' }));
    expect(screen.getByRole('button', { name: 'Checking Azure CLI session...' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel AI operation' }));
    await act(async () => finish({ ok: true, json: async () => ({ connectionId: 'cancelled-connection' }) }));
    expect(screen.getByRole('button', { name: 'Generate week' }).disabled).toBe(true);
    expect(microsoft.loginPopup).not.toHaveBeenCalled();
  });

  it('generates with names and aliases only, then delivers every item through its exact sender', async () => {
    await prepareAi();
    const connection = fetch.mock.calls.find(([url]) => url.endsWith('/connect'));
    expect(JSON.parse(connection[1].body)).toEqual({
      endpoint: 'https://demo.openai.azure.com',
      deployment: 'demo-model',
      tenantId: '00000000-0000-0000-0000-000000000001',
    });
    expect(screen.queryByLabelText('FOUNDRY APP CLIENT ID')).toBeNull();
    expect(microsoft.loginPopup).not.toHaveBeenCalled();
    await generate();
    const generation = fetch.mock.calls.find(([url]) => url.endsWith('/generate'));
    expect(JSON.parse(generation[1].body)).toEqual({
      connectionId: 'local-connection',
      industry: 'Energy & Utilities',
      useCase: 'Evaluate datacenters on existing power-station sites.',
      stakeholders: [
        { key: 's1', displayName: account.name },
        { key: 's2', displayName: second.name },
        { key: 's3', displayName: third.name },
      ],
    });
    expect(generation[1].body).not.toContain('@');
    expect(generation[1].body).not.toContain('sender-');
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(microsoft.acquireTokenSilent).not.toHaveBeenCalled();
    expect(window.confirm).not.toHaveBeenCalled();
    expect(screen.getAllByText('Sender: Demo Sender — Programme lead').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Organizer: Third Sender — Site lead').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Related activities: AI-MAIL-01').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.day-sender')).toHaveLength(0);
    microsoft.acquireTokenSilent.mockImplementation(async ({ account: sender }) => ({ accessToken: `token-${sender.homeAccountId}` }));
    submitBatch();
    await screen.findByText('Week sent');
    const graphCalls = fetch.mock.calls.filter(([url]) => url.startsWith('https://graph.'));
    const fixture = generatedScenarioFixture(['s1', 's2', 's3']);
    const activities = fixture.week.flatMap((day) => [...day.emails, ...day.meetings]);
    expect(graphCalls).toHaveLength(18);
    graphCalls.forEach(([_url, options], index) => {
      const sender = [account, second, third][Number(activities[index].senderKey.slice(1)) - 1];
      expect(options.headers.Authorization.endsWith(`token-${sender.homeAccountId}`)).toBe(true);
      const payload = JSON.parse(options.body);
      const body = payload.message?.body ?? payload.body;
      expect(body.content).toBe(activities[index].body);
      expect(body.content.trim().split(/\s+/).length).toBeGreaterThanOrEqual(payload.message ? 150 : 120);
      expect(body.content).not.toMatch(/\bAI-(?:MAIL|MTG)-\d+\b|^\s*(Owner|Source|Related)\s*:/im);
    });
    expect(screen.getByLabelText('SCENARIO SOURCE').disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Generate week' }).disabled).toBe(true);
  });

  it('allows industry-only generation and preserves recipient and dates', async () => {
    await prepareAi([account], '');
    await generate();
    const generation = fetch.mock.calls.find(([url]) => url.endsWith('/generate'));
    expect(JSON.parse(generation[1].body).useCase).toBeNull();
    expect(screen.getByLabelText('RECIPIENT').value).toBe('recipient@example.com');
    expect(screen.getByLabelText('FIRST DAY OF THE WEEK').value).toBe('2026-12-29');
  });

  it('invalidates the preview on roster changes, even if a removed sender is added back', async () => {
    await prepareAi([account, second]);
    await generate();
    microsoft.getAllAccounts.mockReturnValue([account]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[1]);
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(true);
    microsoft.getAllAccounts.mockReturnValue([account, second]);
    microsoft.loginPopup.mockResolvedValue({ account: second });
    fireEvent.click(screen.getByRole('button', { name: /Add sender account/ }));
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Remove' })).toHaveLength(2));
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(true);
    await generate();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(false);
  });

  it('preserves the reviewed preview on failure and never silently falls back to preset content', async () => {
    await prepareAi([account]);
    await generate();
    fetch.mockResolvedValueOnce({ ok: false, json: async () => ({ detail: 'Foundry quota exceeded. Try later.' }) });
    fireEvent.click(screen.getByRole('button', { name: 'Generate week' }));
    await screen.findByText('Foundry quota exceeded. Try later.');
    expect(screen.getByRole('heading', { name: 'The Energy & Utilities week' })).toBeTruthy();
    expect(document.querySelectorAll('.source-ref')).toHaveLength(18);
    expect(fetch.mock.calls.filter(([url]) => url.startsWith('https://graph.'))).toHaveLength(0);
  });

  it('rejects short or technically annotated generation without replacing the reviewed preview', async () => {
    await prepareAi([account]);
    await generate();
    for (const fault of ['short', 'footer']) {
      const invalid = generatedScenarioFixture();
      invalid.title = 'Invalid replacement';
      if (fault === 'short') invalid.week[0].emails[0].body = 'Please review the revised draft.';
      else invalid.week[0].meetings[0].body += '\nSource: AI-MTG-01';
      fetch.mockResolvedValueOnce({ ok: true, json: async () => invalid });
      fireEvent.click(screen.getByRole('button', { name: 'Generate week' }));
      await screen.findByText(/invalid or incorrectly assigned scenario/);
      expect(screen.queryByText('Invalid replacement')).toBeNull();
      expect(screen.getByText('Power-station site evaluation')).toBeTruthy();
      expect(document.querySelectorAll('.source-ref')).toHaveLength(18);
    }
    expect(fetch.mock.calls.filter(([url]) => url.startsWith('https://graph.'))).toHaveLength(0);
  });

  it('locks roster and delivery during generation, and ignores a late cancelled result', async () => {
    await prepareAi([account]);
    await generate();
    let finish;
    fetch.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate week' }));
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Remove' }).disabled).toBe(true);
    expect(screen.getByLabelText('SCENARIO SOURCE').disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel AI operation' }));
    await act(async () => finish({
      ok: true,
      json: async () => ({ ...generatedScenarioFixture(), title: 'Late cancelled generation' }),
    }));
    expect(screen.queryByText('Late cancelled generation')).toBeNull();
    expect(screen.getByText('Power-station site evaluation')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(false);
  });

  it('requires a valid sender roster and generated week before enabling delivery', async () => {
    microsoft.getAllAccounts.mockReturnValue([]);
    render(<App />);
    fireEvent.change(screen.getByLabelText('SCENARIO SOURCE'), { target: { value: 'ai' } });
    expect(screen.getByRole('button', { name: 'Generate week' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(true);
    expect(screen.getByText(/Add sender accounts with display names/)).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('rejects an incorrectly assigned generated response instead of enabling send', async () => {
    await prepareAi([account]);
    const invalid = generatedScenarioFixture();
    invalid.week[0].emails[0].senderKey = 's3';
    fetch.mockResolvedValueOnce({ ok: true, json: async () => invalid });
    fireEvent.click(screen.getByRole('button', { name: 'Generate week' }));
    await screen.findByText(/invalid or incorrectly assigned scenario/);
    expect(screen.getByRole('button', { name: /Send week to demo account/ }).disabled).toBe(true);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function prepareBatch(scenarioId = 'utilities') {
  render(<App />);
  await screen.findAllByText(account.username);
  fireEvent.change(screen.getByLabelText('SCENARIO'), { target: { value: scenarioId } });
  fireEvent.change(screen.getByLabelText('RECIPIENT'), { target: { value: 'recipient@example.com' } });
  fireEvent.change(screen.getByLabelText('FIRST DAY OF THE WEEK'), { target: { value: '2026-12-29' } });
}

function submitBatch() {
  fireEvent.click(screen.getByRole('button', { name: /Send week to demo account/ }));
}

describe('scenario selection and delivery', () => {
  it('allows previewing all three scenarios without sign-in or Graph requests', () => {
    window.localStorage.clear();
    render(<App />);
    const selector = screen.getByLabelText('SCENARIO');
    expect(selector.value).toBe('utilities');
    expect(selector.options).toHaveLength(3);

    for (const scenario of SCENARIOS) {
      fireEvent.change(selector, { target: { value: scenario.id } });
      expect(screen.getByRole('heading', { name: `The ${scenario.industry} week` })).toBeTruthy();
      expect(screen.getByText(scenario.description)).toBeTruthy();
      const emailCount = scenario.week.reduce((total, day) => total + day.emails.length, 0);
      const meetingCount = scenario.week.reduce((total, day) => total + day.meetings.length, 0);
      expect(screen.getByText(`${emailCount} MAIL / ${meetingCount} MEET`)).toBeTruthy();
      const visibleRefs = [...document.querySelectorAll('.source-ref')].map((element) => element.textContent);
      expect(visibleRefs).toEqual(scenario.week.flatMap((day) => [...day.emails, ...day.meetings].map((activity) => activity.sourceRef)));
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(window.confirm).not.toHaveBeenCalled();
    expect(microsoft.initialize).not.toHaveBeenCalled();
  });

  it.each(SCENARIOS)('sends only $industry content with selected dates, recipient, and counts', async (scenario) => {
    await prepareBatch(scenario.id);
    submitBatch();
    await screen.findByText('Week sent');
    const emailCount = scenario.week.reduce((total, day) => total + day.emails.length, 0);
    const meetingCount = scenario.week.reduce((total, day) => total + day.meetings.length, 0);
    const total = emailCount + meetingCount;
    expect(fetch).toHaveBeenCalledTimes(total);
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining(`Scenario: ${scenario.industry} - ${scenario.title}`));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining(`Send ${emailCount} emails and create ${meetingCount} calendar invitations`));
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('Tue, Dec 29 through Mon, Jan 4'));
    expect(screen.getByText(`${total} of ${total} actions sent`)).toBeTruthy();

    const expectedTasks = scenario.week.flatMap((day, index) => [
      ...day.emails.map((activity) => ({ kind: 'email', activity, index })),
      ...day.meetings.map((activity) => ({ kind: 'meeting', activity, index })),
    ]);
    for (const [index, task] of expectedTasks.entries()) {
      const [url, options] = fetch.mock.calls[index];
      const payload = JSON.parse(options.body);
      expect(options.method).toBe('POST');
      expect(options.headers.Authorization).toBe('Bearer test-token');
      if (task.kind === 'email') {
        expect(url).toBe('https://graph.microsoft.com/v1.0/me/sendMail');
        expect(payload).toEqual({
          message: {
            subject: task.activity.subject,
            body: { contentType: 'Text', content: task.activity.body },
            toRecipients: [{ emailAddress: { address: 'recipient@example.com' } }],
          },
          saveToSentItems: true,
        });
      } else {
        const date = new Date(Date.UTC(2026, 11, 29 + task.index)).toISOString().slice(0, 10);
        expect(url).toBe('https://graph.microsoft.com/v1.0/me/events');
        expect(payload).toEqual({
          subject: task.activity.subject,
          body: { contentType: 'Text', content: task.activity.body },
          start: { dateTime: `${date}T${task.activity.startTime}:00`, timeZone: 'UTC' },
          end: { dateTime: `${date}T${task.activity.endTime}:00`, timeZone: 'UTC' },
          attendees: [{ emailAddress: { address: 'recipient@example.com' }, type: 'required' }],
          showAs: 'busy',
        });
      }
    }
    expect(microsoft.acquireTokenSilent).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('.activity-status.sent')).toHaveLength(total);
  });

  it('keeps recipient, start date, and balanced sender assignments when switching scenarios', async () => {
    const accounts = [account, { homeAccountId: 'sender-2', username: 'second@example.com' }, { homeAccountId: 'sender-3', username: 'third@example.com' }];
    microsoft.getAllAccounts.mockReturnValue(accounts);
    await prepareBatch();
    const senderNames = () => [...document.querySelectorAll('.day-sender strong')].map((element) => element.textContent);
    const originalSenders = senderNames();
    expect(originalSenders).toHaveLength(7);
    const counts = accounts.map((sender) => originalSenders.filter((name) => name === sender.username).length);
    expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    fireEvent.change(screen.getByLabelText('SCENARIO'), { target: { value: 'retail' } });
    expect(senderNames()).toEqual(originalSenders);
    expect(screen.getByLabelText('RECIPIENT').value).toBe('recipient@example.com');
    expect(screen.getByLabelText('FIRST DAY OF THE WEEK').value).toBe('2026-12-29');
    submitBatch();
    await screen.findByText('Week sent');
    expect(window.confirm).toHaveBeenCalledWith(expect.stringContaining('using 3 sender accounts'));
    expect(microsoft.acquireTokenSilent.mock.calls.map(([request]) => request.account.homeAccountId).sort()).toEqual(accounts.map((sender) => sender.homeAccountId).sort());
  });

  it('does nothing when confirmation is cancelled and leaves selection available', async () => {
    window.confirm.mockReturnValue(false);
    await prepareBatch('retail');
    submitBatch();
    expect(fetch).not.toHaveBeenCalled();
    expect(screen.getByLabelText('SCENARIO').disabled).toBe(false);
    expect(screen.queryByText('Start another run')).toBeNull();
  });

  it('locks batch settings until reset, then clears status without deleting delivered activity', async () => {
    let finishRequest;
    fetch.mockImplementationOnce(() => new Promise((resolve) => { finishRequest = resolve; }));
    await prepareBatch();
    submitBatch();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    for (const label of ['SCENARIO', 'RECIPIENT', 'FIRST DAY OF THE WEEK']) {
      expect(screen.getByLabelText(label).disabled).toBe(true);
    }
    expect(screen.queryByText('Start another run')).toBeNull();
    await act(async () => { finishRequest({ ok: true }); });
    await screen.findByText('Week sent');
    expect(screen.getByLabelText('SCENARIO').disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Remove' }).disabled).toBe(true);
    fireEvent.submit(document.querySelector('form'));
    expect(fetch).toHaveBeenCalledTimes(18);
    fireEvent.click(screen.getByRole('button', { name: 'Start another run' }));
    expect(screen.getByLabelText('SCENARIO').disabled).toBe(false);
    expect(screen.getByLabelText('RECIPIENT').disabled).toBe(false);
    expect(screen.getByLabelText('FIRST DAY OF THE WEEK').disabled).toBe(false);
    expect(document.querySelectorAll('.activity-status')).toHaveLength(0);
    expect(fetch).toHaveBeenCalledTimes(18);
    fireEvent.change(screen.getByLabelText('SCENARIO'), { target: { value: 'retail' } });
    submitBatch();
    await screen.findByText('Week sent');
    expect(screen.getByText('16 of 16 actions sent')).toBeTruthy();
    expect(document.querySelectorAll('.activity-status.sent')).toHaveLength(16);
    expect(fetch).toHaveBeenCalledTimes(34);
  });

  it('reports individual delivery errors and keeps selection locked until reset', async () => {
    fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: { message: 'Test mailbox rejected this message.' } }),
    });
    await prepareBatch('automotive');
    submitBatch();
    await screen.findByText('Batch finished with errors');
    expect(screen.getByText('18 of 19 actions sent · 1 failed')).toBeTruthy();
    expect(screen.getByText('Test mailbox rejected this message.')).toBeTruthy();
    expect(document.querySelectorAll('.activity-status.failed')).toHaveLength(1);
    expect(screen.getByLabelText('SCENARIO').disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Start another run' }));
    fireEvent.change(screen.getByLabelText('SCENARIO'), { target: { value: 'utilities' } });
    expect(document.querySelectorAll('.activity-status')).toHaveLength(0);
    expect(screen.queryByText('Test mailbox rejected this message.')).toBeNull();
  });
});
