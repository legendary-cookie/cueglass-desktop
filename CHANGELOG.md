# Changelog

## Unreleased

- New look: icon title bar, status pills (listening, capture exclusion, active model), first-run checklist, answer cards with the question, a bold direct answer, numbered points, Copy and timing footer.
- Accounts: provider cards with status, Test connection and Get a key links; China/International regions for Kimi, GLM and Qwen.
- New providers: Qwen, OpenAI API key, OpenRouter, Groq and any OpenAI-compatible custom endpoint.
- DeepSeek, Kimi and GLM: token usage reported, length-capped answers no longer fail, reasoning text handled, readable balance/key/rate errors, suggested models when discovery is unavailable.
- Prep tab: company, role, job description, resume and notes, stored encrypted and used to tailor answers.
- One click on "Allow for this session, then answer" replaces hunting for the consent boxes on the first answer.
- Answers: points stay on separate lines even when the model runs them together; STAR only for past-experience questions; placeholders instead of invented personal facts.
- DeepSeek suggestions updated to `deepseek-flash` and `deepseek-v4-pro` (both modes verified live).
- Live dummy-interview smoke test and video: `scripts/dummy-interview-smoke.mjs`, [docs/video/cueglass-dummy-interview.mp4](docs/video/cueglass-dummy-interview.mp4), results in docs/VALIDATION.md.
- Speech: the six UN languages (English, Chinese, Spanish, French, Russian, Arabic) head the language menus; Chinese comes out in Simplified (or Traditional, your choice) instead of Whisper's default Traditional (prompt hint plus OpenCC conversion); Whisper uses up to 4 threads (about 1.7x faster than 2).
- Speech presets: "Higher accuracy" is now **Accent mode** (bundled small model), plus an optional **Best accuracy** download (large-v3-turbo, 547 MiB, hash-checked). See [docs/MODELS.md](docs/MODELS.md).
- Real-speech benchmark of all presets on 28 native and accented clips (see docs/MODELS.md); Accent mode is now recommended for Arabic, French and Spanish.
- **Qwen3-ASR 1.7B is now the bundled default speech engine** ("Best accuracy" preset), run locally through CrispASR 0.8.55 (CPU) as a background process bound to 127.0.0.1 with a random per-run key; it starts when you listen and closes on pause, stop, model change and quit. Whisper Fast/Balanced/Accent mode stay bundled for slower PCs; the large-v3-turbo download is now called "Whisper large". Auto language lets Qwen detect the language itself (CrispASR otherwise falls back to English and Qwen translates). Bundle with `scripts/bundle-qwen.ps1` (pinned, hash-checked). Live spoken interview: 5/5 questions transcribed correctly and answered 2.1–2.9 s after each question's transcript appeared.
- New setup and how-to video: [docs/video/cueglass-setup-and-use.mp4](docs/video/cueglass-setup-and-use.mp4), recorded by `scripts/tutorial-video.mjs`.
- Expanded speech benchmark: 1,162 clips in 71 accent groups across the six UN languages and Cantonese, 13 models scored (Whisper tiny to large-v3-turbo, Qwen3-ASR 0.6B/1.7B, Rumble-2-Flash, Cohere Transcribe, Voxtral Mini Realtime, SenseVoice, FireRedASR2, GigaAM-v4, omniASR-LLM), plus Jais-ASR on Arabic and CPU timing. Qwen3-ASR-1.7B has the lowest or near-lowest error in every language except Arabic, where Jais-ASR is best. Scripts in `scripts/speech-bench/`, results in docs/MODELS.md and `docs/benchmarks/speech-expanded-2026-12-04.*`.
- Fixed: system/app audio capture stopped after the first phrase ("Audio chunks arrived too quickly"). Native audio chunks are now queued and transcribed in order.
- Live spoken-audio interview test: `scripts/audio-interview-smoke.mjs` plays an interviewer video, Cueglass listens to it and answers. Video: [docs/video/cueglass-audio-interview.mp4](docs/video/cueglass-audio-interview.mp4).
- Review fixes: code in answers keeps its indentation (shown as a code block); Japanese kanji-only text is no longer converted to Chinese script; GLM key links open the China site by default like its API; the custom-endpoint test probes your saved model instead of a placeholder; a failed model refresh keeps the last list; changing a custom endpoint's host clears the old key; paid OpenAI requests respect the output budget; OpenAI discovery skips embedding/audio/realtime models; Compare passes all answers when they fit; the benchmark refill script clears stale cached transcripts.
- Security updates: Electron 44.12.1 (was 44.5.1), vite 8.4.1, and `npm audit fix` for build tools (cross-spawn, undici, source-map-js, fast-uri, @vitest/mocker). Left: tar and minimatch inside electron-builder (build-time only; fixes need a breaking electron-builder upgrade).
- See [docs/PROVIDERS.md](docs/PROVIDERS.md).
