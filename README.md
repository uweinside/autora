# Autora Activity Simulator

A small browser tool that signs in to up to three work, school, or personal Microsoft accounts and sends fictional industry-specific emails and calendar invitations to a chosen recipient. Choose a prebuilt Utilities, Retail, or Automotive scenario, or generate a custom week using your own Microsoft Foundry deployment. Review the content before sending. Activity previews track source IDs and owners; message content provides decisions, deadlines and follow-ups for catch-up, prioritization and briefing demos. The selected date is day one; activity runs across that date and the next six days. Email is sent immediately, while appointments are created on their dated slots (in UTC). Presets randomly and evenly assign days across connected senders. AI scenarios instead use the configured sender accounts as stakeholders and assign each email and meeting to its explicit sender or organizer.

## Scenarios

| Industry | Everyday scenario | Emails | Appointments |
|---|---|---|---|
| Utilities (default) | Service and maintenance coordination: handle a delayed equipment kit, reschedule a customer visit, and improve customer reminders. | 14 | 4 |
| Retail | Store operations and stock availability: cover a replenishment delay with a store transfer, arrange staffing, and follow up with customers. | 12 | 4 |
| Automotive | Production and supplier coordination: adjust batch order for a parts delay, resolve incomplete labels, and improve shift handovers. | 14 | 5 |

Each preset is a separate fictional seven-day story with its own emails and appointments; specialist industry knowledge is not required. Preset selection updates the preview, counts, and send confirmation without sending anything or requiring sign-in. Switching presets preserves the recipient, start date, and sender assignments. The selection and generated content are not saved across page reloads.

Once sending starts, the scenario and delivery settings are locked until the batch finishes and you choose **Start another run**. This clears local batch status only; it does not delete delivered mail or appointments. Sending again creates another batch, even if a previous run partly failed.

### Development and adding scenarios

Run `npm test` for catalog checks and UI/delivery regression tests using mocked Microsoft sign-in and Graph requests (no real messages or invitations). Run `npm run build` for the production website.

For AI development, install the .NET 10 SDK, build the website once, then run `npm run dev:api` in a second terminal alongside `npm run dev`. Vite stays at `http://localhost:5173` and proxies `/api` to the loopback-only .NET backend on port 5174. Use the Vite URL, not port 5174, in your browser. The portable launcher hosts both UI and API on port 5173 without this extra process. Do not run Vite and the portable UI launcher on port 5173 simultaneously.

Run `npm run test:api` for the xUnit backend tests and local API smoke checks, including Azure CLI token acquisition/expiry, validation, request-origin protection, expired connections and development OpenAPI. Port 5174 must be free. These tests use mock model responses and credentials, including an isolated mock `az` command, never your real CLI session or real Azure or Graph calls. In development the API specification is at `http://localhost:5174/openapi/v1.json`; example requests are in `launcher\Foundry.http`.

Scenario content lives in `src/scenarios`; `src/content.js` registers the catalog. Each catalog entry has a stable `id`, `industry`, `title`, `description`, and a `week` array of seven daily `{ emails, meetings }` entries. Every activity has a unique `sourceRef`, `subject`, and `body`; meetings also specify `startTime` and `endTime` as `HH:mm` in UTC. Use a distinct source-reference prefix, keep cross-references within the scenario, and include consistent owners, relative-day deadlines, and follow-ups. Activity counts are derived from the content, not hardcoded in the UI. Update the catalog tests and table above when changing the available scenarios or their activity counts.

## Microsoft setup

1. Register an app in the Microsoft Entra admin center. Choose **Accounts in any organizational directory and personal Microsoft accounts** as the supported account type.
2. Add a **Single-page application** redirect URI for `http://localhost:5173`.
3. Add delegated Microsoft Graph permissions: `User.Read`, `Mail.Send`, and `Calendars.ReadWrite`.
4. Copy `.env.example` to `.env` and set `VITE_AZURE_CLIENT_ID` to the app's client ID. Do not put a client secret in this browser app.
5. Run `npm install`, then `npm run dev`.

Sign-in is delegated and uses the `common` authority. Add all sender accounts with **Add sender account** in the app; the account picker lets you sign into another work, school, or personal Microsoft account. Adding or removing an account reshuffles preset sender assignments and invalidates generated scenarios until you regenerate. The app does not collect or store account passwords. Before sending, check the recipient and the seven-day preview: mail sends immediately, and each appointment sends a calendar invitation to that recipient. This simulator seeds Outlook mail and calendar events; it does not create Teams chats.

## AI-generated scenarios with Microsoft Foundry

Foundry is optional; the three presets require no Azure AI configuration. AI generation requires your own Azure subscription, deployment, organizational resource access and available quota. Model calls are billed to that resource.

