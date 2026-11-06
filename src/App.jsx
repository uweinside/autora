import { useEffect, useState } from 'react';
import { PublicClientApplication } from '@azure/msal-browser';
import { SCENARIOS } from './content.js';
import FoundrySetup from './FoundrySetup.jsx';
import { rosterSignature } from './generatedScenario.js';

const GRAPH_SCOPES = ['User.Read', 'Mail.Send', 'Calendars.ReadWrite'];
const CLIENT_ID = import.meta.env.VITE_AZURE_CLIENT_ID;
const EMPTY_SCENARIO = { id: 'empty', industry: 'custom', title: 'Generate a week to preview', description: 'No AI scenario generated yet.', week: [] };

function localDateValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(dateValue, days) {
  if (!dateValue) return '';
  const date = new Date(`${dateValue}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateValue(date);
}

function formatDate(dateValue) {
  if (!dateValue) return 'Choose a start date';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${dateValue}T12:00:00Z`));
}

function randomSenderAssignments(dayCount, accounts) {
  if (!accounts.length) return {};
  const assignments = Array.from({ length: dayCount }, (_, index) => accounts[index % accounts.length]);
  for (let index = assignments.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [assignments[index], assignments[randomIndex]] = [assignments[randomIndex], assignments[index]];
  }
  return Object.fromEntries(assignments.map((account, index) => [index + 1, account.homeAccountId]));
}

