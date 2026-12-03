# Offline Whisper presets

All presets run locally through the included official **whisper.cpp 1.9.2 CPU runtime**. These are OpenAI Whisper weights converted/quantized by whisper.cpp's upstream model repository, not different commercial transcription services. **Q5_1** is the quantization format; it reduces disk/memory compared with full-precision weights and may affect recognition quality.

| Preset | Exact compatible weights | Parameters (upstream family) | Exact file bytes | Practical expectation |
| --- | --- | --- | ---: | --- |
| Fast | `tiny-q5_1` / `ggml-tiny-q5_1.bin` | 39 million | 32,152,673 | Lowest compute/memory of these presets. Good starting point for weak CPUs; more recognition mistakes can occur on difficult speech. |
| Balanced (default) | `base-q5_1` / `ggml-base-q5_1.bin` | 74 million | 59,707,625 | Middle resource cost. Start here, then judge your own language/microphone. |
| Accent mode | `small-q5_1` / `ggml-small-q5_1.bin` | 244 million | 190,085,487 | Use for strong accents, dialects and technical words. About 3x slower than Balanced; no guarantee on every utterance. |
| Best accuracy (optional download) | `large-v3-turbo-q5_0` / `ggml-large-v3-turbo-q5_0.bin` | 809 million | 574,041,195 | Not bundled. Downloaded from the pinned revision and hash-checked when you click it. Needs a fast CPU and about 1 GB RAM. |

The three bundled presets are **multilingual**, not `.en` variants. Total weights: **281,945,785 bytes** (about 269 MiB). They are included in the installer, available immediately offline and hash-checked on selection. A clean profile starts on Balanced. Your explicit saved choices are retained during upgrades.

## What results to expect

Whisper produces approximate text, not verified facts, speaker identity or guaranteed punctuation. Compare the transcript against what was said. Clean, single-speaker speech with a suitable language selection is an easier case than overlapping voices, background music, accents, unfamiliar names, very short clips or language switching. Test a short consented example in your own language before depending on it. Larger is not universally better and automatic language detection is not guaranteed. Manual correction is part of the workflow.

OpenAI documents a size/speed trade-off and language-dependent performance. Its published relative-speed figures come from a different PyTorch/GPU setup; they are **not Cueglass CPU benchmarks**. whisper.cpp's upstream reference memory figures (~273 MB Tiny, ~388 MB Base, ~852 MB Small) refer to its reference models and **are not measured memory requirements for these Q5_1 files**, nor total app RAM. The app, OS and meeting software need additional memory. See [measured release validation](REQUIREMENTS.md) for the specific synthetic test; no general WER, accent benchmark or real-meeting accuracy score is claimed.

If replies are delayed, first distinguish transcription time from provider/network response time. Fast can reduce local compute; a faster online model helps only the latter. If meaning is wrong, try an explicit speech language, reduce noise, correct text, or compare Balanced and Accent mode. Do not infer correctness from fluent generated answers.

## Main languages, accents and dialects

The language menus list the six UN languages first: English, Chinese, Spanish, French, Russian and Arabic. The other Whisper languages follow under "More languages". All presets are the same multilingual models; the grouping only puts the common choices on top.

