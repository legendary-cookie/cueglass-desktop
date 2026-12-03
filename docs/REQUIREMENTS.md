# Requirements, performance and verification

## Platform and practical recommendations

The release is Windows **x64** only. Windows 11 is recommended; Windows 10 supports fewer capture paths. A working .NET Framework 4.x runtime is needed by the supplied native helpers. Windows microphone permission, an available audio device/process and applicable organizational permission may be necessary. ARM64-native, Windows 7/8, macOS and Linux builds are not provided or validated.

Process-specific playback loopback requires Windows build **20348 or newer**; common Windows 10 desktop builds are below this threshold. Documented window capture exclusion requires build **19041 or newer**; older/unsupported capture modes can include the overlay or show black. Meeting recipient shares remain path-dependent and unverified. See [Microsoft process loopback](https://learn.microsoft.com/en-us/samples/microsoft/windows-classic-samples/applicationloopbackaudio-sample/) and [window capture affinity](https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-setwindowdisplayaffinity).

These are **practical recommendations, not measured minimum specifications**:

| Use | Starting recommendation |
| --- | --- |
| Fast / light practice | Modern x64 CPU with at least four logical cores, 8 GB system RAM, SSD storage |
| Meeting app + Balanced/Small | 16 GB RAM or more and spare CPU capacity while the meeting runs; SSD recommended |
| Best accuracy (Qwen3-ASR 1.7B, the default) | 6-core or better x64 CPU and 16 GB RAM recommended. While listening it uses about 1.9 GB of RAM and reserves 4.7 GB (Windows commit charge), so 8 GB PCs work only with little else open. Choose Balanced or Fast on older or slower PCs. |
| GPU | Not required. All bundled speech runs on the CPU (Whisper: up to 4 threads; Qwen3-ASR: up to 4 threads); GPU capability is not used. |
| Disk | Allow about 5 GB free to download and install. Measured for 0.6.0: installer 1.89 GB, installed app 2.23 GB (most of it the Qwen3-ASR model). Optional downloads/exports need additional space. Exact installer and installed-payload sizes are in the release manifest. |
| Network | Not needed for the three included Whisper presets or offline practice; needed for sign-in/catalog refresh/online answers/optional downloads. |

No low-end hardware certification or universal real-time guarantee is claimed. If transcription lags, use Fast, reduce competing workload, and pause/correct if chunks are dropped. Installation includes the CPU runtime and weights; Python, FFmpeg CLI, Ollama and another local model service are not required for these presets.

## Small synthetic measurement

An English Windows TTS phrase, about 6.79 seconds of 16 kHz mono 16-bit PCM, was transcribed locally in fresh whisper-cli processes. Text: “Can you describe a difficult problem you solved, explain your decision, and tell me what you learned?” This is artificial speech, not a meeting recording.

Host: AMD Ryzen 7 9700X (8 cores / 16 logical processors), approximately 32 GB RAM, Windows 11 build 26200. Runtime: whisper.cpp 1.9.2 CPU, **two threads, GPU disabled**, explicit English, each Q5_1 model. Single sequential run per preset; elapsed wall time includes process startup/model initialization. Model bytes had been read for hashing, so filesystem cache was warm. Ordinary host workload was not controlled; these numbers are illustrative, not a rigorous latency benchmark or a hardware minimum.

| Preset | Packaged-runtime wall time | Observed artificial phrase result |
| --- | ---: | --- |
| Fast / Tiny Q5_1 | 0.759 s | Intended words recovered; original punctuation retained |
| Balanced / Base Q5_1 | 1.118 s | Intended words recovered; split into sentences with different punctuation |
| Higher accuracy / Small Q5_1 | 3.848 s | Intended words recovered; original punctuation retained |

This easy English fixture does not establish a WER, accent/noise quality ranking, multilingual accuracy, code-switch performance or meeting end-to-end latency. GPU/PyTorch speed charts elsewhere are not equivalent. Local capture/chunking, speech-pause gating and online provider streaming add additional delay.

## Qwen3-ASR 1.7B measurement (2026-12-04)

Same host, CrispASR 0.8.55 portable CPU build, Qwen3-ASR 1.7B Q4_K, model already loaded, 21 real clips (3 per language, 159 s of audio). Peak memory of the speech process: 1.9 GB in use, 4.7 GB reserved.

| Threads | Qwen3-ASR 1.7B | Whisper small (Accent mode) |
| --- | ---: | ---: |
| 4 | 4.7x real time (median 1.2 s per clip, slowest 3.9 s) | 3.5x |
| 2 | 3.3x real time (median 1.8 s, slowest 5.2 s) | 2.1x |

A 70-clip run on the same machine measured 2.7x on 4 threads, so plan for 3–5x on a fast desktop and less on laptops. Not measured on other hardware. Disk: the Qwen files add about 1.5 GB to the installation.

## Release checks and known gaps

Model sizes/hashes, offline availability, UI preset selection and offline restart persistence are verified with synthetic isolated profiles. Unit/type/lint, native build and packaged UI checks are run before publication. Installer lifecycle uses an isolated target/profile/registry namespace so the user's active installation and data are not uninstalled. See the release's validation summary for exact final checks and installer SHA-256.

Real Teams/Meet/Zoom recipient capture behavior, real audio-device quality, every Windows/device combination, live provider inference and complete OAuth inference flow are **not verified by these tests**. Smart Turn is not integrated; automatic replies use energy VAD/stable-text/question heuristics. The UI is English, despite multilingual speech/answer controls. Auto language and mixed speech remain fallible. The installer/app are unsigned and may trigger SmartScreen or organization policy. No OS security setting is changed or needs to be disabled.