function App() {
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  const [scenarioMode, setScenarioMode] = useState('preset');
  const [generated, setGenerated] = useState(null);
  const [aiWorking, setAiWorking] = useState(false);
  const isAi = scenarioMode === 'ai';
  const presetScenario = SCENARIOS.find((item) => item.id === scenarioId);
  const scenario = isAi ? generated?.scenario || EMPTY_SCENARIO : presetScenario;
  const presetDayCount = presetScenario.week.length;
  const dayCount = scenario.week.length;
  const emailCount = scenario.week.reduce((total, day) => total + day.emails.length, 0);
  const meetingCount = scenario.week.reduce((total, day) => total + day.meetings.length, 0);
  const activityCount = emailCount + meetingCount;
  const [clientId, setClientId] = useState(() => CLIENT_ID || window.localStorage.getItem('msalClientId') || '');
  const [clientIdInput, setClientIdInput] = useState(CLIENT_ID || '');
  const [client, setClient] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [senderByDay, setSenderByDay] = useState({});
  const [authenticating, setAuthenticating] = useState(false);
  const [target, setTarget] = useState('');
  const [startDate, setStartDate] = useState(localDateValue());
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const batchLocked = busy || results.length > 0;
  const settingsLocked = batchLocked || aiWorking;
  const generatedStale = isAi && generated && (generated.invalidated || generated.signature !== rosterSignature(accounts));
  const aiReady = !isAi || (generated && !generatedStale);

  useEffect(() => {
    setSenderByDay(randomSenderAssignments(presetDayCount, accounts));
  }, [accounts, presetDayCount]);

  useEffect(() => {
    setGenerated((current) => current && !current.invalidated && current.signature !== rosterSignature(accounts)
      ? { ...current, invalidated: true } : current);
  }, [accounts]);

  useEffect(() => {
    if (!clientId) {
      setClient(null);
      setAccounts([]);
      return undefined;
    }

    let active = true;
    const application = new PublicClientApplication({
      auth: {
        clientId,
        authority: 'https://login.microsoftonline.com/common',
        redirectUri: window.location.origin,
      },
      cache: { cacheLocation: 'sessionStorage' },
    });

    application.initialize().then(() => {
      if (!active) return;
      const currentAccounts = application.getAllAccounts().slice(0, 3);
      if (currentAccounts[0]) application.setActiveAccount(currentAccounts[0]);
      setAccounts(currentAccounts);
      setClient(application);
      setMessage('');
    }).catch(() => {
      if (active) setMessage('Microsoft sign-in could not be initialized. Check the app registration settings.');
    });

    return () => {
      active = false;
    };
  }, [clientId]);

  const rows = scenario.week.map((entry, index) => ({
    ...entry,
    day: index + 1,
    date: addDays(startDate, index),
    emails: entry.emails.map((activity) => ({ ...activity, id: `${scenario.id}:${activity.sourceRef}` })),
    meetings: entry.meetings.map((activity) => ({ ...activity, id: `${scenario.id}:${activity.sourceRef}` })),
  }));
  const sentCount = results.filter((result) => result.status === 'sent').length;
  const failedCount = results.filter((result) => result.status === 'failed').length;
  const resultById = Object.fromEntries(results.map((result) => [result.id, result]));

  async function signIn() {
    if (!client || accounts.length >= 3 || settingsLocked || authenticating) return;
    setMessage('');
    setAuthenticating(true);
    try {
      const response = await client.loginPopup({ scopes: GRAPH_SCOPES, prompt: 'select_account' });
      client.setActiveAccount(response.account);
      const currentAccounts = client.getAllAccounts();
      const isExisting = currentAccounts.some((item) => item.homeAccountId === response.account.homeAccountId);
      if (!isExisting && accounts.length >= 3) {
        setMessage('The simulator supports up to three sender accounts.');
        return;
      }
      setAccounts(currentAccounts.slice(0, 3));
    } catch (error) {
      setMessage(error.message || 'Sign-in was cancelled or could not be completed.');
    } finally {
      setAuthenticating(false);
    }
  }

  async function removeAccount(accountToRemove) {
    if (!client || settingsLocked || authenticating) return;
    setAuthenticating(true);
    setMessage('');
    try {
      await client.logoutPopup({
        account: accountToRemove,
        postLogoutRedirectUri: window.location.origin,
      });
      const currentAccounts = client.getAllAccounts().slice(0, 3);
      client.setActiveAccount(currentAccounts[0] ?? null);
      setAccounts(currentAccounts);
    } catch (error) {
      setMessage(error.message || 'Could not remove this sender account.');
    } finally {
      setAuthenticating(false);
    }
  }

  function connectMicrosoftApp() {
    const value = clientIdInput.trim();
    if (!value) return;
    try {
      window.localStorage.setItem('msalClientId', value);
      setMessage('Connecting to Microsoft...');
      setClientId(value);
    } catch {
      setMessage('Could not save the client ID in this browser. Configure VITE_AZURE_CLIENT_ID in .env instead.');
    }
  }

  function changeClientId() {
    try {
      window.localStorage.removeItem('msalClientId');
      setClient(null);
      setAccounts([]);
      setSenderByDay({});
      setClientIdInput(clientId);
      setClientId('');
      setMessage('');
    } catch {
      setMessage('Could not update the saved client ID in this browser.');
    }
  }

  async function graphRequest(token, endpoint, payload) {
    const response = await fetch(`https://graph.microsoft.com/v1.0${endpoint}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const details = await response.json().catch(() => ({}));
      throw new Error(details.error?.message || `Microsoft Graph returned ${response.status}.`);
    }
  }

  async function sendBatch(event) {
    event.preventDefault();
    if (!client || !accounts.length || !target.trim() || !startDate || settingsLocked || authenticating || !aiReady) return;
    const recipient = target.trim();
    const tasks = rows.flatMap((row) => {
      const sender = accounts.find((item) => item.homeAccountId === senderByDay[row.day])
        || accounts[(row.day - 1) % accounts.length];
      return [
        ...row.emails.map((activity) => ({ id: activity.id, kind: 'email', activity, row, sender: isAi ? activitySender(activity) : sender })),
        ...row.meetings.map((activity) => ({ id: activity.id, kind: 'meeting', activity, row, sender: isAi ? activitySender(activity) : sender })),
      ];
    });
    if (tasks.some((task) => !task.sender)) {
      setMessage('A generated activity no longer has its configured sender. Regenerate the week before sending.');
      return;
    }
    const senderCount = new Set(tasks.map((task) => task.sender.homeAccountId)).size;
    const accepted = window.confirm(
      `Scenario: ${scenario.industry} - ${scenario.title}\n\nSend ${emailCount} emails and create ${meetingCount} calendar invitations for ${recipient} using ${senderCount} sender account${senderCount === 1 ? '' : 's'}? Activity will span ${formatDate(startDate)} through ${formatDate(addDays(startDate, dayCount - 1))}.`,
    );
    if (!accepted) return;

    setBusy(true);
    setMessage('');
    setResults(tasks.map(({ id, kind }) => ({ id, kind, status: 'pending' })));

    const tokensByAccount = new Map();
    const tokenErrorsByAccount = new Map();
    try {
      for (const task of tasks) {
        const accountId = task.sender.homeAccountId;
        try {
          if (!tokensByAccount.has(accountId) && !tokenErrorsByAccount.has(accountId)) {
            try {
              const tokenResponse = await client.acquireTokenSilent({ scopes: GRAPH_SCOPES, account: task.sender });
              tokensByAccount.set(accountId, tokenResponse.accessToken);
            } catch {
              const tokenResponse = await client.acquireTokenPopup({ scopes: GRAPH_SCOPES, account: task.sender });
              tokensByAccount.set(accountId, tokenResponse.accessToken);
            }
          }
          const token = tokensByAccount.get(accountId);
          if (!token) throw tokenErrorsByAccount.get(accountId) || new Error('Could not authorize this sender account.');

          if (task.kind === 'email') {
            await graphRequest(token, '/me/sendMail', {
              message: {
                subject: task.activity.subject,
                body: { contentType: 'Text', content: task.activity.body },
                toRecipients: [{ emailAddress: { address: recipient } }],
              },
              saveToSentItems: true,
            });
          } else {
            await graphRequest(token, '/me/events', {
              subject: task.activity.subject,
              body: { contentType: 'Text', content: task.activity.body },
              start: { dateTime: `${task.row.date}T${task.activity.startTime}:00`, timeZone: 'UTC' },
              end: { dateTime: `${task.row.date}T${task.activity.endTime}:00`, timeZone: 'UTC' },
              attendees: [{ emailAddress: { address: recipient }, type: 'required' }],
              showAs: 'busy',
            });
          }
          setResults((current) => current.map((result) => (
            result.id === task.id ? { ...result, status: 'sent' } : result
          )));
        } catch (error) {
          if (!tokensByAccount.has(accountId) && !tokenErrorsByAccount.has(accountId)) {
            tokenErrorsByAccount.set(accountId, error);
          }
          setResults((current) => current.map((result) => (
            result.id === task.id ? { ...result, status: 'failed', error: error.message } : result
          )));
        }
      }
    } finally {
      setBusy(false);
    }
  }

  function activitySender(activity) {
    const person = generated?.roster.find((item) => item.key === activity.senderKey);
    return accounts.find((account) => account.homeAccountId === person?.accountId);
  }

  function activityDetails(activity, meeting = false) {
    const person = isAi ? generated?.roster.find((item) => item.key === activity.senderKey) : null;
    const role = isAi ? scenario.stakeholders?.find((item) => item.key === activity.senderKey)?.role : '';
    return <details className="activity-details">
      <summary>{person ? `${meeting ? 'Organizer' : 'Sender'}: ${person.displayName} — ${role}` : `Read ${meeting ? 'meeting' : 'email'}`}</summary>
      {person && <p className="field-hint">{person.username}</p>}
      {person && activity.relatedSourceRefs?.length > 0 && <p className="field-hint">Related activities: {activity.relatedSourceRefs.join(', ')}</p>}
      <pre>{activity.body}</pre>
    </details>;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Autora activity simulator home">
          <span className="brand-mark">a</span>
          <span>fieldnotes<span className="brand-dot">.</span></span>
        </a>
        <span className="topbar-label">DEMO ACCOUNT STUDIO <span className="live-dot" /></span>
      </header>

      <main id="top">
        <section className="intro">
          <div className="intro-copy">
            <p className="eyebrow">FICTIONAL INDUSTRIES, EVERYDAY OPERATIONS</p>
            <h1>Give your demo<br /><em>a week of history.</em></h1>
            <p className="intro-description">Create a believable trail of project mail and calendar activity in your demo inbox. Review the week, sign in, and send it when you’re ready.</p>
          </div>
          <div className="week-stamp" aria-label={`One week, ${emailCount} emails, ${meetingCount} meetings`}>
            <span className="stamp-caption">ONE SCENARIO WEEK</span>
            <strong>{emailCount}<span> / </span>{meetingCount}</strong>
            <span className="stamp-foot">MESSAGES <i /> MEETINGS</span>
          </div>
        </section>

        <div className="content-grid">
          <section className="setup-panel" aria-labelledby="setup-title">
            <div className="section-heading">
              <span className="section-index">01</span>
              <div><h2 id="setup-title">Delivery setup</h2><p>Choose the account and destination.</p></div>
            </div>

            <form onSubmit={sendBatch}>
              <div className="field-block">
                <label className="field-label" htmlFor="scenario-mode">SCENARIO SOURCE</label>
                <select id="scenario-mode" value={scenarioMode} disabled={settingsLocked || authenticating}
                  onChange={(event) => setScenarioMode(event.target.value)}>
                  <option value="preset">Prebuilt scenario</option>
                  <option value="ai">AI-generated scenario</option>
                </select>
              </div>
              {!isAi && <>
              <div className="field-block">
                <label className="field-label" htmlFor="scenario">SCENARIO</label>
                <select id="scenario" value={scenarioId} onChange={(event) => setScenarioId(event.target.value)} disabled={batchLocked} aria-describedby="scenario-description scenario-counts">
                  {SCENARIOS.map((item) => <option key={item.id} value={item.id}>{item.industry} - {item.title}</option>)}
                </select>
                <p className="field-hint" id="scenario-description">{scenario.description}</p>
                <p className="field-hint" id="scenario-counts">{dayCount} days · {emailCount} emails · {meetingCount} appointments. Preview without signing in.</p>
                {batchLocked && <p className="field-hint">Reset the batch after sending finishes to change the scenario or delivery settings.</p>}
              </div>
              </>}

              <div className="field-block">
                <label className="field-label">SENDER ACCOUNT</label>
                {accounts.length > 0 ? (
                  <div className="account-roster">
                    {accounts.map((senderAccount) => (
                      <div className="signed-in" key={senderAccount.homeAccountId}>
                        <span className="account-avatar">{(senderAccount.name || senderAccount.username || 'M').slice(0, 1).toUpperCase()}</span>
                        <span className="account-details"><strong>{senderAccount.name || 'Microsoft account'}</strong><small>{senderAccount.username}</small></span>
                        <button className="text-button" type="button" onClick={() => removeAccount(senderAccount)} disabled={settingsLocked || authenticating}>Remove</button>
                      </div>
                    ))}
                    <button className="add-account-button" type="button" onClick={signIn} disabled={!client || settingsLocked || authenticating || accounts.length >= 3}>
                      <span aria-hidden="true">+</span> {authenticating ? 'Signing in...' : 'Add sender account'} <small>{accounts.length}/3</small>
                    </button>
                  </div>
                ) : clientId ? (
                  <>
                    <button className="sign-in-button" type="button" onClick={signIn} disabled={!client || settingsLocked || authenticating}>
                      <span className="ms-mark" aria-hidden="true"><i /><i /><i /><i /></span>
                      {client ? 'Sign in with Microsoft' : 'Connecting to Microsoft...'}
                      <span className="button-arrow">↗</span>
                    </button>
                    {!client && <button className="text-button change-id-button" type="button" onClick={changeClientId}>Change app client ID</button>}
                  </>
                ) : (
                  <div className="client-setup">
                    <label className="field-label" htmlFor="client-id">MICROSOFT APP CLIENT ID</label>
                    <div className="client-id-row">
                      <input id="client-id" type="text" autoComplete="off" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" value={clientIdInput} onChange={(event) => setClientIdInput(event.target.value)} />
                      <button className="connect-button" type="button" onClick={connectMicrosoftApp} disabled={!clientIdInput.trim() || busy}>Connect</button>
                    </div>
                    <p className="field-hint">Register an app supporting work, school, and personal Microsoft accounts. <a href="/README.md#microsoft-setup">View setup steps</a></p>
                  </div>
                )}
                <p className="field-hint">Up to three work, school, or personal Microsoft accounts with Outlook mailboxes. {isAi ? 'These are your stakeholders. Roster changes require regenerating the scenario.' : 'Sender assignments reshuffle when the roster changes.'}</p>
              </div>

              {isAi && <FoundrySetup accounts={accounts} locked={batchLocked} authenticating={authenticating}
                onGenerated={setGenerated} onWorkingChange={setAiWorking} />}
              {generatedStale && <div className="message-banner" role="alert">Sender roster changed. This preview is out of date; regenerate the week before sending.</div>}

              <div className="field-block">
                <label className="field-label" htmlFor="target-email">RECIPIENT</label>
                <input id="target-email" type="email" autoComplete="email" placeholder="demo@example.com" value={target} onChange={(event) => setTarget(event.target.value)} required disabled={batchLocked} />
                <p className="field-hint">Calendar invitations go to this address too.</p>
              </div>

              <div className="field-block date-block">
                <label className="field-label" htmlFor="start-date">FIRST DAY OF THE WEEK</label>
                <input id="start-date" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required disabled={batchLocked} />
                <p className="field-hint">Seven consecutive calendar days, appointments at UTC.</p>
              </div>

              <div className="send-area">
                <button className="send-button" type="submit" disabled={!accounts.length || !target.trim() || !startDate || settingsLocked || authenticating || !aiReady}>
                  <span>{busy ? 'Sending activity...' : results.length ? 'Batch complete; reset to run again' : 'Send week to demo account'}</span>
                  <span aria-hidden="true">↗</span>
                </button>
                <p className="send-note">{emailCount} emails and {meetingCount} calendar invitations. Emails send immediately.</p>
                {results.length > 0 && !busy && <button className="reset-button" type="button" onClick={() => { setResults([]); setMessage(''); }}>Start another run</button>}
                {results.length > 0 && !busy && <p className="field-hint">Reset clears local status only. It does not delete sent mail or appointments. Sending again creates another batch.</p>}
              </div>
            </form>

            {message && <div className="message-banner" role="status">{message}</div>}
            {results.length > 0 && <div className="run-status" role="status">
              <strong>{busy ? 'Batch in progress' : failedCount ? 'Batch finished with errors' : 'Week sent'}</strong>
              <span>{sentCount} of {activityCount} actions sent{failedCount ? ` · ${failedCount} failed` : ''}</span>
            </div>}
          </section>

          <section className="preview-panel" aria-labelledby="preview-title">
            <div className="section-heading preview-heading">
              <span className="section-index">02</span>
              <div><h2 id="preview-title">The {scenario.industry} week</h2><p>{scenario.title}</p></div>
              <span className="preview-count">{emailCount} MAIL / {meetingCount} MEET</span>
            </div>
            <div className="day-list">
              {rows.map((row) => {
                const sender = accounts.find((item) => item.homeAccountId === senderByDay[row.day])
                  || (accounts.length ? accounts[(row.day - 1) % accounts.length] : null);
                return (
                  <article className="day-row" key={row.day}>
                    <div className="day-marker"><span>{String(row.day).padStart(2, '0')}</span><i /></div>
                    <div className="day-content">
                      <div className="day-meta"><span>{formatDate(row.date)}</span><span className="day-tag">DAY {row.day} · {row.emails.length} MAIL / {row.meetings.length} MEET</span></div>
                      <div className="day-activities">
                        {row.emails.map((activity) => {
                          const result = resultById[activity.id];
                          return <div className="activity-item" key={activity.sourceRef}>
                            <span className="activity-type">MAIL</span>
                            <span className="source-ref">{activity.sourceRef}</span>
                            <span className="activity-title" title={activity.subject}>{activity.subject}</span>
                            {result && <span className={`activity-status ${result.status}`}>{result.status === 'sent' ? 'SENT' : result.status === 'failed' ? 'FAILED' : 'WAIT'}</span>}
                            {result?.error && <span className="activity-error" title={result.error}>{result.error}</span>}
                            {activityDetails(activity)}
                          </div>;
                        })}
                        {row.meetings.map((activity) => {
                          const result = resultById[activity.id];
                          return <div className="activity-item" key={activity.sourceRef}>
                            <span className="activity-type meeting">MEET</span>
                            <span className="source-ref">{activity.sourceRef}</span>
                            <span className="activity-title" title={activity.subject}>{activity.subject}</span>
                            <time className="activity-time">{activity.startTime} UTC</time>
                            {result && <span className={`activity-status ${result.status}`}>{result.status === 'sent' ? 'SENT' : result.status === 'failed' ? 'FAILED' : 'WAIT'}</span>}
                            {result?.error && <span className="activity-error" title={result.error}>{result.error}</span>}
                            {activityDetails(activity, true)}
                          </div>;
                        })}
                      </div>
                      {!isAi && accounts.length > 0 && <div className="day-sender"><span>SENDER</span><strong>{sender?.username}</strong></div>}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="preview-footer"><span className="footer-rule" /><span>{scenario.industry.toUpperCase()} · INTERNAL WORKING WEEK</span><span className="footer-rule" /></div>
          </section>
        </div>

        <footer className="page-footer"><span>FIELDNOTES / ACTIVITY SIMULATOR</span><span>FICTIONAL PROJECT CONTENT · MICROSOFT GRAPH</span></footer>
      </main>
    </div>
  );
}

export default App;