- **Chinese script.** Whisper often writes Mandarin in Traditional characters. Cueglass primes the decoder with a short sentence in the script you pick (Controls → Chinese characters, Simplified by default) and then converts the transcript to that script with [OpenCC](https://github.com/nk2028/opencc-js) (MIT). The hint alone still left 5 of 12 test transcripts in Traditional; the conversion fixes the rest. Text with Japanese kana is left alone. Language detection runs before the hint is read, so other languages are not pushed towards Chinese.
- **Accents and dialects.** Balanced is fine for English (including the accents tested below), Chinese and Russian. For Arabic, French and Spanish, strong accents or dialects, use Accent mode, and set the speech language explicitly instead of Auto. Best accuracy is the most accurate everywhere but too slow for live answers on this CPU.
- **Threads.** Whisper now uses up to 4 CPU threads (half the cores, at most 4), up from 2.

### Measured on this machine (16 cores, CPU only, 4 threads)

Five interview clips of 5 to 9 seconds from Windows text-to-speech voices (two English voices, one Mandarin) plus one Russian clip. Not a word-error-rate benchmark and not real accented speech.

| Preset | Time per clip | Result |
| --- | ---: | --- |
| Fast | ~0.7 s | Minor word errors |
| Balanced | ~1.3 s | English, Chinese and Russian correct except "our p99" heard as "RP99" |
| Accent mode | ~4 s | All correct, including "our P99" |

Four threads were about 1.7x faster than two on the same clips.

### Real speech: native speakers and accented English (2026-12-04)

28 real recordings, each cut to at most 20 s: 15 native-speaker clips from [Google FLEURS](https://huggingface.co/datasets/google/fleurs) (French, Arabic (Egypt), Mandarin, Russian, US English; 3 each, CC-BY 4.0), 1 Spanish clip from [Multilingual LibriSpeech](https://huggingface.co/datasets/facebook/multilingual_librispeech) (CC-BY 4.0), 6 conversational clips from the [Edinburgh International Accents of English Corpus](https://huggingface.co/datasets/edinburghcstr/edacc) (Scottish, Eastern European, Chinese, Catalan, US and one unlabelled speaker; CC-BY-SA 4.0) and 6 UK/Irish dialect clips from [english_dialects](https://huggingface.co/datasets/ylacombe/english_dialects) (Irish, Scottish, Welsh, Northern, Southern, Midlands; CC-BY-SA 4.0). Speech language Auto, 4 threads, 16-core CPU, no GPU.

Error rate = word error rate (character error rate for Chinese) against the reference transcript after removing case and punctuation. Lower is better. Numbers written as digits ("C14") count as errors against spelled-out references ("C FOURTEEN"), which inflates the accented-English row for every preset equally. Small samples: treat as direction, not a benchmark.

| Group (clips) | Fast | Balanced | Accent mode | Best accuracy |
| --- | ---: | ---: | ---: | ---: |
| Accented and dialect English (12) | 25% | 22% | 19% | 19% |
| English, native (3) | 13% | 8% | 9% | 7% |
| Chinese (3) | 44% | 23% | 27% | 1% |
| Russian (3) | 27% | 20% | 18% | 11% |
| French (3) | 44% | 35% | 16% | 2% |
| Arabic, Egyptian (3) | 61% | 51% | 17% | 7% |
| Spanish (1) | 32% | 13% | 3% | 0% |
| **All 28** | **32%** | **25%** | **18%** | **11%** |
| Time per clip (avg) | 0.9 s | 1.6 s | 5.4 s | 23.1 s |

What this means: Balanced is good enough for English with common accents, Chinese and Russian. For Arabic and French it misses a third to a half of the words, and Accent mode cuts that by more than half. Best accuracy is far better again but took longer than the clip itself, so it can't keep up with a live call on this CPU.

### Candidate: Qwen3-ASR-0.6B (same 28 clips, 2026-12-04)

[Qwen3-ASR-0.6B](https://huggingface.co/Qwen/Qwen3-ASR-0.6B) (Apache-2.0) run through llama.cpp b12966 (`llama-server`, model kept loaded) with the official [ggml-org Q8_0 files](https://huggingface.co/ggml-org/Qwen3-ASR-0.6B-GGUF) (767 MiB model + 204 MiB audio encoder). Same clips and scoring as above; language left on auto. Whisper times above include starting whisper-cli for every clip, Qwen times do not, so the speed columns favour Qwen somewhat.

| Group | Whisper Balanced | Whisper Accent mode | Whisper Best accuracy | Qwen3-ASR, CPU 4 threads | Qwen3-ASR, GPU (Vulkan, RX 9070 XT) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Accented and dialect English (12) | 22% | 19% | 19% | 9% | 9% |
| English, native (3) | 8% | 9% | 7% | 7% | 7% |
| Chinese (3) | 23% | 27% | 1% | 2% | 2% |
| Russian (3) | 20% | 18% | 11% | 19% | 19% |
| French (3) | 35% | 16% | 2% | 5% | 5% |
| Arabic, Egyptian (3) | 51% | 17% | 7% | 15% | 13% |
| Spanish (1) | 13% | 3% | 0% | 3% | 3% |
| **All 28** | **25%** | **18%** | **11%** | **9%** | **9%** |
| Time per clip (avg) | 1.6 s | 5.4 s | 23.1 s | 0.95 s | 0.13 s |

Qwen3-ASR made the fewest mistakes overall at Balanced-like speed on CPU, writes Simplified Chinese and punctuation by itself, and is the best on accented English by a wide margin. Russian errors are mostly formatting ("Wi-Fi" vs "wifi", "седьмым" vs "7-м"). Not yet integrated into the app.

## Provenance, hashes and licenses

Weights are pinned to `ggerganov/whisper.cpp` revision `5359861c739e955e79d9a303bcbc70fb988958b1` on Hugging Face. Sizes and SHA-256 values were checked against that revision's upstream LFS metadata and downloaded bytes. The installer contains the MIT copyright/license texts for OpenAI Whisper and whisper.cpp. No additional model license acceptance or gated download is required.

| Model | SHA-256 |
| --- | --- |
| Tiny Q5_1 | `818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7` |
| Base Q5_1 | `422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898` |
| Small Q5_1 | `ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb` |
| Large-v3-turbo Q5_0 | `394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2` |

[Pinned upstream catalog](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) · [Whisper model/language trade-offs and MIT weights license](https://github.com/openai/whisper#available-models-and-languages) · [whisper.cpp quantization and memory reference](https://github.com/ggml-org/whisper.cpp) · [Runtime release](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.2)
