<p align="center"><img src="docs/orbascape-banniere.png" alt="OrbaScape" width="100%"></p>
<p align="center"><img src="orbascape/branding/icones/orbascape-128.png" alt="Logo OrbaScape" width="96"></p>
<p align="center"><img src="https://img.shields.io/badge/Windows_x64-00E5FF?style=flat-square&amp;labelColor=0A1433" alt="Windows x64"> <img src="https://img.shields.io/badge/Base_Helium-0078FF?style=flat-square&amp;labelColor=0A1433" alt="Base Helium"> <img src="https://img.shields.io/badge/GPL--3.0-4B3DFF?style=flat-square&amp;labelColor=0A1433" alt="GPL-3.0"> <img src="https://img.shields.io/badge/In_progress-A64DFF?style=flat-square&amp;labelColor=0A1433" alt="In progress"></p>

# OrbaScape

**An academic and research browser**, designed for a French vocational high school, built on [Helium](https://github.com/imputnet/helium) (GPL-3.0, Chromium engine). Not affiliated with the Helium, KeePassXC or Pix authors.

[Français](README.md) · **English** · [Wiki](https://github.com/btalal/OrbaScape/wiki)

<p align="center"><img src="docs/captures/accueil.png" alt="OrbaScape home page" width="85%"></p>

*Screenshots show the French interface.*

## Highlights

- **OrbaCorrecteur**: French, English, Spanish and Italian by default (grammar in French and English), built-in, **local** and **on by default** (no release yet).
- **OrbaProf**: project a PDF lesson and write on it with a pen, inside the browser.
- **OrbaPass-Browser**: fill in logins from a local vault, no account, no server.
- **Pix Companion** installed by default, for the French Pix digital skills certification.
- **Startpage** on the home page: searching without being profiled by the search engine.
- **uBlock Origin** bundled (from Helium): ads and trackers blocked.
- **School policy files**: privacy, shared computers, student computers.
- **Orba identity**: theme, rounded menus, visible keyboard halo, home page.

## Search: Startpage

The **home page** search box uses [Startpage](https://www.startpage.com). According to its [privacy policy](https://www.startpage.com/en/privacy-policy/):

- neither your searches nor your IP address are recorded (except abusive robots);
- no tracking cookies, non-personalised ads;
- Dutch company, subject to GDPR, EU servers for European visitors;
- **Anonymous View** opens a result without introducing you to the visited site.

These are Startpage's own statements, not verified by us. The **address bar** also uses Startpage by default on a new profile; you can change the engine in the settings.

## OrbaProf, class mode

| Need | Tools |
|---|---|
| Writing | pen stylus with eraser, pen, highlighter, colours and width, shapes, finger writing |
| Geometry | ruler, set square, protractor, compass |
| Paper | plain, French Seyès ruling, squared, millimetre, axes; pasted images |
| Projector | laser pointer, curtain, spotlight, magnifier, timer, student view on a second screen |
| Keeping | undo / redo, hide annotations, export the annotated PDF |

Interface in French, English, Spanish, Italian and Arabic. Files stay on the computer. Libraries: PDF.js (Apache 2.0), pdf-lib (MIT).

<p align="center"><img src="docs/captures/orbaprof.png" alt="OrbaProf: an annotated PDF lesson" width="85%"></p>

## OrbaCorrecteur: spelling and grammar

OrbaScape has its own extension, **OrbaCorrecteur**, **built in and on by default**: it corrects text typed into websites (mail, school portal, forms) **without any text leaving the computer**.

Four languages by default: **French, English, Spanish and Italian**.

| Language | Checking |
|---|---|
| French | spelling, grammar and typography, with [Grammalecte](https://grammalecte.net) (GPL-3.0) |
| English | grammar with [Harper](https://writewithharper.com) (Apache 2.0), spelling |
| Spanish, Italian | spelling only, through Chromium's checker (no local grammar engine found) |
| Arabic | no checking: Chromium has no Arabic dictionary |

- Mistakes are underlined; a click offers corrections, "Ignore" or "Add to dictionary".
- General and per-site switches in the toolbar; Orba-themed menu in 5 languages.
- Password fields are never read.
- Not yet: Google Docs and canvas editors, PDF, rewriting.

**Status on 1 January 2027:** built into the compiled browser, where it starts (automated headless check); **corrections not yet checked on screen in this build, and no release yet**. The spelling dictionaries (French, English, Spanish, Italian) are downloaded through Helium services, which the user has to enable (to be checked after the build). The policy letting a school forbid it is still to be tried.

<p align="center"><img src="docs/captures/correcteur.png" alt="Correcting a French mistake" width="85%"></p>

## Passwords

OrbaPass-Browser (derived from KeePassXC-Browser, GPL-3.0, Manifest V3) stays inactive until the separate **OrbaPass** app, **not released yet**, is on the computer.

- **KDBX 4.1** vault, readable by KeePassXC; **Argon2id** key derivation; **HMAC-SHA-256** integrity.
- Encrypted exchanges between extension and app (libsodium), pairing approved by the user.
- Filling only after a user gesture, on the right domain, over HTTPS (except local or http-saved addresses).
- **Passkeys** (WebAuthn) and **TOTP** codes (RFC 6238).
- In the app: auto-lock, clipboard clearing, window excluded from screenshots.

<p align="center"><img src="docs/captures/orbapass-extension.png" alt="OrbaPass-Browser settings" width="85%"></p>

<p align="center"><img src="docs/captures/orbapass-coffre.png" alt="OrbaPass app with a fictitious vault" width="85%"></p>

<p align="center"><img src="docs/captures/extensions.png" alt="uBlock Origin bundled" width="85%"></p>

## Security and protocols

**Inherited from Chromium** (not tested by us): sandbox and site isolation, TLS 1.3 with post-quantum key exchange, HTTP/3 (QUIC), WebAuthn, WebRTC, WebAssembly, WebGPU.

**School policy files** ([`reglages/`](reglages/), **proposed, untested, not applied by default**):

| Area | Setting |
|---|---|
| Transport | HTTPS first, TLS 1.2 minimum |
| Network | encrypted DNS off, so the school's DNS and filtering still apply |
| Collection | metrics, suggestions, online spell check, preloading, sync and browser sign-in off |
| Personal data | no saved passwords or forms in the browser, third-party cookies blocked except school sites |
| Permissions | location and notifications denied, pop-ups blocked except school sites |
| Extensions | installation blocked, except Pix Companion |
| Shared computers | everything wiped on exit |
| Student computers | generative AI, social networks, games, streaming, gambling and filter bypass blocked; YouTube restricted mode |

The block list is indicative and incomplete: it does not replace network filtering and does not cover other browsers.

## GDPR

- OrbaScape adds no telemetry, no account and no Orba server.
- **Some outgoing connections remain**: Helium contacts Google for extension updates and adtidy.org for filter lists; Pix Companion comes from the Chrome Web Store; searches go to Startpage.
- A browser alone does not make a school compliant: it **helps compliance**. The privacy notice is still to be written.

## Known limits

- No Google Safe Browsing: network filtering remains necessary.
- No Widevine: protected video does not play.
- Pix lists Chrome, Edge and Firefox, not OrbaScape: check before a certification session.
- Unsigned packages; no automatic browser updates.

## Status and next steps

- Windows x64, built on GitHub Actions. **No release yet.**
- Tried by the author: name, logo, theme, home page and OrbaProf. OrbaPass-Browser 0.4.1 is in the sources; the browser still has to be rebuilt with it and tried.
- Planned, not done: all-users installers, Linux, Android.

## References consulted

> **OrbaScape is not certified, approved or independently audited.** These texts guided design choices; none of them "validates" the application.

| Source | What we took from it | Limit |
|---|---|---|
| [French education digital technical doctrine](https://doctrine-technique-numerique.forge.apps.education.fr/) (September 2026) | target framework: GDPR, RGS, ANSSI and CNIL references, HTTPS, ÉduConnect | sets no browser settings; cited ANSSI and CNIL texts not read one by one |
| GDPR | collect nothing | "helps compliance" only |
| [ANSSI CSPN certification of KeePassXC 2.7.9](https://messervices.cyber.gouv.fr/visas/ANSSI-CSPN-2025-16-rapport.pdf) | benchmark for a KDBX vault | **does not cover OrbaPass** |
| [Scarlata et al., USENIX Security 2026](https://www.usenix.org/conference/usenixsecurity26/presentation/scarlata) (ETH Zurich, USI) | no server, no password recovery, no downgrade | studies cloud password managers |
| 2025 work on extension clickjacking | fill only after a gesture | general reference |
| [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) | TOTP codes, tested with the standard's values | |
| [Public Suffix List](https://publicsuffix.org/) (MPL 2.0) | domain checks for passkeys | frozen at build time |
| EU Cyber Resilience Act | browsers and password managers are class I "important" products | applicability not checked |

**OrbaPass** had automated tests and a review by its own AI-assisted developer: not an independent audit. Known limit: passwords stay in memory while the vault is open.

<details>
<summary><b>Building (helium-windows documentation)</b></summary>

Windows packaging for [Helium](https://github.com/imputnet/helium).

## Credits

This repo is based on
[ungoogled-chromium-windows](https://github.com/ungoogled-software/ungoogled-chromium-windows),
but is pretty heavily modified for Helium. Huge shout-out to everyone behind ungoogled-chromium,
they made working with Chromium infinitely easier.

A huge thank you to [Depot](https://depot.dev/) for sponsoring our runners, which handle the Windows
builds of Helium. Their high-performance infrastructure lets us compile and package Helium at least
8 times faster than with GitHub-hosted runners, allowing us to release new builds within hours, not days.

## License
All code, patches, modified portions of imported code or patches, and
any other content that is unique to Helium and not imported from other
repositories is licensed under GPL-3.0. See [LICENSE](LICENSE).

Any content imported from other projects retains its original license (for
example, any original unmodified code imported from ungoogled-chromium remains
licensed under their [BSD 3-Clause license](LICENSE.ungoogled_chromium)).

## Building

### Setting up

On Windows 11, run this in an elevated PowerShell:

```powershell
irm https://raw.githubusercontent.com/imputnet/helium-windows/main/devutils/setup.ps1 | iex
```

It installs Git, clones helium-windows onto a [Dev Drive](https://learn.microsoft.com/en-us/windows/dev-drive/),
creating one if there isn't one yet, and installs Visual Studio, Python, 7-Zip, q and the other
requirements from [`.config\configuration.winget`](.config/configuration.winget). It skips what
is already done, so it is safe to run again, including from a checkout with
`powershell -ExecutionPolicy Bypass -File devutils\setup.ps1`. A checkout that isn't on a Dev
Drive gets a new clone on one, since builds are much faster there. See `Get-Help devutils\setup.ps1`
for options such as `-SkipDevDrive`, which you can pass like this:

```powershell
iex "& {$(irm https://raw.githubusercontent.com/imputnet/helium-windows/main/devutils/setup.ps1)} -SkipDevDrive"
```

### Building a release

In PowerShell, from the checkout:

```powershell
# Replace TAG_OR_BRANCH_HERE with a tag or branch name
git checkout --recurse-submodules TAG_OR_BRANCH_HERE
python build.py
python package.py
```

A zip archive and installers will be created under `build`.

If `build.py` fails while downloading, remove `build\download_cache` and run it again. If it
fails later, remove everything in `build` except `download_cache` before running it again.

## Developer info

Load the development tools into PowerShell from the checkout, then set up the source tree:

```powershell
. .\dev.ps1
he setup    # or `he setup -c` to clone Chromium instead of downloading it
he build
he run
```

Run `he` to list the other commands, such as `he sub`/`he unsub` for domain and name
substitution, `he pull` to update both repositories, and `he wt` for worktrees.

### Updating patches

`he setup` merges the helium-chromium patches into `patches` and applies them all with q.
Use `q` (or `quilt`, an alias for it) in `build\src` to edit and refresh patches. See
ungoogled-chromium's [docs/developing.md](https://github.com/ungoogled-software/ungoogled-chromium/blob/master/docs/developing.md#updating-patches)
section "Updating patches" for the workflow. Before committing, run `he unmerge` to move the
shared patches back, then `.\devutils\check_patch_files.sh` from Git Bash to check the series.
Run `he merge` to continue working afterwards.

### Updating the pruning list

```powershell
python helium-chromium\devutils\update_lists.py -t build\src --domain-regex helium-chromium\domain_regex.list
```

</details>