### Foundry setup

1. Deploy an **Azure OpenAI chat model that supports strict structured outputs** in Microsoft Foundry, for example a supported GPT-4.1 deployment. This MVP uses Chat Completions with `response_format: json_schema` and `max_completion_tokens`. Non-OpenAI models, agent endpoints, project URLs, sovereign clouds and custom proxy endpoints are not supported.
2. Record the **resource endpoint** (for example `https://YOUR-RESOURCE.openai.azure.com` or `https://YOUR-RESOURCE.services.ai.azure.com`) and exact **deployment name**, not just the model name. An endpoint ending in `/openai/v1/` is also accepted.
3. Give the organizational identity that will sign into Foundry the **Cognitive Services OpenAI User** role on the Azure OpenAI resource. Allow time for role assignments to propagate. Personal Microsoft accounts can still be demo senders; Foundry sign-in uses an organizational identity with access to the configured tenant/resource.
4. Install **Azure CLI** on the computer running Autora and run `az login --tenant YOUR-TENANT-ID` with the organizational account that has resource access. If the account has resource access but no subscriptions listed, use `az login --tenant YOUR-TENANT-ID --allow-no-subscriptions`. Restart Autora after installing Azure CLI so its process can find `az`. Autora uses only this CLI session: no separate Foundry app registration, delegated API-permission setup, API key or client secret is required.
5. In Autora, choose **AI-generated scenario**, expand **Microsoft Foundry connection**, and enter the endpoint, deployment and the same tenant ID. Choose **Connect using Azure CLI**. Connecting checks token acquisition; generation checks model/deployment access. Autora does not run `az login` or open its own Foundry sign-in. If you change Azure CLI accounts, connect again before generating.

See Microsoft's [structured-output documentation](https://learn.microsoft.com/azure/foundry/openai/how-to/structured-outputs) and [Azure CLI installation guidance](https://learn.microsoft.com/cli/azure/install-azure-cli).

### Generate, review and send

Add your sender accounts first. Their display names are the actual stakeholder roster; the model assigns scenario-specific roles, not invented people. Each sender must have a nonempty display name that is not an email address. Enter a required **industry** (suggestions or free text) and an optional **specific use case**. Leaving the use case blank requests an accessible, everyday industry story.

For example, use **Energy & Utilities** and **Evaluate building datacenters on existing power-station sites** to generate a week of feasibility, coordination and decision activity, not an implausible completed construction project.

Choose **Generate week** for seven days with exactly **14 emails and four meetings**. Expand each preview item to review its full text and sender/organizer role. All configured senders participate; individual activities can have different senders even on the same day. Meetings are created by the assigned organizer and invite the chosen recipient, not every stakeholder automatically.

Generated emails target **180-260 words** with context, concrete business details, trade-offs and clear actions/deadlines. Invitations target **140-220 words** with background, an agenda, preparation and expected decisions/follow-up. The prompt asks for a connected, evolving story and natural workplace correspondence rather than repeated demo disclaimers or generic daily updates; the scenario overview identifies it as fictional. Validation rejects emails below 150 words and invitations below 120 words, with a 4,000-character maximum per body. Technical source IDs and sender roles remain structured preview metadata: generated message text contains no appended `Owner:`, `Source:` or `Related:` footer or internal activity IDs. Existing delivered messages are not changed; regenerate to apply these rules. Preset content is unchanged.

Changing the sender roster or a stakeholder's display name requires regenerating, even if a removed sender is subsequently added back. Brief changes affect the next generation only. Failed or cancelled operations retain the previous preview; invalid output is never substituted with preset content. Generating does not send anything. Choose the recipient/date and explicitly confirm delivery separately. Existing batch locks and reset behavior still apply. Emails send immediately and are **not backdated**, regardless of the selected scenario date.

### Privacy, credentials and limits

Only the industry, optional use-case brief, sender display names and opaque aliases (`s1` to `s3`) are supplied as user data to Foundry. Account IDs, email addresses, Graph tokens and mailbox contents are not sent. Do not put confidential information in the brief. Fictional content can still contain mistakes; review it before delivery.

The local .NET backend uses `AzureCliCredential` to acquire Foundry tokens for `https://cognitiveservices.azure.com/.default` from the existing Azure CLI session, restricted to the configured tenant. There is no fallback to browser authentication, API keys or other credentials. Azure CLI manages its own persistent sign-in cache; Autora does not create a separate persistent token cache or expose tokens to the browser. The browser remembers only nonsecret Foundry connection settings. Restarting the launcher or reconnecting requires a new connection; reconnecting invalidates an older tab's Foundry connection. If CLI authentication expires, run `az login` again and reconnect. Stopping Autora does not sign you out of Azure CLI; use `az logout` separately when needed. Foundry credentials are never put in browser storage, the executable or `VITE_` variables. Graph sender-token storage is unchanged.

