# AI providers and sign-in

Open **Accounts**. Each provider has a card with a status dot, a key field, **Save**, **Test** and **Get a key ↗**.

| Provider | How you connect | Region choice |
|---|---|---|
| ChatGPT plan | **Continue with ChatGPT** (official sign-in, uses your Plus/Pro allowance) | – |
| DeepSeek | API key from platform.deepseek.com | – |
| Kimi (Moonshot) | API key | China (`api.moonshot.cn`) or International (`api.moonshot.ai`) |
| GLM (Zhipu / Z.ai) | API key | China (`open.bigmodel.cn`) or International (`api.z.ai`) |
| Qwen (Alibaba Model Studio) | API key | China (`dashscope.aliyuncs.com`) or International (`dashscope-intl.aliyuncs.com`) |
| Claude | Anthropic API key from console.anthropic.com | – |
| OpenAI API | Pay-per-use API key (separate from the ChatGPT plan) | – |
| Gemini, OpenRouter, Groq | API key | – |
| Custom endpoint | Any OpenAI-compatible URL: HTTPS, or HTTP on `localhost`/`127.0.0.1` (Ollama, LM Studio) | – |

**Pick the region where you made the key.** A China key does not work on the International endpoint, and the reverse.

**Why no "Sign in with Claude"?** Anthropic lets Claude Pro/Max subscriptions be used only in Claude's own apps and Claude Code, so Cueglass uses an Anthropic API key instead.

**Test** lists the provider's models. If the provider has no model list, it sends a one-token request, which needs paid-request consent for the session and may be billed a fraction of a cent.

If model discovery is unavailable, the picker shows suggested model IDs marked "· suggested"; you can always type an exact model ID. A rejected key shows an error instead of suggestions.

Common errors are translated: a bad key, an empty balance (with the provider's top-up page), and rate limits. Keys are stored only in Windows encrypted storage and are never shown again or logged.

## Prep

The **Prep** tab holds Company, Role, Job description, Resume (paste, or import a `.txt`/`.md` file up to 200 KB) and Notes. They are stored encrypted on this PC and sent only to the providers you allow for the session, as clearly marked reference text inside the context cap (resume trimmed first). Answers open with a one-line direct answer, then 2–4 numbered points; behavioural questions follow STAR.
