"""Run one speech model over the expanded clip set and save raw transcripts.
Usage: bench2.py <evidence_dir> <model_id> [port]. Writes <evidence>/bench2/<model_id>.json  {file: {text, sec, err?}}.
Each model runs as a persistent local server, so load time is not counted; the clip's language is passed as a hint."""
import base64, json, os, re, subprocess, sys, time, urllib.request, uuid
E, mid = sys.argv[1], sys.argv[2]; port = sys.argv[3] if len(sys.argv) > 3 else '8791'
GPU = os.path.join(E, 'crisp', 'vulkan', 'crispasr-windows-x86_64-vulkan', 'crispasr.exe')
CPU = os.path.join(E, 'crisp', 'src', 'build-cpu', 'bin', 'crispasr.exe')
M = os.path.join(E, 'models2'); W = os.path.join(os.path.dirname(E), 'bundled', 'whisper')
ALL = {'en', 'zh', 'yue', 'es', 'fr', 'ru', 'ar'}
EU = {'en', 'es', 'fr', 'ru'}
MODELS = {
 # id: (exe, backend, model file, languages, cantonese code or None)
 'whisper-tiny':   (GPU, 'whisper', os.path.join(W, 'ggml-tiny-q5_1.bin'), ALL, 'yue'),
 'whisper-base':   (GPU, 'whisper', os.path.join(W, 'ggml-base-q5_1.bin'), ALL, 'yue'),
 'whisper-small':  (GPU, 'whisper', os.path.join(W, 'ggml-small-q5_1.bin'), ALL, 'yue'),
 'whisper-large-v3-turbo': (GPU, 'whisper', os.path.join(E, 'models', 'ggml-large-v3-turbo-q5_0.bin'), ALL, 'yue'),
 'rumble-2-flash': (GPU, 'qwen3', os.path.join(M, 'rumble-2-flash-GGUF', 'rumble-2-flash-q4_k.gguf'), ALL, 'yue'),
 'qwen3-asr-1.7b': (GPU, 'qwen3-1.7b', os.path.join(M, 'qwen3-asr-1.7b-GGUF', 'qwen3-asr-1.7b-q4_k.gguf'), ALL, 'yue'),
 'qwen3-asr-0.6b-q4k': (GPU, 'qwen3', os.path.join(os.path.dirname(E), 'bundled', 'qwen', 'qwen3-asr-0.6b-q4_k.gguf'), ALL, 'yue'),
 'cohere-transcribe': (GPU, 'cohere', os.path.join(M, 'cohere-transcribe-03-2026-GGUF', 'cohere-transcribe-q4_k.gguf'), {'en', 'zh', 'yue', 'es', 'fr', 'ar'}, None),
 'voxtral-mini-4b-realtime': (GPU, 'voxtral4b', os.path.join(M, 'voxtral-mini-4b-realtime-GGUF', 'voxtral-mini-4b-realtime-q4_k.gguf'), ALL, None),
 'sensevoice-small': (GPU, 'sensevoice', os.path.join(M, 'sensevoice-small-GGUF', 'sensevoice-small-q4_k.gguf'), {'en', 'zh', 'yue'}, 'yue'),
 'firered-asr2': (GPU, 'firered-asr', os.path.join(M, 'firered-asr2-aed-GGUF', 'firered-asr2-aed-q4_k.gguf'), {'en', 'zh', 'yue'}, None),
 'omniasr-llm-300m': (GPU, 'omniasr-llm', os.path.join(M, 'omniasr-llm-300m-v2-GGUF', 'omniasr-llm-300m-v2-q4_k.gguf'), ALL, None),
 'omniasr-ctc-1b': (CPU, 'omniasr', os.path.join(M, 'omniASR-CTC-1B-v2-GGUF', 'omniasr-ctc-1b-v2-q4_k.gguf'), ALL, None),
 'gigaam-v4': (CPU, 'gigaam', os.path.join(M, 'gigaam-v4-GGUF', 'gigaam-v4-e2e-rnnt-q8_0.gguf'), {'en', 'ru'}, None),
 'gigaam-multilingual-v2': (CPU, 'gigaam-mlv2', os.path.join(M, 'gigaam-multilingual-v2-GGUF', 'gigaam-multilingual-v2-e2e-rnnt-q8_0.gguf'), EU, None),
 'jais-asr': (CPU, 'jais-asr', os.path.join(M, 'jais-asr-GGUF', 'jais-asr-q4_k.gguf'), {'en', 'ar'}, None),
 'hojo-asr-multi-v1': (CPU, 'hojo-asr', os.path.join(M, 'Hojo-ASR-Multi-V1-GGUF', 'hojo-asr-multi-v1-q4_k.gguf'), {'es', 'fr'}, None),
}
clips = os.path.join(E, 'accent-clips2'); man = json.load(open(os.environ.get('BENCH_SUBSET') or os.path.join(clips, 'manifest.json'), encoding='utf8'))
THREADS = os.environ.get('BENCH_THREADS', '8'); FORCE_CPU = os.environ.get('BENCH_CPU') == '1'
out_dir = os.environ.get('BENCH_OUT') or os.path.join(E, 'bench2'); os.makedirs(out_dir, exist_ok=True); out_path = os.path.join(out_dir, mid + '.json')
res = json.load(open(out_path, encoding='utf8')) if os.path.exists(out_path) else {}
url = f'http://127.0.0.1:{port}'
if mid == 'qwen3-asr-0.6b':
    L = os.path.join(E, 'llama')
    args = [os.path.join(L, 'cpu' if FORCE_CPU else 'vulkan', 'llama-server.exe'), '-m', os.path.join(L, 'models', 'Qwen3-ASR-0.6B-Q8_0.gguf'), '--mmproj',
            os.path.join(L, 'models', 'mmproj-Qwen3-ASR-0.6B-Q8_0.gguf'), '--port', port, '-t', THREADS, '--temp', '0', '-c', '4096', '--no-webui'] + ([] if FORCE_CPU else ['-ngl', '99'])
    langs, yue = ALL, 'yue'; health = '/health'
