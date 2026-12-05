# Offline speech presets

**Recommended (default): Qwen3-ASR 0.6B.** Bundled since 2026-12-05; the installer is about 0.9 GB smaller than with the 1.7B model. Weights: `qwen3-asr-0.6b-q4_k.gguf` (Apache-2.0, 631,026,336 bytes, SHA-256 `f63771c02dfa486d9399d41ab6ab8cd2d8ca24e077cd32130ea1f67f4fd8dade`, from `cstr/qwen3-asr-0.6b-GGUF` revision `58bd3202`). It makes a few more mistakes than the 1.7B model (most in Russian and Cantonese; see the Q4_K row in the [Expanded benchmark](#expanded-benchmark-1162-clips-71-accent-groups-13-models-plus-jais-asr-on-arabic-2026-12-04)) and needs about 1.2 GB of RAM while listening instead of about 2 GB.

**Best accuracy (optional download): Qwen3-ASR 1.7B.** Bundled as the default from 2026-12-04 to 0.7.0; now downloaded once from Speech presets. It runs locally through the included **CrispASR 0.8.55 CPU runtime** (MIT) as a background process that listens only on 127.0.0.1, needs a random per-run key, starts when you start listening and closes when you pause, stop or quit. Download: `qwen3-asr-1.7b-q4_k.gguf` (Apache-2.0, 1,490,915,200 bytes, SHA-256 `ec197cef7ccc589fdcae1becc3f4a3de119d0a41e790b898b519b1a048dad8d4`, from `cstr/qwen3-asr-1.7b-GGUF` revision `674df5d4`). It made the fewest mistakes in our tests (see [Expanded benchmark](#expanded-benchmark-1162-clips-71-accent-groups-13-models-plus-jais-asr-on-arabic-2026-12-04)); requirements are in [REQUIREMENTS.md](REQUIREMENTS.md).

**Set the speech language when you can.** With an explicit language Qwen3-ASR scored 10.1% / 3.0% / 7.2% / 2.2% / 7.1% / 14.4% / 57.6% (en / Mandarin / Cantonese / es / fr / ru / ar, 70-clip subset); with Auto it detects the language itself and scored 10.7% / 15.8% / 9.1% / 2.2% / 7.1% / 18.3% / 61.8%. In Auto mode it occasionally writes an English translation instead of the original words (2 of 40 non-Latin-script clips in that run).

The Whisper presets below run through the included official **whisper.cpp 1.9.2 CPU runtime**. These are OpenAI Whisper weights converted/quantized by whisper.cpp's upstream model repository, not different commercial transcription services. **Q5_1** is the quantization format; it reduces disk/memory compared with full-precision weights and may affect recognition quality.

| Preset | Exact compatible weights | Parameters (upstream family) | Exact file bytes | Practical expectation |
| --- | --- | --- | ---: | --- |
| Fast | `tiny-q5_1` / `ggml-tiny-q5_1.bin` | 39 million | 32,152,673 | Lowest compute/memory of these presets. Good starting point for weak CPUs; more recognition mistakes can occur on difficult speech. |
| Balanced | `base-q5_1` / `ggml-base-q5_1.bin` | 74 million | 59,707,625 | Middle resource cost. Start here, then judge your own language/microphone. |
| Accent mode | `small-q5_1` / `ggml-small-q5_1.bin` | 244 million | 190,085,487 | Use for strong accents, dialects and technical words. About 3x slower than Balanced; no guarantee on every utterance. |
| Whisper large (optional download) | `large-v3-turbo-q5_0` / `ggml-large-v3-turbo-q5_0.bin` | 809 million | 574,041,195 | Not bundled. Downloaded from the pinned revision and hash-checked when you click it. Needs a fast CPU and about 1 GB RAM. |

The three bundled presets are **multilingual**, not `.en` variants. Total weights: **281,945,785 bytes** (about 269 MiB). They are included in the installer, available immediately offline and hash-checked on selection. A clean profile starts on Recommended (Qwen3-ASR 0.6B); without the Qwen files it falls back to Balanced. Your explicit saved choices are retained during upgrades.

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

Qwen3-ASR made the fewest mistakes overall at Balanced-like speed on CPU, writes Simplified Chinese and punctuation by itself, and is the best on accented English by a wide margin. Russian errors are mostly formatting ("Wi-Fi" vs "wifi", "седьмым" vs "7-м"). This first test used Qwen3-ASR-0.6B Q8_0 through llama.cpp; the app ships the same model as Q4_K through CrispASR (see the top of this page).

### Expanded benchmark: 1,162 clips, 71 accent groups, 13 models plus Jais-ASR on Arabic (2026-12-04)

The 28-clip test above was too small to rank models, so it was repeated on 1,162 real recordings (2.4 hours, about 21,000 words and Chinese characters), up to 20 clips per accent group:

| Language | Accent groups (source) |
| --- | --- |
| English (496 clips) | US read speech (FLEURS); Irish, Scottish, Welsh, Northern, Southern and Midlands English (English dialects); 24 accents of conversational English including Nigerian, Kenyan, Ghanaian, Jamaican, Indian, Irish, Scottish, Southern British, US, Chinese, Vietnamese, Spanish, Latin American, Indonesian, Israeli and Eastern European speakers (EdAcc); English read by native speakers of Arabic, Mandarin, Hindi, Korean, Spanish and Vietnamese (L2-ARCTIC, one speaker each) |
| Chinese (220) | Standard Mandarin (FLEURS); Mandarin with Beijing, Northeastern, Ji-Lu, Jiao-Liao, Zhongyuan, Lan-Yin, Jiang-Huai and Southwestern accents (KeSpeech); Cantonese, Hong Kong (FLEURS) |
| Spanish (86) | Audiobook readers (MLS); Argentina, Chile, Colombia (Google crowdsourced); mixed countries including non-native speakers (Silencio) |
| French (80) | France (FLEURS and MLS); Quebec parliament speech; African-accented French |
| Russian (60) | Read speech (FLEURS); crowd-recorded phone speech and far-field speech (Golos) |
| Arabic (220) | Standard Arabic read (FLEURS) and broadcast (MGB-2, Al Jazeera); Egyptian broadcast (MGB-3); Algerian, Egyptian, Jordanian, Mauritanian, Moroccan, Palestinian, Emirati and Yemeni dialect speech (Casablanca) |

Every model got the clip's language as a hint and ran as a local server, so load time is not counted. Most models ran through [CrispASR](https://github.com/CrispStrobe/CrispASR) 0.8.55 (MIT) on the GPU (Vulkan, Radeon RX 9070 XT); Qwen3-ASR-0.6B through llama.cpp b12966 as before. Quantisations: Q4_K for the large models, Q8_0 for Qwen3-ASR-0.6B and GigaAM, Q5 for Whisper. Scoring is word error rate (character error rate for Chinese) after the same normalisation of reference and transcript: numbers spelled out, punctuation and case dropped, Chinese compared in Simplified, Arabic diacritics and letter variants unified. Rates over 100% mean the model invented or repeated text. Scripts: [scripts/speech-bench](../scripts/speech-bench/README.md). Raw results: [speech-expanded-2026-12-04.json](benchmarks/speech-expanded-2026-12-04.json), per-group table: [speech-expanded-2026-12-04.md](benchmarks/speech-expanded-2026-12-04.md).

Error rate by language (lower is better; – means the model does not support the language):

| Model | English | Mandarin | Cantonese | Spanish | French | Russian | Arabic |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Qwen3-ASR-1.7B** | **13.2%** | 6.3% | **6.9%** | 3.5% | 9.2% | 11.8% | 56.2% |
| Qwen3-ASR-0.6B | 14.8% | 7.5% | 9.7% | 4.2% | 11.6% | 19.8% | 60.7% |
| Qwen3-ASR-0.6B Q4_K (CrispASR, the bundled default since 2026-12-05) | 14.4% | 8.8% | 9.5% | 5.4% | 13.6% | 18.5% | 63.4% |
| Rumble-2-Flash | 14.7% | 22.8% | 29.5% | 4.0% | 10.6% | 18.1% | 58.5% |
| Cohere Transcribe | 16.6% | 32.6% | 22.7% | **2.1%** | **7.1%** | – | 54.0% |
| Whisper large-v3-turbo (Best accuracy preset) | 17.1% | 28.3% | 17.3% | 2.2% | 8.0% | 12.2% | 51.2% |
| Voxtral Mini 4B Realtime | 21.2% | 42.4% | 174% | 3.5% | 12.0% | 22.0% | 51.4% |
| Whisper small (Accent mode preset) | 19.7% | 35.2% | 100% | 6.5% | 17.0% | 23.5% | 67.4% |
| Whisper base (Balanced preset) | 23.2% | 44.3% | 260% | 13.8% | 28.5% | 39.4% | 82.0% |
| Whisper tiny (Fast preset) | 29.4% | 54.2% | 345% | 21.6% | 41.2% | 48.4% | 89.1% |
| omniASR-LLM-300M | 37.3% | 139% | 117% | 45.6% | 32.3% | 70.5% | 141% |
| FireRedASR2 (Chinese and English only) | 16.5% | **3.5%** | 10.3% | – | – | – | – |
| SenseVoice Small (Chinese and English only) | 20.4% | 10.3% | 11.1% | – | – | – | – |
| GigaAM-v4 (Russian and English only) | 15.9% | – | – | – | – | **4.8%** | – |
| Jais-ASR (Arabic and English; run on Arabic only) | – | – | – | – | – | – | **40.5%** |

Where the differences come from:

- **Accented Mandarin.** On standard Mandarin every good model is near 2–3%. On the KeSpeech regional accents (short sentences, phone microphones) Whisper large-v3-turbo falls to 18–47% and often writes words that sound similar but mean something else, while Qwen3-ASR-1.7B stays at 2–13%.
- **Accented English.** Scottish and Welsh English are easy for all good models (2–9%); the Irish dialect recordings are harder (22–37%). Conversational EdAcc speech is hardest: Nigerian English 25–41%, and every model is worst on overlapping, informal speech.
- **Arabic dialects** are the weak spot for every model. Standard Arabic is fine (the best models 8–11% on read speech, 14–19% on broadcast news), but Egyptian broadcast speech is 45–74%, Emirati 51–64% and Moroccan 78–87%. Jais-ASR, an Arabic specialist, has the lowest error in 8 of the 11 Arabic groups and is within 2.5 points of Cohere Transcribe in two more (Cohere is better on Yemeni, 65% vs 70%): standard Arabic 6.4% read and 11.2% broadcast, Egyptian broadcast 36% (Qwen3-ASR-1.7B 61%), Moroccan 54% (next best 78%). It is a 3.1 GB model that ran at only 1.3x real time on 14 CPU threads (no GPU build available yet), so it fits an optional Arabic download rather than live use on most PCs. Part of this is that dialects have no standard spelling, so a correct transcript can still differ from the reference.
- **Russian far-field audio:** GigaAM-v4 2%, Qwen3-ASR-1.7B 19%, Qwen3-ASR-0.6B 51%.
- **Cantonese:** the small Whisper models mostly answer in Mandarin or repeat themselves (100–345%); Qwen3-ASR-1.7B gets 6.9%.

Speed on CPU only (70 clips, 10 per language, 528 s of audio, 4 threads, nothing else running; "x real time" is audio length divided by processing time):

| Model | Runtime | Speed | Median per clip | Slowest clip |
| --- | --- | ---: | ---: | ---: |
| Rumble-2-Flash Q4_K | CrispASR | 7.4x | 0.78 s | 5.4 s |
| Whisper base Q5_1 (Balanced) | CrispASR | 4.7x | 0.86 s | 12.7 s |
| Qwen3-ASR-0.6B Q8_0 | llama.cpp | 4.2x | 1.43 s | 6.2 s |
| Qwen3-ASR-1.7B Q4_K | CrispASR | 2.7x | 2.30 s | 12.5 s |
| Qwen3-ASR-0.6B Q4_K (bundled default, measured 2026-12-05; 1.7B measured 3.8x in the same session) | CrispASR | 6.6x | 0.93 s | 6.3 s |
| Whisper small Q5_1 (Accent mode) | CrispASR | 2.1x | 3.14 s | 16.3 s |

On the GPU (Vulkan), Qwen3-ASR-1.7B ran at 31x and Qwen3-ASR-0.6B at 66x real time, measured while other tests shared the CPU.

**Conclusion.** Qwen3-ASR-1.7B is the best all-rounder: lowest or near-lowest error in English, Mandarin, Cantonese, Spanish, French and Russian, and on four CPU threads it is faster than today's Accent mode while making fewer mistakes in every language: about half as many in Spanish, French and Russian, a fifth as many in Mandarin. Qwen3-ASR-0.6B suits slower computers (Balanced-like speed with far fewer errors). Since 2026-12-05 the installer ships the 0.6B model (Q4_K, run through CrispASR on the same 1,162 clips: en 14.4%, Mandarin 8.8%, Cantonese 9.5%, es 5.4%, fr 13.6%, ru 18.5%, ar 63.4%) and offers the 1.7B model as a download. Arabic is the exception: Qwen3-ASR-1.7B is mid-pack there (56%) and Jais-ASR is clearly better (40.5%). Specialists win single languages (Jais-ASR for Arabic, GigaAM-v4 for Russian, FireRedASR2 for Mandarin, Cohere Transcribe for Spanish and French) but none covers all six. Integrated on 2026-12-04 as the bundled default (see the top of this page). The shipped portable CPU runtime gave the same results on all 1,162 clips within about a point (en 13.4%, Mandarin 6.4%, Cantonese 6.9%, es 3.8%, fr 9.2%, ru 13.1%, ar 57.0%).

Not tested to the end: Phonon-2.5 (English, Spanish, French and Russian only), Hojo-ASR-Multi-V1 (Spanish and French only, about 19 s per clip on CPU), GigaAM-Multilingual-v2 and omniASR-CTC-1B. They were downloaded and transcribe correctly in spot checks, but cannot be the default for a six-language app, so the full runs were stopped. Gaps in the test set: no Taiwan Mandarin, Saudi Arabic or Spain-only Spanish data was available without sign-in; some EdAcc groups have only 6–10 clips; each L2-ARCTIC group is one speaker.

## Provenance, hashes and licenses

Weights are pinned to `ggerganov/whisper.cpp` revision `5359861c739e955e79d9a303bcbc70fb988958b1` on Hugging Face. Sizes and SHA-256 values were checked against that revision's upstream LFS metadata and downloaded bytes. The installer contains the MIT copyright/license texts for OpenAI Whisper and whisper.cpp. No additional model license acceptance or gated download is required.

| Model | SHA-256 |
| --- | --- |
| Tiny Q5_1 | `818710568da3ca15689e31a743197b520007872ff9576237bda97bd1b469c3d7` |
| Base Q5_1 | `422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898` |
| Small Q5_1 | `ae85e4a935d7a567bd102fe55afc16bb595bdb618e11b2fc7591bc08120411bb` |
| Large-v3-turbo Q5_0 | `394221709cd5ad1f40c46e6031ca61bce88931e6e088c188294c6d5a55ffa7e2` |

[Pinned upstream catalog](https://huggingface.co/ggerganov/whisper.cpp/tree/5359861c739e955e79d9a303bcbc70fb988958b1) · [Whisper model/language trade-offs and MIT weights license](https://github.com/openai/whisper#available-models-and-languages) · [whisper.cpp quantization and memory reference](https://github.com/ggml-org/whisper.cpp) · [Runtime release](https://github.com/ggml-org/whisper.cpp/releases/tag/v1.9.2)
