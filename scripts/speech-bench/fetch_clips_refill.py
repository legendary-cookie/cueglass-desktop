"""Build the expanded accent test set from Hugging Face datasets-server rows.
Usage: fetch_clips_refill.py <out_dir>. Clips: 16 kHz mono wav, 1.5-30 s, at most 10 per speaker, up to N per group."""
import json, os, random, shutil, urllib.error, subprocess, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
N = 20
API = 'https://datasets-server.huggingface.co'
def get(path, **q):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(f'{API}/{path}?' + urllib.parse.urlencode(q), timeout=90))
        except urllib.error.HTTPError as e:
            err = f'{e.code} {e.read()[:80]}'
            if e.code < 500 and e.code != 429: break
            time.sleep(3 + 5 * i)
        except Exception as e:
            err = str(e); time.sleep(3 + 5 * i)
    print('  api fail', q.get('dataset'), err[:80], flush=True); return {}
def num_rows(ds, cfg, split):
    for s in get('size', dataset=ds).get('size', {}).get('splits', []):
        if s['config'] == cfg and s['split'] == split: return s['num_rows']
    return 0
TEXT = ['raw_transcription', 'transcription', 'transcript', 'text', 'Text', 'sentence', 'prompt_text', 'GroundTruthText']
SPK = ['speaker_id', 'speaker', 'Speaker', 'client_id']
manifest_path = os.path.join(out, 'manifest.json')
refilled = ('en-edacc', 'en-l2')
manifest = [m for m in json.load(open(manifest_path, encoding='utf8')) if not m['group'].startswith(refilled)]
# Numbered clip paths are reused. Drop their cached transcripts before replacing audio.
caches = {Path(out).resolve().parent / 'bench2'}
if os.environ.get('BENCH_OUT'): caches.add(Path(os.environ['BENCH_OUT']).resolve())
for cache in sorted(caches):
    for path in cache.glob('*.json'):
        data = json.loads(path.read_text(encoding='utf8'))
        kept = {file: result for file, result in data.items() if not file.startswith(refilled)}
        if len(kept) != len(data):
            with TemporaryDirectory(dir=cache) as temp:
                updated = Path(temp) / path.name
                updated.write_text(json.dumps(kept, ensure_ascii=False), encoding='utf8')
                updated.replace(path)
for d in os.listdir(out):
    if d.startswith(refilled): shutil.rmtree(os.path.join(out, d))
done_groups = {m['group'] for m in manifest}
def text_of(row):
    for k in TEXT:
        v = row.get(k)
        if isinstance(v, str) and v.strip() and v.strip() != 'None': return v.strip()
def spk_of(row, fallback):
    for k in SPK:
        if row.get(k): return str(row[k])
    if row.get('ID'): return str(row['ID']).split('_')[0]
    return fallback
def audio_src(row):
    a = row.get('audio'); a = a[0] if isinstance(a, list) else a
    return a and a.get('src')
def long_enough(text, lang):
    return len(text.replace(' ', '')) >= 6 if lang in ('zh', 'yue') else len(text.split()) >= 4
def fetch(job):
    url, path = job
    raw = path + '.src'
    try:
        urllib.request.urlretrieve(url, raw)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-ac', '1', '-ar', '16000', path], check=True)
        sec = (os.path.getsize(path) - 44) / 32000
        if not 1.5 <= sec <= 30: os.remove(path); return None
        return round(sec, 2)
    except Exception as e:
        print('  clip fail', os.path.basename(path), str(e)[:60], flush=True)
        if os.path.exists(path): os.remove(path)
        return None
    finally:
        if os.path.exists(raw): os.remove(raw)
def collect(ds, cfg, split, lang, group_of, source, max_pages=60, per_group=N):
    """group_of(row) -> (group, accent label) or None. Scans pages in a spread order so many speakers appear."""
    total = num_rows(ds, cfg, split)
    if not total: print('SKIP (no rows)', ds, cfg, split, flush=True); return
    offs = list(range(0, total, 100)); random.Random(7).shuffle(offs)
    picked, per_spk = {}, {}
    for off in offs[:max_pages]:
        rows = get('rows', dataset=ds, config=cfg, split=split, offset=off, length=(5 if ds == 'google/fleurs' else 100)).get('rows', [])
        for r in rows:
            row = r['row']; g = group_of(row)
            if not g: continue
            group, accent = g
            if group in done_groups: continue
            lst = picked.setdefault(group, [])
            if len(lst) >= per_group * 1.3: continue
            t = text_of(row); src = audio_src(row)
            if not t or not src or not long_enough(t, lang): continue
            if 'duration' in row and isinstance(row['duration'], (int, float)) and not 1.5 <= row['duration'] <= 30: continue
            spk = spk_of(row, f'{off}-{r["row_idx"]}')
            if per_spk.get((group, spk), 0) >= 10: continue
            per_spk[(group, spk)] = per_spk.get((group, spk), 0) + 1
            lst.append(dict(text=t, src=src, speaker=spk, accent=accent))
        if picked and all(len(v) >= per_group * 1.3 for v in picked.values()) and group_of.__doc__ != 'bucket': break
    for group, lst in picked.items():
        if len(lst) < 5: print('  thin group skipped', group, len(lst), flush=True); continue
        d = os.path.join(out, group); os.makedirs(d, exist_ok=True)
        jobs = [(c['src'], os.path.join(d, f'{i:02d}.wav')) for i, c in enumerate(lst)]
        with ThreadPoolExecutor(8) as ex: secs = list(ex.map(fetch, jobs))
        kept = 0
        for c, (_, path), sec in zip(lst, jobs, secs):
            if sec is None or kept >= per_group:
                if sec is not None and os.path.exists(path): os.remove(path)
                continue
            kept += 1
            manifest.append(dict(file=os.path.relpath(path, out).replace('\\', '/'), group=group, lang=lang, accent=c['accent'],
                                 source=f'{source} ({ds} {cfg}/{split})', speaker=c['speaker'], seconds=sec, text=c['text']))
        done_groups.add(group)
        json.dump(manifest, open(manifest_path, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
        print(f'{group}: {kept} clips', flush=True)
def fixed(group, accent):
    return lambda row: (group, accent)
def bucket(prefix, field, rename=None, allow=None):
    def f(row):
        v = row.get(field)
        if not v or (allow and v not in allow): return None
        label = (rename or {}).get(v, v)
        return (prefix + '-' + ''.join(ch if ch.isalnum() else '_' for ch in label.lower()).strip('_'), label)
    f.__doc__ = 'bucket'
    return f
F = 'google/fleurs'
plan = [
 ('edinburghcstr/edacc', 'default', 'test', 'en', bucket('en-edacc', 'accent'), 'EdAcc'),
 ('chikingsley/l2-arctic-manual-v5.0-16k', 'default', 'test', 'en', bucket('en-l2', 'native_language'), 'L2-ARCTIC'),
 ('google/fleurs', 'es_419', 'test', 'es', fixed('es-latam-fleurs', 'Latin American'), 'FLEURS'),
]
for ds, cfg, split, lang, fn, source in plan:
    print('==', ds, cfg, flush=True)
    try: collect(ds, cfg, split, lang, fn, source, max_pages=200 if fn.__doc__ == 'bucket' else 30)
    except Exception as e: print('  ERROR', ds, cfg, str(e)[:120], flush=True)
print('ALL DONE', len(manifest), 'clips in', len({m['group'] for m in manifest}), 'groups', flush=True)