else:
    exe, backend, model, langs, yue = MODELS[mid]
    if FORCE_CPU: exe = CPU
    args = [exe, '--server', '--port', port, '--backend', backend, '-m', model, '-t', THREADS]
    if exe == CPU: args.append('-ng')
    health = '/health'
log = open(out_path + '.server.log', 'a', encoding='utf8')
def start(): return subprocess.Popen(args, stdout=log, stderr=subprocess.STDOUT)
srv = start()
OVERRIDE = {'gigaam-v4': {'en': 'auto'}, 'gigaam-multilingual-v2': {l: 'auto' for l in ALL}}
def ready():
    for _ in range(600):
        if srv.poll() is not None: raise SystemExit(f'server exited {srv.returncode}, see {out_path}.server.log')
        try: urllib.request.urlopen(url + health, timeout=2); return
        except urllib.error.HTTPError as e:
            if e.code != 503: return
            time.sleep(0.5)
        except Exception: time.sleep(0.5)
    raise SystemExit('server not ready')
def multipart(fields, path):
    b = uuid.uuid4().hex; parts = []
    for k, v in fields.items(): parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + open(path, 'rb').read() + b'\r\n')
    return b''.join(parts) + f'--{b}--\r\n'.encode(), b
def transcribe(path, lang):
    if mid == 'qwen3-asr-0.6b':
        body = {'messages': [{'role': 'user', 'content': [{'type': 'input_audio', 'input_audio': {'data': base64.b64encode(open(path, 'rb').read()).decode(), 'format': 'wav'}},
                {'type': 'text', 'text': 'Transcribe the audio.'}]}], 'temperature': 0, 'max_tokens': 512}
        r = urllib.request.Request(url + '/v1/chat/completions', json.dumps(body).encode(), {'Content-Type': 'application/json'})
        out = json.load(urllib.request.urlopen(r, timeout=300))['choices'][0]['message']['content']
        return re.sub(r'^\s*language\s+\S+?\s*<asr_text>', '', out).strip()
    data, b = multipart({'language': lang, 'response_format': 'json', 'temperature': '0'}, path)
    r = urllib.request.Request(url + '/v1/audio/transcriptions', data, {'Content-Type': f'multipart/form-data; boundary={b}'})
    return json.load(urllib.request.urlopen(r, timeout=300)).get('text', '').strip()
try:
    ready()
    if mid != 'qwen3-asr-0.6b':
        got = json.load(urllib.request.urlopen(url + '/health', timeout=5)).get('backend', '')
        if not backend.startswith(got): raise SystemExit(f'port {port} is served by backend {got!r}, expected {backend!r}; a stale server is running')
    todo = [m for m in man if m['lang'] in langs and m['file'] not in res]
    if todo:
        try: transcribe(os.path.join(clips, todo[0]['file']), OVERRIDE.get(mid, {}).get(todo[0]['lang'], todo[0]['lang'] if todo[0]['lang'] != 'yue' else 'zh'))  # warm-up
        except Exception as e: print('warm-up failed', e, getattr(e, 'read', lambda: b'')()[:200], flush=True)
    for i, m in enumerate(todo):
        lang = m['lang'] if m['lang'] != 'yue' else (yue or 'zh')
        lang = OVERRIDE.get(mid, {}).get(lang, lang)
        t = time.perf_counter()
        try: res[m['file']] = {'text': transcribe(os.path.join(clips, m['file']), lang), 'sec': round(time.perf_counter() - t, 3)}
        except Exception as e:
            res[m['file']] = {'text': '', 'sec': round(time.perf_counter() - t, 3), 'err': (str(e) + ' ' + str(getattr(e, 'read', lambda: b'')()[:150]))[:300]}
            if srv.poll() is not None:
                restarts = globals().get('restarts', 0) + 1; globals()['restarts'] = restarts
                res[m['file']]['err'] = 'server crashed on this clip; ' + res[m['file']]['err']
                print('server died at', m['file'], 'restart', restarts, flush=True)
                if restarts > 25: break
                srv = start(); ready()
        if i % 25 == 0:
            json.dump(res, open(out_path, 'w', encoding='utf8'), ensure_ascii=False)
            print(mid, i, '/', len(todo), m['group'], res[m['file']]['text'][:50], flush=True)
finally:
    srv.kill(); json.dump(res, open(out_path, 'w', encoding='utf8'), ensure_ascii=False)
    print(mid, 'done', len(res), 'errors', sum(1 for v in res.values() if v.get('err')), flush=True)
