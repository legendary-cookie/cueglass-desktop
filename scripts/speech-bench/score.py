"""Score bench2 transcripts. Usage: score2.py <evidence_dir> <out_json> <out_md>
Word error rate for en/es/fr/ru/ar, character error rate for Chinese and Cantonese (compared in Simplified script).
Both sides are normalised the same way: tags removed, lower case, digits spelled out, punctuation dropped,
Arabic diacritics and letter variants unified, ё -> е."""
import glob, json, os, re, statistics, sys, unicodedata
from num2words import num2words
import cn2an, opencc
E, out_json, out_md = sys.argv[1:4]
t2s = opencc.OpenCC('t2s')
man = {m['file']: m for m in json.load(open(os.path.join(E, 'accent-clips2', 'manifest.json'), encoding='utf8'))}
AR_DIAC = re.compile('[ؐ-ًؚ-ٰٟۖ-ۭـ]')
def spell(match, lang):
    s = match.group(0).replace(',', '')
    try: return ' ' + num2words(int(s) if s.isdigit() else float(s), lang=lang) + ' '
    except Exception: return ' ' + s + ' '
def norm(text, lang):
    s = unicodedata.normalize('NFKC', text or '')
    s = re.sub(r'<[^>]*>|\[[^\]]*\]|\([^)]*\)', ' ', s)
    if lang in ('zh', 'yue'):
        s = t2s.convert(s)
        try: s = cn2an.transform(s, 'an2cn')
        except Exception: pass
        s = ''.join(c for c in s if unicodedata.category(c)[0] not in 'PSZ')
        return list(s.lower())
    s = s.lower().replace('-', ' ').replace('’', "'")
    s = re.sub(r'\d+(?:[.,]\d+)?', lambda m: spell(m, {'en': 'en', 'es': 'es', 'fr': 'fr', 'ru': 'ru', 'ar': 'ar'}[lang]), s)
    if lang == 'ar':
        s = AR_DIAC.sub('', s); s = re.sub('[إأآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    if lang == 'ru': s = s.replace('ё', 'е')
    s = ''.join(' ' if unicodedata.category(c)[0] in 'PS' and c != "'" else c for c in s)
    return [w.strip("'") for w in s.split() if w.strip("'")]
def edits(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
LANG_NAME = {'en': 'English', 'zh': 'Chinese (Mandarin)', 'yue': 'Chinese (Cantonese)', 'es': 'Spanish', 'fr': 'French', 'ru': 'Russian', 'ar': 'Arabic'}
results, rows = {}, []
for path in sorted(glob.glob(os.path.join(E, 'bench2', '*.json'))):
    model = os.path.basename(path)[:-5]; data = json.load(open(path, encoding='utf8'))
    per = []
    for f, r in data.items():
        m = man.get(f)
        if not m: continue
        ref, hyp = norm(m['text'], m['lang']), norm(r.get('text', ''), m['lang'])
        e = edits(ref, hyp)
        per.append(dict(file=f, group=m['group'], lang=m['lang'], accent=m['accent'], n=len(ref), e=e, sec=r['sec'], audio=m['seconds'], failed=bool(r.get('err')) or not hyp))
    if not per: continue
    agg = lambda xs: round(sum(x['e'] for x in xs) / max(1, sum(x['n'] for x in xs)), 4)
    groups = {}
    for x in per: groups.setdefault(x['group'], []).append(x)
    langs = {}
    for x in per: langs.setdefault(x['lang'], []).append(x)
    results[model] = dict(
        clips=len(per), failed=sum(x['failed'] for x in per), wild=sum(x['e'] > 1.0 * max(1, x['n']) for x in per),
        rtf=round(sum(x['sec'] for x in per) / sum(x['audio'] for x in per), 4), median_sec=round(statistics.median(x['sec'] for x in per), 3),
        languages={l: dict(err=agg(xs), clips=len(xs)) for l, xs in langs.items()},
        groups={g: dict(err=agg(xs), clips=len(xs), lang=xs[0]['lang'], accent=xs[0]['accent']) for g, xs in groups.items()},
        clip_errors={x['file']: round(x['e'] / max(1, x['n']), 3) for x in per})
json.dump(results, open(out_json, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
# Markdown summary
order = ['en', 'zh', 'yue', 'es', 'fr', 'ru', 'ar']
lines = ['| Model | ' + ' | '.join(LANG_NAME[l] for l in order) + ' | Speed (x real time) | Failed or wild clips |', '|---|' + '---:|' * (len(order) + 2)]
def pct(v): return f'{v * 100:.1f}%'
ranked = sorted(results.items(), key=lambda kv: statistics.mean(v['err'] for v in kv[1]['languages'].values()))
for model, r in ranked:
    cells = [pct(r['languages'][l]['err']) if l in r['languages'] else '–' for l in order]
    lines.append(f'| {model} | ' + ' | '.join(cells) + f" | {1 / r['rtf']:.0f}x | {r['failed'] + r['wild']} |")
lines += ['', '## Per accent group (error rate; best model in bold)', '']
groups = sorted({g for r in results.values() for g in r['groups']})
models = [m for m, _ in ranked]
lines.append('| Group | Clips | ' + ' | '.join(models) + ' |'); lines.append('|---|---:|' + '---:|' * len(models))
for g in groups:
    vals = {m: results[m]['groups'][g]['err'] for m in models if g in results[m]['groups']}
    best = min(vals.values()) if vals else None
    clips = max(results[m]['groups'][g]['clips'] for m in vals)
    acc = next(results[m]['groups'][g]['accent'] for m in vals)
    lines.append(f'| {g} ({acc}) | {clips} | ' + ' | '.join((f'**{pct(vals[m])}**' if vals[m] == best else pct(vals[m])) if m in vals else '–' for m in models) + ' |')
open(out_md, 'w', encoding='utf8').write('\n'.join(lines) + '\n')
print('\n'.join(lines[:len(ranked) + 2]))
