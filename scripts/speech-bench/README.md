# Speech model benchmark

Scripts behind the expanded speech benchmark in [docs/MODELS.md](../../docs/MODELS.md). They are tools for
maintainers, not part of the app. Everything they download goes under `evidence/` (gitignored).

1. `fetch_clips.py evidence/accent-clips2` downloads the test clips from Hugging Face datasets
   (FLEURS, EdAcc, English dialects, L2-ARCTIC, KeSpeech, MLS, Google crowdsourced Spanish, Quebec and African
   French, Golos, MGB-2, MGB-3, Casablanca). Clips are 16 kHz mono WAV, 1.5 to 30 s, at most 20 per group.
   `fetch_clips_refill.py` refills EdAcc and L2-ARCTIC with up to 10 clips per speaker, because those sets have
   only a few speakers per accent. Some sources are research-only: keep the clips local, do not redistribute.
2. `bench.py <evidence> <model-id> [port]` runs one model as a local server (CrispASR 0.8.55 for most models,
   llama.cpp b12966 for Qwen3-ASR-0.6B) over every clip in a language the model supports, passing the clip's
   language. Output: `evidence/bench2/<model-id>.json`. Optional environment: `BENCH_SUBSET` (manifest to use),
   `BENCH_OUT`, `BENCH_THREADS`, `BENCH_CPU=1` (CPU build only).
   GigaAM-v4, GigaAM-Multilingual-v2, Jais-ASR, Hojo and omniASR-CTC need CrispASR built from source
   (commit e361fa2b, `cmake -B build-cpu -G Ninja -DCMAKE_BUILD_TYPE=Release` then `--target crispasr-cli`).
3. `phonon_run.py` runs Phonon-2.5 (ONNX) with the front end and greedy TDT decoding from its model card.
4. `score.py <evidence> <out.json> <out.md>` scores everything: word error rate, or character error rate for
   Chinese, after the same normalisation of both sides (numbers spelled out, punctuation dropped, Chinese compared
   in Simplified, Arabic diacritics and alef/ta marbuta/ya variants unified).

Python dependencies (run with `uv run --no-project --with ...`): `num2words`, `cn2an`,
`opencc-python-reimplemented`; Phonon also needs `onnxruntime` and `numpy`.
