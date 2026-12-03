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
- Expanded speech benchmark: 1,162 clips in 71 accent groups across the six UN languages and Cantonese, 13 models scored (Whisper tiny to large-v3-turbo, Qwen3-ASR 0.6B/1.7B, Rumble-2-Flash, Cohere Transcribe, Voxtral Mini Realtime, SenseVoice, FireRedASR2, GigaAM-v4, omniASR-LLM), plus Jais-ASR on Arabic and CPU timing. Qwen3-ASR-1.7B has the lowest or near-lowest error in every language. Scripts in `scripts/speech-bench/`, results in docs/MODELS.md and `docs/benchmarks/speech-expanded-2026-12-04.*`.
- Fixed: system/app audio capture stopped after the first phrase ("Audio chunks arrived too quickly"). Native audio chunks are now queued and transcribed in order.
- Live spoken-audio interview test: `scripts/audio-interview-smoke.mjs` plays an interviewer video, Cueglass listens to it and answers. Video: [docs/video/cueglass-audio-interview.mp4](docs/video/cueglass-audio-interview.mp4).
- See [docs/PROVIDERS.md](docs/PROVIDERS.md).
