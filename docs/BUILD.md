# Build the source snapshot

This repository holds the Cueglass source; the `v0.8.0` tag is the commit the 0.8.0 installer was built from. Private development history is excluded. (The `v0.6.0-source` tag is the clean snapshot published after the original 0.6.0 installer.)

Use Windows x64, Node 22.12 or later, npm, and the Windows .NET Framework 4.x C# compiler. Clone this public repository and use your ordinary account. Never copy another app's credentials or commit your own secrets.

```powershell
npm.cmd ci
npm.cmd run setup
npm.cmd run check
```

`setup` installs the official pinned Electron runtime. The native helper is compiled by the build. `check` runs lint, TypeScript, unit tests and the production build. No test authorizes real model inference, OAuth grants or recording.

To build the offline speech bundle, review `scripts/bundle-whisper.ps1` and `scripts/bundle-qwen.ps1`, then run them under your existing PowerShell script policy:

```powershell
& ([scriptblock]::Create((Get-Content -Raw scripts/bundle-whisper.ps1)))
& ([scriptblock]::Create((Get-Content -Raw scripts/bundle-qwen.ps1)))
node scripts/bundle-ocr.mjs
node scripts/bundle-vcruntime.mjs
npm.cmd run package
```

`bundle-whisper.ps1` downloads the official whisper.cpp x64 CPU runtime and the three pinned multilingual Whisper models (281,945,785 bytes). `bundle-qwen.ps1` downloads the CrispASR 0.8.55 Windows CPU runtime and the Qwen3-ASR 0.6B Q4_K model (631,026,336 bytes; the 1.7B model is an in-app download, not bundled). Both check sizes and SHA-256 and keep the licenses; they do not execute arbitrary model files. `bundle-ocr.mjs` downloads the pinned PP-OCRv6_small detection and recognition ONNX models (size and SHA-256 checked; `--from <dir>` uses local copies). `bundle-vcruntime.mjs` copies the Microsoft Visual C++ x64 runtime DLLs (14.40 or newer) from the official redist folder of an installed Visual Studio or Build Tools (`VC\Redist\MSVC\<version>\x64`); packaging places them next to `crispasr.exe` and, through `scripts/after-pack.mjs`, next to `onnxruntime.dll`, and the installer build checks their hashes. Packaging produces `release/<version>/win-unpacked`; keep every file together. Signing is not configured.

For the per-user installer, `scripts/build-installer.mjs` also requires the verified NSIS 3.0.4.1 compiler cache from electron-builder under `%LOCALAPPDATA%/electron-builder/Cache/nsis-3.0.4.1`. It stops clearly if that compiler is absent. Obtain the official electron-builder NSIS toolchain through its supported download/build setup; do not substitute an untrusted executable. Portable packaging does not require this NSIS cache.

```powershell
npm.cmd run installer
```

The installer includes setup guides and original vendor notices. It starts no app, login, service or recording. The `--old-validation` installer option requires the historical 0.5.4 payload and is only a developer upgrade fixture. Native smoke suites need their documented isolated profiles/fixtures and packaged release targets; historical suites may target older versions. Do not run them against your real session or credential store. `scripts/bundled-models-smoke.mjs` needs a locally created synthetic WAV fixture; test outputs and models are excluded from git.

Use `npm.cmd run dev` for one build and a manual app launch, without a watcher. Startup is offline and recording is stopped. Accounts are connected only through the UI; supported credentials are stored outside the repository in Windows-protected local storage. See USER-GUIDE.md, PRIVACY.md and VALIDATION.md for capabilities, consent controls and live-unverified paths.

To prepare release metadata, put the installer, `Cueglass-source-<version>.zip`, `LICENSE-Cueglass.txt` and the Electron and FFmpeg source archives in one folder, then run `node scripts/release-manifest.mjs <folder> <40-character source commit>`. It writes `release-manifest.json` (also copied to `docs/release-manifest.json`), `source-manifest.json` and `SHA256SUMS.txt`.
