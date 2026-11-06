// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.jsx';
import { SCENARIOS } from './content.js';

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
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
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
