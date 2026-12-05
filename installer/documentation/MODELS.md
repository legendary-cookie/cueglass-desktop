# Offline speech presets

**Recommended (default)** runs **Qwen3-ASR 0.6B** (Q4_K, 631,026,336 bytes, Apache-2.0) through the included **CrispASR 0.8.55 CPU runtime** (MIT). It runs as a background process bound to 127.0.0.1 with a random key for each run, starts when you listen and closes on pause, stop, model change and quit. In our tests it made few mistakes in English, Chinese, Spanish and French, including accents, close to the larger 1.7B model. It needs about 1.2 GB of RAM in use (3.1 GB reserved); on older or slower PCs choose Balanced or Fast. Pick your speech language for the best results; with Auto, Qwen detects the language itself.

**Best accuracy** (Qwen3-ASR 1.7B, Q4_K, 1,490,915,200 bytes, Apache-2.0) is not in the installer. Choose it in Speech presets to download it once (size and SHA-256 are checked). It makes the fewest mistakes, most noticeably in Russian and Cantonese, and needs a 6-core CPU and 16 GB RAM for live use (about 2 GB in use, 4.7 GB reserved).

The Whisper presets below run locally through the included official **whisper.cpp 1.9.2 CPU runtime**. These are OpenAI Whisper weights converted/quantized by whisper.cpp's upstream model repository, not different commercial transcription services. **Q5_1** is the quantization format; it reduces disk/memory compared with full-precision weights and may affect recognition quality.

| Preset | Exact compatible weights | Parameters (upstream family) | Exact file bytes | Practical expectation |
| --- | --- | --- | ---: | --- |
| Fast | `tiny-q5_1` / `ggml-tiny-q5_1.bin` | 39 million | 32,152,673 | Lowest compute/memory of these presets. Good starting point for weak CPUs; more recognition mistakes can occur on difficult speech. |
| Balanced | `base-q5_1` / `ggml-base-q5_1.bin` | 74 million | 59,707,625 | Middle resource cost. Start here, then judge your own language/microphone. |
| Accent mode | `small-q5_1` / `ggml-small-q5_1.bin` | 244 million | 190,085,487 | Larger model and higher CPU/latency cost; may improve difficult speech, without guaranteeing a more accurate result on every utterance. |

All Whisper presets are **multilingual**, not `.en` variants. Total Whisper weights: **281,945,785 bytes** (about 269 MiB). These four presets (Recommended, Fast, Balanced, Accent mode) are included in the installer, available immediately offline and hash-checked on selection. A clean profile starts on Recommended (Qwen3-ASR 0.6B). Your explicit saved choices are retained during upgrades.

## What results to expect

Whisper produces approximate text, not verified facts, speaker identity or guaranteed punctuation. Compare the transcript against what was said. Clean, single-speaker speech with a suitable language selection is an easier case than overlapping voices, background music, accents, unfamiliar names, very short clips or language switching. Test a short consented example in your own language before depending on it. Larger is not universally better and automatic language detection is not guaranteed. Manual correction is part of the workflow.

OpenAI documents a size/speed trade-off and language-dependent performance. Its published relative-speed figures come from a different PyTorch/GPU setup; they are **not Cueglass CPU benchmarks**. whisper.cpp's upstream reference memory figures (~273 MB Tiny, ~388 MB Base, ~852 MB Small) refer to its reference models and **are not measured memory requirements for these Q5_1 files**, nor total app RAM. The app, OS and meeting software need additional memory. See [measured release validation](REQUIREMENTS.md) for the specific synthetic test; Our accent benchmark (1,162 real clips) is in the project's docs/MODELS.md; it is not a guarantee for your voice or microphone.

If replies are delayed, first distinguish transcription time from provider/network response time. Fast can reduce local compute; a faster online model helps only the latter. If meaning is wrong, try an explicit speech language, reduce noise, correct text, or compare presets. Do not infer correctness from fluent generated answers.

## Provenance, hashes and licenses

Weights are pinned to `ggerganov/whisper.cpp` revision `5359861c739e955e79d9a303bcbc70fb988958b1` on Hugging Face. Sizes and SHA-256 values were checked against that revision's upstream LFS metadata and downloaded bytes. The installer contains the MIT copyright/license texts for OpenAI Whisper and whisper.cpp. No additional model license acceptance or gated download is required.

| Model | SHA-256 |
| --- | --- |
| Tiny Q5_1 | `818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7` |
| Base Q5_1 | `422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898` |
| Small Q5_1 | `ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb` |
| Qwen3-ASR 0.6B Q4_K (included) | `f63771c02dfa486d9399d41ab6ab8cd2d8ca24e077cd32130ea1f67f4fd8dade` |
| Qwen3-ASR 1.7B Q4_K (optional download) | `ec197cef7ccc589fdcae1becc3f4a3de119d0a41e790b898b519b1a048dad8d4` |

The Qwen3-ASR weights are pinned to `cstr/qwen3-asr-0.6b-GGUF` revision `58bd3202f835f46b24b17142cb503b0860c737a5` (0.6B) and `cstr/qwen3-asr-1.7b-GGUF` revision `674df5d44b50a63e7102a18895ed20e3f91de301` (1.7B); the CrispASR runtime is the official v0.8.55 `crispasr-windows-x86_64-cpu.zip` (SHA-256 `f3b9643b7874e66cd366cda81d37d101677f18ab6e3a3255ff65dae19a439740`).

[Pinned upstream catalog](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) · [Whisper model/language trade-offs and MIT weights license](https://github.com/openai/whisper#available-models-and-languages) · [whisper.cpp quantization and memory reference](https://github.com/ggml-org/whisper.cpp) · [Runtime release](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.2)
