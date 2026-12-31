<p align="center">
  <img src="assets/banner.jpg" alt="Ultimate As-Built Generator" width="100%">
</p>

<h1 align="center">Ultimate As-Built Generator</h1>

<p align="center">
  A ready-to-deliver Word as-built document for your Nutanix environment — Prism Central and its clusters — in minutes.
</p>

<p align="center">
  <a href="https://github.com/Exe64/ultimate-ntnx-asbuilt/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Exe64/ultimate-ntnx-asbuilt?label=release"></a>
  <a href="https://github.com/Exe64/ultimate-ntnx-asbuilt/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Exe64/ultimate-ntnx-asbuilt/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-informational">
  <a href="LICENSE"><img alt="License: GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-blue"></a>
  <a href="https://ko-fi.com/juliendumur"><img alt="Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-ff5e5b?logo=ko-fi&logoColor=white"></a>
</p>

![Main page: connect to Prism Central](doc/screenshots/app.png)

---

## Why

Writing an as-built by hand means copying dozens of Prism screens into a Word document, with
every omission and typo that comes with it. Ultimate As-Built Generator queries the Prism Central
and Prism Element APIs and produces a structured document, styled to your own template and
illustrated with diagrams drawn from the actual configuration.

## Features

- **Single executable, nothing to install**: no database, no runtime, no admin rights.
- **Read-only**: a read-only Prism account is enough; nothing is changed on the environment.
- **Multi-cluster**: every cluster registered on Prism Central is detected and documented.
- **Prism Central is enough**: the v4 APIs cover the document; Prism Element credentials are an optional add-on.
- **What the install decided**: uplink bonds and LACP, network segmentation, VM placement and startup rules, blocks, storage resiliency, Prism Central backup, LCM settings, access rights, remote syslog of the clusters and of Prism Central, Flow VPCs with their overlay subnets.
- **Nutanix Files and NDB**: file servers, shares, snapshots, replication and quotas from Prism Central; Nutanix Database Service clusters, networks, profiles, SLAs, time machines and databases from the NDB appliance (optional). Both chapters are unticked by default.
- **Optional context sections**: storage and alert policies, STIG compliance, Flow Virtual Networking, Flow security policy rules (one line per flow), catalog, iSCSI clients, Witness, remote support, unprotected VMs.
- **Automatic diagrams**: virtual network, physical cabling (from LLDP/CDP) and more, drawn from the collected data.
- **Your branding**: layout driven by an editable Word template.
- **Change report**: compare two exported collections and get what changed, as a Word document.
- **Bilingual**: interface and document in English or French.
- **Secure by design**: credentials are never stored, the server listens locally only.

## Preview

![Optional Prism Element add-ons, per cluster](doc/screenshots/collect.png)

![Cover and table of contents of a generated document, in French](doc/screenshots/document.png)

![Logical design diagram drawn from the collected data](doc/screenshots/diagram.png)

## Download

