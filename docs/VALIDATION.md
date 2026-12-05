# Release 0.8.0 validation (2026-12-06)

- Lint, TypeScript, production build and 148 unit tests in 21 files passed; `npm run smoke` passed on Electron 44.12.1.
- Installer: 1,086,334,275 bytes (1.09 GB), 156 files; the build re-checked the Qwen3-ASR 0.6B, Whisper and PP-OCRv6 model hashes and the bundled VC++ runtime.
- `scripts/installer-qwen-check.mjs` (isolated silent install): installed in 9.2 s, 1.42 GB installed; model hashes, CrispASR runtime, OCR models, the six VC++ runtime DLLs next to both crispasr.exe and onnxruntime.dll, and the license files present; a clean profile starts on Qwen3-ASR 0.6B with speech ready; silent uninstall worked.
- In-app **Best accuracy** download (isolated profile, `evidence/model-download-check.mjs`): Qwen3-ASR 1.7B downloaded from the pinned Hugging Face commit (1,490,915,200 bytes, SHA-256 checked) and selected, no page errors; profile deleted afterwards.
- Read screen text (before release, same code): a Notepad window read exactly through the real UI; OCR about 0.3–0.5 s per normal window and about 3.5 s for a 2560-wide page. A module listing showed crispasr.exe and onnxruntime.dll loading the VC++ DLLs from the bundled folders, not System32.
- Not tested: a clean Windows PC without the VC++ runtime installed (no Windows Sandbox on the test PC).

# Release 0.7.0 validation (2026-12-04)