The API binds to loopback, checks the host and browser origin, requires a custom JSON-client header, and does not enable CORS or follow upstream redirects. One connection/generation runs at a time, with cancellation, a three-minute operation timeout, a 30-second timeout per Azure CLI token command, a 20,000 completion-token ceiling, and bounded request/response sizes. There are no automatic paid retries. Schema validation checks counts, roster assignments, times and source references; it does not independently verify every narrative claim. Errors report CLI authentication, permission, deployment, quota, refusal and incomplete-output problems without exposing credentials or upstream bodies.

## Portable Windows download

Download the Windows x64 ZIP from this repository's GitHub Releases, extract it, and double-click `AutoraActivitySimulator.exe`. No Node.js, npm, .NET installation, or administrator access is required to run the launcher and presets. Optional Foundry generation requires Azure CLI installed separately and an existing `az login` session. The launcher serves its embedded website at `http://localhost:5173` and opens your default browser. Keep its console window open while using the app; press Enter or Ctrl+C in that window to stop. Closing the browser alone does not stop the launcher.

Internet access is still required for Microsoft sign-in and Graph calls. Enter your Entra application client ID when prompted, using the registration and permissions above. The client ID is remembered in that browser's local storage, and tokens use session storage; stopping the launcher does not sign you out of Microsoft. The application sends real mail and invitations only after confirmation.

The server binds only to loopback interfaces, not your LAN. If port 5173 is occupied, close the other simulator or development server before starting; the launcher never silently switches ports. Windows and organizational policies may warn about or block this unsigned executable. Follow your organization's policy; public distribution may require trusted code signing.

### Building and publishing the ZIP

On Windows, install Node.js 22 or later and the .NET 10 SDK, then run:

```powershell
npm.cmd ci
npm.cmd run package:windows
npm.cmd run test:package
```

The package command builds the website, publishes a self-contained Windows x64 executable with the website embedded, and creates `release/autora-activity-simulator-<version>-win-x64.zip` with usage instructions. Recipients need only the extracted package. Build-time access to npm and NuGet is required when dependencies are not already cached. The test extracts the ZIP into a temporary directory, starts the actual executable without opening a browser, and checks its pages, assets, missing-file handling, host restriction, local API validation/origin protection, port-conflict behavior, and graceful shutdown releasing the port. Port 5173 must be free for the test.

By default, recipients supply their own client ID. To preconfigure a shared registration, set `VITE_AZURE_CLIENT_ID` in the build environment (or `.env`) before packaging. Vite embeds this public ID in the website; never supply a client secret or other secret in a `VITE_` variable. Local environment files are not included in the download.

The **Package Windows download** GitHub Actions workflow builds and tests the ZIP. Run it manually to download a workflow artifact, or push a tag matching the version in `package.json` (for example `v0.1.0`) to create a GitHub Release with the ZIP attached. Workflow builds omit a client ID so recipients configure their own registration.

To publish, commit the desired package version and source changes, push them, then run `git tag v0.1.0` and `git push origin v0.1.0` (substituting the current version). The workflow rejects tags that do not exactly match `v<version>` from `package.json` and publishes the release with generated release notes only after the extracted ZIP passes its tests.

## Existing Registration and Demo Tenant Users

For an existing personal-only app registration, open **Entra admin center > App registrations > your app > Authentication > Supported account types** and select **Accounts in any organizational directory and personal Microsoft accounts**. In the German UI, start from **App-Registrierungen > Authentifizierung**. Save the change and retain the existing client ID, SPA redirect URI, and delegated permissions. If editing the manifest instead, the corresponding `signInAudience` value is `AzureADandPersonalMicrosoftAccount`.

Each demo sender needs a provisioned Exchange Online mailbox, normally through a Microsoft 365 license that includes Exchange Online. Creating an Entra user and setting a password alone does not provide a mailbox. Sign into Outlook on the web as each demo user to verify their mailbox is ready before adding them as a sender.

If the tenant blocks user consent, grant tenant-wide admin consent for the existing delegated `User.Read`, `Mail.Send`, and `Calendars.ReadWrite` permissions under **API permissions** (**API-Berechtigungen**). Do not add application permissions or a client secret. Tenant MFA and Conditional Access policies still apply.

Reload the simulator and use **Add sender account** to sign in as each demo user with their full tenant email address. Personal and organizational senders can share the three-account roster; each sender authorizes their own mailbox. Remove an existing sender first if all three slots are occupied. No mail is sent until the batch confirmation is accepted.