All builds are on the [**Releases**](https://github.com/Exe64/ultimate-ntnx-asbuilt/releases/latest) page.
See the [Code signing policy](#code-signing-policy): current builds are not signed yet.

| Platform | File | Notes |
|---|---|---|
| Windows 11 (installer) | `ultimate-asbuilt-windows-x64.msi` | Own window; installs for the current user, no admin rights |
| Windows 11 (Setup) | `ultimate-asbuilt-windows-x64-Setup.zip` | Own window, updates itself in one click; some EDRs block it |
| Windows (portable) | `ultimate-asbuilt-windows-x64.exe` | No install; a console stays open, closing it stops the tool |
| macOS Apple Silicon | `ultimate-asbuilt-macos-arm64` | |
| macOS Intel | `ultimate-asbuilt-macos-intel` | |
| Linux x64 | `ultimate-asbuilt-linux-x64` | |
| Linux ARM64 | `ultimate-asbuilt-linux-arm64` | |

**Managed workstation with an EDR?** Take the `.msi` or the portable exe. The Setup runs PowerShell
and `reg.exe` to create its shortcuts and its uninstall entry, which EDRs commonly block, and its
one-click update runs PowerShell and a scheduled task. The `.msi` is installed by Windows Installer
alone, and the portable exe installs nothing; neither runs a script.

> [!NOTE]
> Binaries are not signed.
> **Windows**: SmartScreen warns on first launch → *More info* → *Run anyway*.
> **Windows 11 Smart App Control** blocks unsigned apps with no way around it: with it on, neither
> the app nor the portable exe will start. Turning it off: *Windows Security* → *App & browser
> control* → *Smart App Control settings* → *Off* (on some Windows builds it cannot be turned back
> on without resetting Windows).
> **macOS**: right-click → *Open*, or `xattr -d com.apple.quarantine ultimate-asbuilt-macos-arm64`.

## Uninstall

- **Windows installer (`.msi`)**: *Settings* → *Apps* → *Ultimate As-Built Generator* → *Uninstall*.
  The app's log, `%LOCALAPPDATA%\Programs\Ultimate As-Built Generator\bin\app.log`, stays behind
  and can be deleted by hand.
- **Windows Setup**: close it, then run `uninstall.exe` from
  `%LOCALAPPDATA%\fr.juliendumur.ultimate-asbuilt\stable\`. The update log,
  `%TEMP%\ultimate-asbuilt-update.log`, can be deleted by hand.
- **Portable executables**: nothing is installed; delete the file.

Documents and collections you saved stay where you put them.

## Code signing policy

**Status:** application to SignPath Foundation in preparation. Current binaries are **not signed**.

Free code signing provided by [SignPath.io](https://signpath.io), certificate by
[SignPath Foundation](https://signpath.org).

- Committers and reviewers: [Exe64](https://github.com/Exe64). Contributions from anyone else are
  reviewed before they are merged.
- Approvers: [Exe64](https://github.com/Exe64). Each signing request is approved by hand.
- Privacy: see [Privacy](#privacy).

## Privacy

This program will not transfer any information to other networked systems unless specifically
requested by the user or the person installing or operating it, with one exception, the update
check below.

- **Prism and NDB**: it connects to the Prism Central, Prism Element and NDB addresses of the
  environment you ask it to document, with the credentials you enter, which are never stored.
- **Update check**: at launch, it asks GitHub whether a newer release exists, and the Windows app
  downloads it from GitHub when you click *Update*. No collected data is sent; GitHub sees the
  request as any web request (IP address, user agent), under the
  [GitHub Privacy Statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).
  `NO_UPDATE_CHECK=1` turns it off.
- **Windows app window**: rendered by Microsoft Edge WebView2, a Windows component covered by the
  [Microsoft Privacy Statement](https://privacy.microsoft.com/privacystatement).

There is no telemetry and no analytics.

## Updates

At launch, the tool checks once whether a newer stable release is out, and says so in a band at
the top of the page:

- **Windows Setup**: *Update* downloads the new version, then restarts on it. It is greyed out while
  a collection or a generation is running. The collection on screen and its inputs are saved
  before the restart and come back at the next launch (never any password); the saved file is
  deleted as soon as it is read.
- **Windows installer (`.msi`)**: *Download* fetches the new `.msi`; run it, it replaces the
  installed version.
- **Portable executables**: *Download* fetches the new executable for your system from the
  release; replace the old file with it.

Offline, or when GitHub does not answer within 5 s, nothing is shown. `NO_UPDATE_CHECK=1` turns
the check off (see [Advanced settings](#advanced-settings)).

> [!IMPORTANT]
> The Windows app updates itself from **v0.3.2** on. Coming from v0.3.1 or older (their update
> check cannot read the app's version), install v0.3.2 once by hand with its `Setup.zip`.
> If no banner shows up when one is expected, `%TEMP%\ultimate-asbuilt-update.log` says why.

## Usage

1. **Launch** the executable: the interface opens in your browser (or in its own window for the Windows app).
2. **Connect to Prism Central**: address and account (read-only is enough), then *Detect clusters*.
3. **Prism Element add-ons (optional)**: Prism Central credentials are enough for the document.
   Prism Element credentials only add high availability, storage pool names and ILM thresholds, and
   legacy protection domains, plus the Nutanix Files server details (version, networks, DNS, AD);
   enter them per cluster and *Collect*, or *Skip*.
4. **NDB (optional)**: the address and an account of a Nutanix Database Service appliance add its
   chapter to the document; *Collect NDB*, or *Skip*.
5. **Complete** what Prism cannot know (customer, site, switches), then *Generate .docx*.

## Compare two collections

Export a collection at delivery, export another one months later, and the tool tells what changed.
In step 1, *Compare two collections* takes the two exported files (before, after) and generates a
`.docx` change report in the Word template:

- a summary: number of rows added, removed and values changed, per section and per cluster;
- one table per changed section: item, field, before, after;
- clusters added or removed, and sections collected on one side only.

Prism is not queried: the comparison works from the two files alone. Diagrams, the presentation
text and the annexes are not compared; values that move on their own (used capacity, for
instance) show up like any other change.

## Security

- Passwords are **never stored nor written** to the document.
- The server listens on `127.0.0.1` only and requires a **random token** drawn at each launch.
- Collection uses read-only API calls exclusively.

## Custom template

Styling comes from a Word template. Download the default one from the interface, edit it in Word,
and upload it when generating.

The template must keep:

- the `{{corps}}` placeholder, where the content is inserted;
- the `AsBuiltTable` table style.

Available placeholders: `{{client}}`, `{{projet}}`, `{{prism_central}}`, `{{clusters}}`, `{{date}}`, `{{version}}`, plus the labels `{{date_label}}`, `{{toc_title}}` and `{{toc_hint}}`, translated into the document language.

## Advanced settings

| Variable | Effect |
|---|---|
| `ASBUILT_TIMEOUT_S=180` | Per-call API timeout (default 60 s), for a slow or remote Prism |
| `DUMP=collect.json` | Saves the raw collected data, without credentials, for troubleshooting |
| `NO_UPDATE_CHECK=1` | No new-version check at launch: nothing is sent to GitHub |

The cabling diagram relies on what hosts see of their switches (LLDP/CDP). Without that data, it
falls back to the number of switches entered and says so in its caption.

## Development

```bash
npm install
npm start              # local server + interface
npm test               # model → .docx, and collection against a fake self-signed Prism
npm run build          # the five executables, in dist/
npm run build:desktop  # the desktop app (Electrobun, Windows only)
```

### Project layout

| Path | Role |
|---|---|
| `engine/asbuilt/` | Engine: model, sections, document outline, `.docx` export |
| `server/main.js` | Local HTTP server |
| `server/bundle.js` | Database-less collection |
| `server/prism/`, `server/apiCompat/`, `server/nutanixV4.js` | Prism API access |
| `web/` | Interface; `clean.js` strips what was not collected, `diagrams.js` draws the six diagrams |
| `desktop/` | Windows desktop app (Electrobun) |

### Releasing

Every push is tested by CI. To release, push a `v*` tag:

```bash
git tag v0.2.0 && git push origin v0.2.0
```

CI builds the five executables and attaches them to the release; a Windows runner then adds the
app installer and replaces the Windows exe with one carrying the tool's icon (`--windows-icon`
does not work when cross-compiling). It also attaches the updater's files (`*-update.json`,
`*-checksum.json`, `*.tar.zst`, patches) under their built names: the app reads them from
`releases/latest/download`, so only stable (non pre-release) tags reach installed apps.

## Support

If this tool saves you time, you can support its development on [Ko-fi](https://ko-fi.com/juliendumur).

## License

[GPL-3.0](LICENSE) © Julien Dumur. You may use, modify and redistribute this software; any
redistributed version, modified or not, must stay under the same license with its source code.

## Disclaimer

Independent project, not affiliated with Nutanix, Inc. Nutanix, Prism and related names are
trademarks of Nutanix, Inc.
