import { useEffect, useRef, useState } from 'react';
import { foundryRequest, rosterSignature, senderRoster, validateGeneratedScenario } from './generatedScenario.js';

const EMPTY_SETTINGS = { endpoint: '', deployment: '', tenantId: '' };
const SETTINGS_KEY = 'autoraFoundrySettings';

function readSettings() {
  try {
    const saved = window.localStorage.getItem(SETTINGS_KEY);
    if (!saved) return { settings: EMPTY_SETTINGS, error: '' };
    const parsed = JSON.parse(saved);
    if (!parsed || Object.keys(EMPTY_SETTINGS).some((key) => typeof parsed[key] !== 'string')) {
      throw new Error('Invalid settings');
    }
    return { settings: Object.fromEntries(Object.keys(EMPTY_SETTINGS).map((key) => [key, parsed[key]])), error: '' };
  } catch {
    return { settings: EMPTY_SETTINGS, error: 'Could not load saved Foundry settings. Enter the connection settings again.' };
  }
}

export default function FoundrySetup({ accounts, locked, authenticating, onGenerated, onWorkingChange }) {
  const [saved] = useState(readSettings);
  const [settings, setSettings] = useState(saved.settings);
  const [connectionId, setConnectionId] = useState('');
  const [industry, setIndustry] = useState('');
  const [useCase, setUseCase] = useState('');
  const [working, setWorking] = useState('');
  const [message, setMessage] = useState(saved.error);
  const activeRequest = useRef(null);
  const roster = senderRoster(accounts);
  const validRoster = roster.length > 0 && roster.every((person) => person.displayName && !person.displayName.includes('@'));
  const disabled = locked || Boolean(working) || authenticating;

  useEffect(() => () => { activeRequest.current?.abort(); }, []);

  function changeSetting(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
    setConnectionId('');
    setMessage('');
  }

  async function run(kind) {
    if (disabled || activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setWorking(kind);
    onWorkingChange(true);
    setMessage('');
    try {
      if (kind === 'connecting') {
        setConnectionId('');
        const result = await foundryRequest('connect', settings, controller.signal);
        if (activeRequest.current !== controller) return;
        if (typeof result.connectionId !== 'string' || !result.connectionId) throw new Error('The local service returned an invalid Foundry connection.');
        setConnectionId(result.connectionId);
        try {
          window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
          setMessage('Connected using Azure CLI. Deployment access will be checked when generating.');
        } catch {
          setMessage('Connected to Foundry, but this browser could not remember your nonsecret settings.');
        }
      } else {
        const result = await foundryRequest('generate', {
          connectionId,
          industry: industry.trim(),
          useCase: useCase.trim() || null,
          stakeholders: roster.map(({ key, displayName }) => ({ key, displayName })),
        }, controller.signal);
        if (activeRequest.current !== controller) return;
        const scenario = validateGeneratedScenario(result, industry, roster);
        onGenerated({ scenario, roster, signature: rosterSignature(accounts) });
        setMessage('Week generated. Review the content and sender assignments before sending.');
      }
    } catch (error) {
      if (activeRequest.current === controller) {
        setMessage(error.name === 'AbortError' ? 'Operation cancelled. Your previous preview is unchanged.' : error.message);
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setWorking('');
        onWorkingChange(false);
      }
    }
  }

  function cancel() {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setWorking('');
    onWorkingChange(false);
    setMessage('Operation cancelled. Your previous preview is unchanged.');
  }

  return <div className="foundry-setup">
    <details>
      <summary>Microsoft Foundry connection {connectionId ? '(connected via Azure CLI)' : '(required)'}</summary>
      <p className="field-hint">Install Azure CLI on the computer running Autora, then run <code>az login --tenant &lt;your-tenant-id&gt;</code> in a terminal with the account that has access to your Azure OpenAI resource. Autora uses that session; it does not open its own sign-in. Sender account sign-in is separate. No Foundry app registration, API keys or client secrets.</p>
      <p className="field-hint">Enter the same tenant ID below. If you change Azure CLI accounts, connect again before generating.</p>
      {[
        ['endpoint', 'FOUNDRY RESOURCE ENDPOINT', 'https://your-resource.openai.azure.com'],
        ['deployment', 'MODEL DEPLOYMENT', 'Your structured-output deployment'],
        ['tenantId', 'FOUNDRY TENANT ID', 'Directory (tenant) ID'],
      ].map(([key, label, placeholder]) => <div className="field-block" key={key}>
        <label className="field-label" htmlFor={`foundry-${key}`}>{label}</label>
        <input id={`foundry-${key}`} value={settings[key]} placeholder={placeholder} maxLength={key === 'endpoint' ? 250 : 100}
          disabled={disabled} onChange={(event) => changeSetting(key, event.target.value)} />
      </div>)}
      <button className="generate-button" type="button" disabled={disabled || Object.values(settings).some((value) => !value.trim())}
        onClick={() => run('connecting')}>{working === 'connecting' ? 'Checking Azure CLI session...' : 'Connect using Azure CLI'}</button>
    </details>
    <div className="field-block">
      <label className="field-label" htmlFor="ai-industry">INDUSTRY</label>
      <input id="ai-industry" list="industry-suggestions" value={industry} maxLength={100} disabled={disabled}
        placeholder="For example, Energy & Utilities" onChange={(event) => setIndustry(event.target.value)} />
      <datalist id="industry-suggestions">
        {['Energy & Utilities', 'Retail', 'Automotive', 'Healthcare', 'Financial Services', 'Manufacturing'].map((name) => <option key={name} value={name} />)}
      </datalist>
    </div>
    <div className="field-block">
      <label className="field-label" htmlFor="ai-use-case">SPECIFIC USE CASE (OPTIONAL)</label>
      <textarea id="ai-use-case" value={useCase} maxLength={2000} disabled={disabled}
        placeholder="Evaluate building datacenters on existing power-station sites."
        onChange={(event) => setUseCase(event.target.value)} />
      <p className="field-hint">Leave blank for an everyday industry scenario. Generates 14 emails and four meetings over seven days.</p>
      <p className="field-hint">Emails target 180-260 words; invitations target 140-220 words with context, agendas and follow-ups. Technical references stay in the preview, not in delivered message text.</p>
      <p className="field-hint">Brief changes apply on the next generation; the current preview stays unchanged until it succeeds.</p>
    </div>
    <p className="field-hint">Your configured sender accounts are the stakeholders. Only their display names, opaque aliases, industry and use-case brief are sent to Foundry. Do not enter confidential information.</p>
    {!validRoster && <p className="field-hint">Add sender accounts with display names before generating. Names must not be email addresses.</p>}
    <button className="generate-button" type="button" disabled={disabled || !connectionId || !industry.trim() || !validRoster}
      onClick={() => run('generating')}>{working === 'generating' ? 'Generating your week...' : 'Generate week'}</button>
    {working && <button className="text-button" type="button" onClick={cancel}>Cancel AI operation</button>}
    {message && <div className="message-banner" role="status">{message}</div>}
  </div>;
}
