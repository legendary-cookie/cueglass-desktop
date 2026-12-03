"""Phonon-2.5 ONNX batch transcriber, following the model card's contract.
Usage: phonon_run.py <model_dir> <clips_root> <manifest.json> <out.json>"""
import json, os, sys, time, wave
import numpy as np, onnxruntime as ort
mdir, root, man_path, out_path = sys.argv[1:5]
def hz_to_mel(f):
    f = np.asarray(f, float); m = f / (200.0 / 3)
    log = f >= 1000.0
    return np.where(log, 15.0 + np.log(np.maximum(f, 1e-10) / 1000.0) / (np.log(6.4) / 27.0), m)
def mel_to_hz(m):
    m = np.asarray(m, float); f = m * (200.0 / 3)
    return np.where(m >= 15.0, 1000.0 * np.exp((np.log(6.4) / 27.0) * (m - 15.0)), f)
def mel_fb(sr=16000, n_fft=512, n_mels=128, fmin=0.0, fmax=8000.0):
    fft_f = np.linspace(0, sr / 2, n_fft // 2 + 1)
    mel_f = mel_to_hz(np.linspace(hz_to_mel(fmin), hz_to_mel(fmax), n_mels + 2))
    fdiff = np.diff(mel_f); ramps = mel_f[:, None] - fft_f[None, :]
    w = np.maximum(0, np.minimum(-ramps[:-2] / fdiff[:-1, None], ramps[2:] / fdiff[1:, None]))
    return (w * (2.0 / (mel_f[2:n_mels + 2] - mel_f[:n_mels]))[:, None]).astype(np.float32)
FB = mel_fb()
WIN = np.zeros(512, np.float32); WIN[56:456] = np.hanning(400).astype(np.float32)  # symmetric Hann centred in the frame
def features(x):
    n = len(x) // 160
    x = np.concatenate([x[:1], x[1:] - 0.97 * x[:-1]]).astype(np.float32)
    x = np.pad(x, 256)
    frames = np.lib.stride_tricks.sliding_window_view(x, 512)[::160][:n]
    p = np.abs(np.fft.rfft(frames * WIN, axis=1)) ** 2
    m = np.log(p @ FB.T + 2 ** -24)
    m = (m - m.mean(0)) / (m.std(0, ddof=1) + 1e-5)
    return m[None].astype(np.float32)
def read_wav(p):
    with wave.open(p) as w:
        assert w.getframerate() == 16000 and w.getnchannels() == 1 and w.getsampwidth() == 2
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
so = ort.SessionOptions(); so.log_severity_level = 3
enc = ort.InferenceSession(os.path.join(mdir, 'encoder.exact2x2.onnx'), so, providers=['CPUExecutionProvider'])
so2 = ort.SessionOptions(); so2.log_severity_level = 3; so2.add_session_config_entry('session.disable_quant_qdq', '1')
dj = ort.InferenceSession(os.path.join(mdir, 'decoder_joint.int8.onnx'), so2, providers=['CPUExecutionProvider'])
vocab = [l.split(' ')[0] for l in open(os.path.join(mdir, 'vocab.txt'), encoding='utf8').read().split('\n') if l]
BLANK = 8192
def decode(e):
    T = e.shape[1]; h = np.zeros((2, 1, 640), np.float32); c = h.copy(); tok = BLANK; out = []; t = 0; k_emit = 0
    while t < T:
        lg, h2, c2 = dj.run(None, {'encoded': e[:, t], 'token': np.array([tok], np.int32), 'h': h, 'c': c}); lg = lg[0]
        k = int(np.argmax(lg[:8193])); d = int(np.argmax(lg[8193:]))
        if k != BLANK: out.append(k); tok = k; h, c = h2, c2; k_emit += 1
        if k == BLANK and d == 0: d = 1
        if d == 0 and k_emit >= 10: d = 1
        if d > 0: k_emit = 0
        t += d
    pieces = [vocab[i] for i in out if not (vocab[i] in ('<unk>', '<pad>') or vocab[i].startswith('<|'))]
    return ''.join(pieces).replace('▁', ' ').strip()
man = json.load(open(man_path, encoding='utf8'))
res = json.load(open(out_path, encoding='utf8')) if os.path.exists(out_path) else {}
for i, m in enumerate(man):
    if m['file'] in res: continue
    x = read_wav(os.path.join(root, m['file'])); t0 = time.perf_counter()
    text = decode(enc.run(None, {'features': features(x)})[0])
    res[m['file']] = {'text': text, 'sec': round(time.perf_counter() - t0, 3)}
    if i % 50 == 0:
        json.dump(res, open(out_path, 'w', encoding='utf8'), ensure_ascii=False); print(i, m['file'], text[:60], flush=True)
json.dump(res, open(out_path, 'w', encoding='utf8'), ensure_ascii=False)
print('done', len(res))
