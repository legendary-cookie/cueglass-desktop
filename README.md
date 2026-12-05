# Cueglass for Windows

A configurable desktop overlay for interview practice and permitted meeting assistance. Local multilingual speech transcription, streamed provider answers, and an optional comparison of up to three selected models.

**[Download the Windows installer](https://github.com/legendary-cookie/cueglass-desktop/releases/latest)** · **[Getting started](docs/QUICKSTART.md)** · **[Speech model guide](docs/MODELS.md)** · **[Troubleshooting](docs/TROUBLESHOOTING.md)**

The installer includes **Qwen3-ASR 0.6B** (the default "Recommended" speech engine) plus Fast, Balanced and Accent mode multilingual Whisper models. No separate Python, Ollama or model download is needed. Qwen3-ASR 0.6B needs about 1.2 GB of RAM while listening; on older or slower PCs choose Balanced or Fast. **Best accuracy** (Qwen3-ASR 1.7B, 1.4 GiB) is a one-click optional download in Speech presets for fast PCs. Online AI answers require your own supported account or separately billed provider credentials; local transcription works without them.

## New to Cueglass? Start here

**[Open the step-by-step beginner guide](docs/BEGINNER-GUIDE.md)** — plain-language instructions to download and install Cueglass, try it without an account, connect AI answers, and get help if something does not work.

## See it in action

<table>
<tr>
<td width="50%" valign="top"><a href="docs/video/cueglass-setup-and-use.mp4"><img src="docs/images/readme/cueglass-setup-and-use-preview.jpg" alt="Setup video: Cueglass answering a live interview question about designing a rate limiter"></a><br><b>Set up and use it in a real call</b> (2½ min, captions and the interviewer's voice): connect DeepSeek, add your resume and the job, choose the speech language, then Cueglass listens to an interviewer and answers three questions, one in Chinese.</td>
<td width="50%" valign="top"><a href="docs/video/cueglass-walkthrough.mp4"><img src="docs/images/readme/cueglass-walkthrough-preview.jpg" alt="Walkthrough video: an offline practice answer in Cueglass, no account needed"></a><br><b>Try it with no account</b> (40 s, captions): add a sample question, press Answer now and get an offline practice answer. The microphone stays off.</td>
</tr>
</table>

Click a picture to open the video, then press play.

## Configuration

Everything is set from four tabs. Recording and automatic answers stay off until you turn them on.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/images/readme/session.png" alt="Session tab with the first-run checklist, model choice and Answer now button"><br><b>Session</b> · first-run checklist, one or more answer models, Answer now or automatic answers after speech pauses.</td>
<td width="50%" valign="top"><img src="docs/images/readme/accounts.png" alt="Accounts tab with provider cards for DeepSeek, Kimi, GLM and Qwen"><br><b>Accounts</b> · sign in with a ChatGPT plan or add API keys; China or International region for Kimi, GLM and Qwen; Test connection before the call.</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/readme/prep.png" alt="Prep tab with company, role, job description and resume filled in"><br><b>Prep</b> · company, role, job description, resume and notes, stored encrypted and used to tailor answers.</td>
<td valign="top"><img src="docs/images/readme/speech.png" alt="Controls tab: speech language, answer language, Chinese characters and speech presets"><br><b>Speech</b> · speech and answer languages, Simplified or Traditional Chinese, and the offline speech presets (Qwen3-ASR by default; Balanced or Fast for slower PCs).</td>
</tr>
<tr>
<td valign="top"><img src="docs/images/readme/appearance.png" alt="Appearance panel: transparency, text size, theme, colors, pin and always-on-top"><br><b>Appearance</b> · see-through background, text size, theme and colors with a contrast check, pin, always on top and compact layout.</td>
<td valign="top"><img src="docs/images/readme/guardrails.png" alt="Visibility, shortcuts and usage guardrails"><br><b>Visibility, shortcuts and guardrails</b> · capture setting, global shortcuts, a paid-request switch and a per-session request budget.</td>
</tr>
<tr>
<td colspan="2" valign="top"><img src="docs/images/readme/timing.png" alt="Realtime timing settings"><br><b>Realtime timing</b> · how long the speech must pause before an automatic answer, and the minimum gap between automatic answers.</td>
</tr>
</table>

## Before you install

- Windows x64; Windows 11 recommended. See [requirements and measured results](docs/REQUIREMENTS.md).
- Installer is **unsigned**. Verify its SHA-256 against the release checksum. SmartScreen may warn; do not disable Windows security. If your organization blocks unsigned apps, obtain its approval or wait for a signed release.
- Use only where assistance and recording are permitted. Obtain required participant consent. The overlay's capture exclusion cannot guarantee invisibility in every share mode.
- Recording and automatic replies are off at launch. The installer creates no startup task/service and never starts recording or signs you in.

## What you can do

Choose a microphone, system playback or supported application audio. Choose a speech language, correct transcripts, and choose an independent answer language. Enable automatic speech-pause answers deliberately, or use Answer now. Select a provider and model for each answer card; Auto prefers lower usage/latency among available choices. Each additional card makes an additional request.

Connect a ChatGPT plan by signing in, or add API keys for DeepSeek, Kimi, GLM, Qwen, Claude, OpenAI, Gemini, OpenRouter, Groq or any OpenAI-compatible endpoint; see [AI providers and sign-in](docs/PROVIDERS.md). Fill in the Prep tab (company, role, job description, resume) to tailor answers.

Pin locks movement; Top controls always-on-top. Light/Dark/High contrast, custom colors, text size, compact mode and 0–90% background transparency are configurable. The tray provides Show/Hide, Settings, Pause and Quit. Global shortcuts are configurable, with collision feedback and recovery.

## Documentation

- [Beginner guide: follow along step by step](docs/BEGINNER-GUIDE.md)
- [Install, upgrade, uninstall and first session](docs/QUICKSTART.md)
- [Providers, audio, languages, automation, vision and controls](docs/USER-GUIDE.md)
- [Three bundled models, sizes, expected trade-offs and hashes](docs/MODELS.md)
- [Requirements, measured validation and limitations](docs/REQUIREMENTS.md)
- [Local versus remote data and responsible use](docs/PRIVACY.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Third-party notices and corresponding source links](docs/THIRD-PARTY.md)

## Source and build

This repository includes the Cueglass 0.7.0 source, tests, build scripts, and installer source. See [building from source](docs/BUILD.md). Private development history, credentials, personal sessions and raw diagnostic evidence are excluded. The `v0.6.0` tag records the original installer/documentation release; `v0.6.0-source` identifies the subsequently authorized source snapshot. The original installer bytes are unchanged.

## License

Original Cueglass code and documentation use the [MIT License](LICENSE), copyright 2026 legendary-cookie. You may use, modify, distribute and sell it, including in closed-source products, while retaining its copyright and license notice. Third-party models, runtimes and notices retain their own licenses; see [third-party notices](docs/THIRD-PARTY.md) and [NOTICE.md](NOTICE.md).

See the release manifest for exact runtime/model versions and checksums. Report issues without tokens, email/account identifiers, recordings, meeting screenshots or personal documents.
