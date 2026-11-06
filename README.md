# Autora Activity Simulator

A small browser tool that signs in to up to three work, school, or personal Microsoft accounts and sends fictional industry-specific emails and calendar invitations to a chosen recipient. Choose a prebuilt Utilities, Retail, or Automotive scenario and review its seven-day preview before sending. The mail and meeting notes include source IDs, owners, decisions, deadlines, and follow-ups for catch-up, prioritization, and briefing demos. The selected date is day one; activity runs across that date and the next six days. Email is sent immediately, while appointments are created on their dated slots (in UTC). When the sender roster changes, the app randomly and evenly assigns the seven days across connected senders. The preview shows each day's sender; that account creates the day's emails and meeting invitations.

## Scenarios

| Industry | Everyday scenario | Emails | Appointments |
|---|---|---|---|
| Utilities (default) | Service and maintenance coordination: handle a delayed equipment kit, reschedule a customer visit, and improve customer reminders. | 14 | 4 |
| Retail | Store operations and stock availability: cover a replenishment delay with a store transfer, arrange staffing, and follow up with customers. | 12 | 4 |
| Automotive | Production and supplier coordination: adjust batch order for a parts delay, resolve incomplete labels, and improve shift handovers. | 14 | 5 |

Each scenario is a separate fictional seven-day story with its own emails and appointments; specialist industry knowledge is not required. The former data-center example has been removed. Selection updates the preview, counts, and send confirmation without sending anything or requiring sign-in. Switching scenarios preserves the recipient, start date, and sender assignments. The selection is not saved across page reloads.

Once sending starts, the scenario and delivery settings are locked until the batch finishes and you choose **Start another run**. This clears local batch status only; it does not delete delivered mail or appointments. Sending again creates another batch, even if a previous run partly failed.

### Development and adding scenarios

Run `npm test` for catalog checks and UI/delivery regression tests using mocked Microsoft sign-in and Graph requests (no real messages or invitations). Run `npm run build` for the production website.

Scenario content lives in `src/scenarios`; `src/content.js` registers the catalog. Each catalog entry has a stable `id`, `industry`, `title`, `description`, and a `week` array of seven daily `{ emails, meetings }` entries. Every activity has a unique `sourceRef`, `subject`, and `body`; meetings also specify `startTime` and `endTime` as `HH:mm` in UTC. Use a distinct source-reference prefix, keep cross-references within the scenario, and include consistent owners, relative-day deadlines, and follow-ups. Activity counts are derived from the content, not hardcoded in the UI. Update the catalog tests and table above when changing the available scenarios or their activity counts.

## Microsoft setup

1. Register an app in the Microsoft Entra admin center. Choose **Accounts in any organizational directory and personal Microsoft accounts** as the supported account type.
2. Add a **Single-page application** redirect URI for `http://localhost:5173`.
3. Add delegated Microsoft Graph permissions: `User.Read`, `Mail.Send`, and `Calendars.ReadWrite`.
4. Copy `.env.example` to `.env` and set `VITE_AZURE_CLIENT_ID` to the app's client ID. Do not put a client secret in this browser app.
5. Run `npm install`, then `npm run dev`.

Sign-in is delegated and uses the `common` authority. Add all sender accounts with **Add sender account** in the app; the account picker lets you sign into another work, school, or personal Microsoft account. Adding or removing an account reshuffles the weekly sender assignments. The app does not collect or store account passwords. Before sending, check the recipient and the seven-day preview: mail sends immediately, and each appointment sends a calendar invitation to that recipient. This simulator seeds Outlook mail and calendar events; it does not create Teams chats.

## Portable Windows download

Download the Windows x64 ZIP from this repository's GitHub Releases, extract it, and double-click `AutoraActivitySimulator.exe`. No Node.js, npm, .NET installation, or administrator access is required. The launcher serves its embedded website at `http://localhost:5173` and opens your default browser. Keep its console window open while using the app; press Enter or Ctrl+C in that window to stop. Closing the browser alone does not stop the launcher.

Internet access is still required for Microsoft sign-in and Graph calls. Enter your Entra application client ID when prompted, using the registration and permissions above. The client ID is remembered in that browser's local storage, and tokens use session storage; stopping the launcher does not sign you out of Microsoft. The application sends real mail and invitations only after confirmation.

The server binds only to loopback interfaces, not your LAN. If port 5173 is occupied, close the other simulator or development server before starting; the launcher never silently switches ports. Windows and organizational policies may warn about or block this unsigned executable. Follow your organization's policy; public distribution may require trusted code signing.

### Building and publishing the ZIP

On Windows, install Node.js 22 or later and the .NET 10 SDK, then run:

```powershell
npm.cmd ci
npm.cmd run package:windows
npm.cmd run test:package
```

The package command builds the website, publishes a self-contained Windows x64 executable with the website embedded, and creates `release/autora-activity-simulator-<version>-win-x64.zip` with usage instructions. Recipients need only the extracted package. Build-time access to npm and NuGet is required when dependencies are not already cached. The test extracts the ZIP into a temporary directory, starts the actual executable without opening a browser, and checks its pages, assets, missing-file handling, host restriction, port-conflict behavior, and graceful shutdown releasing the port. Port 5173 must be free for the test.

By default, recipients supply their own client ID. To preconfigure a shared registration, set `VITE_AZURE_CLIENT_ID` in the build environment (or `.env`) before packaging. Vite embeds this public ID in the website; never supply a client secret or other secret in a `VITE_` variable. Local environment files are not included in the download.

The **Package Windows download** GitHub Actions workflow builds and tests the ZIP. Run it manually to download a workflow artifact, or push a tag matching the version in `package.json` (for example `v0.1.0`) to create a GitHub Release with the ZIP attached. Workflow builds omit a client ID so recipients configure their own registration.

To publish, commit the desired package version and source changes, push them, then run `git tag v0.1.0` and `git push origin v0.1.0` (substituting the current version). The workflow rejects tags that do not exactly match `v<version>` from `package.json` and publishes the release with generated release notes only after the extracted ZIP passes its tests.

## Existing Registration and Demo Tenant Users

For an existing personal-only app registration, open **Entra admin center > App registrations > your app > Authentication > Supported account types** and select **Accounts in any organizational directory and personal Microsoft accounts**. In the German UI, start from **App-Registrierungen > Authentifizierung**. Save the change and retain the existing client ID, SPA redirect URI, and delegated permissions. If editing the manifest instead, the corresponding `signInAudience` value is `AzureADandPersonalMicrosoftAccount`.

Each demo sender needs a provisioned Exchange Online mailbox, normally through a Microsoft 365 license that includes Exchange Online. Creating an Entra user and setting a password alone does not provide a mailbox. Sign into Outlook on the web as each demo user to verify their mailbox is ready before adding them as a sender.

If the tenant blocks user consent, grant tenant-wide admin consent for the existing delegated `User.Read`, `Mail.Send`, and `Calendars.ReadWrite` permissions under **API permissions** (**API-Berechtigungen**). Do not add application permissions or a client secret. Tenant MFA and Conditional Access policies still apply.

Reload the simulator and use **Add sender account** to sign in as each demo user with their full tenant email address. Personal and organizational senders can share the three-account roster; each sender authorizes their own mailbox. Remove an existing sender first if all three slots are occupied. No mail is sent until the batch confirmation is accepted.