- Lint, TypeScript, production build and 128 unit tests in 20 files passed.
- `npm run smoke` passed on Electron 44.12.1: offline practice answer, sample question, recording refused without consent, encrypted storage, capture affinity 17/0/17.
- Installer: 1.89 GB (under NSIS's 2 GiB limit), 129 files; the build re-checked the Qwen3-ASR and Whisper model hashes.
- `scripts/installer-qwen-check.mjs` (isolated silent install): installed in 13 s, 2.23 GB installed; all four model hashes, the CrispASR runtime and the license files present; a clean profile starts on Qwen3-ASR with speech ready; silent uninstall worked.
- Live spoken interview on the **installed** 0.7.0 app (`CUE_EXE=... scripts/audio-interview-smoke.mjs`): Qwen3-ASR selected, 5/5 questions transcribed and answered by DeepSeek `deepseek-flash`, 2.1-2.9 s after each question's transcript appeared, Chinese in Simplified, no errors, no speech-engine process left running. Test copy uninstalled afterwards.
- Security: safe-anything scan reduced from 10 to 4 dependency findings; the remaining tar/minimatch advisories are inside electron-builder (build-time only).
- Not tested: a signed installer (still unsigned); global shortcuts Ctrl+Shift+X and Ctrl+Shift+S did not register on the test PC (another app likely holds them).

## Release 0.6.0 validation

- Lint, TypeScript and 85 unit tests in 14 files passed.
- Windows UI/main/native production build and directory packaging passed.
- All three multilingual Q5_1 models match the pinned upstream file sizes/SHA-256 values. Packaged native preset buttons selected each model without a download; all transcribed the artificial English fixture. Offline restart retained the chosen model.
- The isolated installer test verified rejection of an unrelated nonempty folder, installation of an older 0.5.4 fixture, refusal to upgrade/uninstall while that target was running, successful 0.6.0 upgrade after fixture Quit, all 115 installed payload files matching the build, preference preservation, offline presence of all three models, reinstall and uninstall. Uninstall removed the known app executable and retained an unrelated extra file and the external artificial user-data sentinel.
- The installer validation variant used the same NSIS script/payload/guard with a separate product/registry namespace. The actual user's active app and data were never uninstalled. The first harness run quoted NSIS's final `/D` argument incorrectly; its accidental validation install was identified and removed without launching it. The corrected final checks used fresh explicit fixture folders. Canonical paths are used by the guard to account for aliases/virtualized filesystem paths.
- Packaged answer-first regression passed: native provider picker, streaming, independent failure/answer cards, new-speech cancellation, repeated completion and offline model preference persistence. All requests were mocked, and recording endpoints stayed off.
- The complete public documentation and installed payload were audited for private files/data, source-path leakage and credential patterns. Runtime files/model files are compared with verified upstream/build artifacts; compiled archive contents are bounded. Published assets are checksum-verified against remote release metadata.

These are release acceptance checks, not hardware certification or a live meeting trial. No real microphone/system recording, provider inference, new OAuth grant or real screen transmission occurred. Windows 10/ARM64, other CPU/device combinations, every share mode and complete live OAuth/provider interoperability remain unverified. No signing certificate was purchased; the installer is unsigned.

Corresponding third-party source downloads accompany the release: exact Chromium FFmpeg revision `2b68d2babae73714846961fb0ee47e3b3d2e39a9` and Electron `44.5.1` source/patch archive. The full notices remain installed and publicly available. The public repo begins with a clean documentation commit; private application history, raw diagnostic evidence and user account/session data are not included.

## Unreleased: live DeepSeek dummy interview (2026-12-04)

Run: `npm run build`, then `DS_KEY=<key> node scripts/dummy-interview-smoke.mjs`. It drives the real UI with an isolated `--smoke` profile: paste key → Save → Test, fill Prep, pick DeepSeek, then answer five typed interviewer questions. Audio capture was not part of this run (questions are typed into the transcript).

| Check | Result |
|---|---|
| Test connection | OK · 2 models · ~100 ms |
| Live catalog | `deepseek-flash`, `deepseek-v4-pro` (older `deepseek-chat` / `deepseek-reasoner` still answer) |
| Modes | flash and v4-pro answer in default, fast and reasoning |
| Q1 behavioural (STAR from resume) | complete, 2.7 s, uses the resume's idempotency-RFC story |
| Q2 system design (rate limiter) | complete, 2.4 s |
| Q3 coding (cycle detection) | complete, 1.0 s, approach + O(n)/O(1), code on request |
| Q4 English question, answer language 中文 | complete, 1.6 s, answered in Chinese |
| Q5 Mandarin question, auto language | complete, 2.3 s, placeholders instead of invented facts |
| Bad key | "Bad API key" with the provider's message, key redacted |
| Renderer memory | flat (~10 MB heap) across the session; no page errors |

Video: [docs/video/cueglass-dummy-interview.mp4](video/cueglass-dummy-interview.mp4) (65 s, recorded from the renderer because the window is excluded from screen capture).

## Spoken-audio interview after the language update (2026-12-04)

`scripts/audio-interview-smoke.mjs` with `evidence/audio/interviewer.mp4` (122 s, Windows TTS voices: two English, one Mandarin), Balanced preset, 4 Whisper threads, Simplified Chinese hint, DeepSeek `deepseek-flash` Fast, mixed-language speech on. Nothing typed.

| Question (as transcribed) | Answer complete at | Time after question text |
| --- | ---: | ---: |
| Tell me about a time you disagreed with another team, and how you resolved it? | 26.6 s | 3.2 s |
| How would you design a rate limiter for our public order API? | 46.9 s | 3.2 s |
| (After a deploy, p99 latency jumped…) How would you debug that? | 72.5 s | 2.5 s |
| 你为什么想加入我们公司? | 92.4 s | 2.8 s |
| What is the time complexity of detecting a cycle in a linked list? | 114.0 s | 2.0 s |

5 of 5 answered automatically, no renderer errors. The Chinese question is now in Simplified characters (the run before this change gave 你為什麼想加入我們公司?). Balanced still hears "our p99" as "RP99"; Accent mode gets it right on the same clip. Not tested yet: real human accents, and Spanish, French and Arabic audio (no Windows voices installed for them).
