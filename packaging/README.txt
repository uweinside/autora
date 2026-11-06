AUTORA ACTIVITY SIMULATOR - WINDOWS x64

1. Extract the entire ZIP into a folder.
2. Double-click AutoraActivitySimulator.exe.
3. Keep the console window open while using the app in your default browser.
   If the browser does not open, visit http://localhost:5173.
4. When finished, press Enter or Ctrl+C in the console to stop the server.

No Node.js, npm, or .NET installation is required. Internet access is required
for Microsoft sign-in and Microsoft Graph. This package is for Windows x64.
Windows or your organization may warn about or block unsigned executables;
follow your organization's policy. Do not bypass security controls.

MICROSOFT SIGN-IN

If prompted, enter your Microsoft Entra application (client) ID.
The registration must support the sender accounts you intend to use, with
http://localhost:5173 registered as a Single-page application redirect URI.
The simulator supports work, school, and personal Microsoft accounts using
a multi-tenant registration with personal Microsoft accounts enabled.
Required delegated Graph permissions:
  User.Read
  Mail.Send
  Calendars.ReadWrite

Do not enter or distribute a client secret. Your tenant may require admin
consent. Each sender needs a working mailbox. Add up to three sender accounts.
Check the recipient and preview before confirming: this app sends real emails
and calendar invitations.

The client ID is remembered in the browser's local storage; sign-in tokens use
session storage. Use the same browser and browser profile for consistent setup.
Stopping the launcher does not itself sign you out of Microsoft in the browser.

OPTIONAL MICROSOFT FOUNDRY GENERATION

Choose AI-generated scenario to use your own Azure OpenAI deployment in
Microsoft Foundry. Presets still work without Azure AI configuration.
Add sender accounts first: their display names are the stakeholders, not
fictional people. Enter an industry and optionally a specific use case.
Generate week creates 14 emails and four meetings for review; it sends nothing.
Emails target 180-260 words with context, decisions and concrete next steps.
Invitations target 140-220 words with agendas, preparation and expected outcomes.
Technical source IDs and roles remain preview metadata, not message footers.
Regenerate to apply these rules; previously delivered messages are not changed.
Expand each preview item to inspect its body and assigned sender/organizer.
Changing the sender roster requires regenerating before delivery.

Install Azure CLI separately on the computer running the launcher, then run:
  az login --tenant YOUR-TENANT-ID
Use an organizational account with Cognitive Services OpenAI User access on the
resource. If no subscriptions are listed, add --allow-no-subscriptions.
Restart the launcher after installing Azure CLI so it can find az.
Expand Microsoft Foundry connection and enter your HTTPS resource endpoint,
deployment name and the same tenant ID, then choose Connect using Azure CLI.
Autora uses your existing CLI session; it does not open its own Foundry sign-in.
No separate Foundry app registration or delegated API-permission setup is needed.
Use an Azure OpenAI chat deployment supporting strict
structured outputs (for example, a supported GPT-4.1 deployment). Project URLs,
agents, non-OpenAI models, custom proxies and sovereign clouds are not supported.

No API key or client secret is needed. Azure CLI manages its own sign-in cache;
the launcher obtains tokens on the server and never exposes them to the browser.
Nonsecret connection settings are remembered by the browser. Restarting the
launcher requires reconnecting to Foundry. If you change CLI accounts, reconnect
before generating. If CLI sign-in expires, run az login again and reconnect.
Stopping the launcher does not sign out of Azure CLI; use az logout separately.
Model calls are billed to your resource. Only the brief, sender display names and opaque
aliases reach Foundry; no account IDs, email addresses, Graph tokens or mailbox
contents are supplied. Do not enter confidential information in the brief.

Generation can be cancelled and times out after three minutes. Errors retain the
previous preview. Review all fictional content before confirming delivery.
Emails send immediately, not backdated. Calendar times use UTC.
Full setup: https://github.com/uweinside/autora#ai-generated-scenarios-with-microsoft-foundry

TROUBLESHOOTING

If startup reports port 5173 is in use, close another simulator instance or
development server using that port. The app deliberately does not choose a
different port because the sign-in redirect URI must stay consistent.
The server listens only on this computer's loopback interfaces, not the LAN.
