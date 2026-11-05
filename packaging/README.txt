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

TROUBLESHOOTING

If startup reports port 5173 is in use, close another simulator instance or
development server using that port. The app deliberately does not choose a
different port because the sign-in redirect URI must stay consistent.
The server listens only on this computer's loopback interfaces, not the LAN.
