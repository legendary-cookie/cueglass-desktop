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
- See [docs/PROVIDERS.md](docs/PROVIDERS.md).
