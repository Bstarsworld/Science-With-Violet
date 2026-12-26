"""Runs on the rented GPU: Violet's calm voice reads every sentence in missing.json, the same way Studio does
(voice_server.py: quality 4 = 75 steps, best of 2 takes judged by Whisper words + speaker match, trimmed).
Resumable: sentences already in out/ are skipped. Progress in gen.log, scores in scores.jsonl."""
import json, os, sys, time, subprocess
from pathlib import Path
os.environ.setdefault("VOICE_BATCH", "12")
sys.path.insert(0, os.environ.get("BATCH_DIR", "/workspace/v"))
import torch, torchaudio
import voice_server as vs
from omnivoice.models.omnivoice import VoiceClonePrompt

# Whisper only takes 30 s at a time unless asked for timestamps: long takes crashed the first run at 2832/2903
vs._judge_load()
_asr0 = vs._asr
_heard = [""]
def _asr_long(x, **kw):
    if len(x["raw"]) > 16000 * 29:
        kw["return_timestamps"] = True
    r = _asr0(x, **kw); _heard[0] = r["text"]
    return r
vs._asr = _asr_long
_judge0 = vs._judge_take
def _judge_safe(a, t, ref):
    try:
        score, words, sim = _judge0(a, t, ref)
        # "honey bee" heard for "honeybee" is the right word: same letters in a row = all words right
        flat = lambda x: "".join(vs._norm_words(vs._spell(x)))
        if words < 1 and flat(t) == flat(_heard[0]):
            score, words = 3.0 + sim, 1.0
        return score, words, sim
    except Exception as e:          # never let one odd take stop the whole batch: score it 0 so it's left out
        print("judge failed:", str(e)[:120], flush=True)
        return (0.0, 0.0, 0.0)
vs._judge_take = _judge_safe

V = Path(os.environ.get("BATCH_DIR", "/workspace/v")); OUT = V / "out"; OUT.mkdir(exist_ok=True)
meta = json.loads((V / "meta.json").read_text(encoding="utf-8"))
items = json.loads((V / "missing.json").read_text(encoding="utf-8"))
if os.environ.get("LIMIT"):
    items = items[:int(os.environ["LIMIT"])]
SCORES = V / "scores.jsonl"
def read_scores():
    d = {}
    if SCORES.exists():
        for l in SCORES.read_text().splitlines():
            x = json.loads(l); d[x["k"]] = x
    return d
said = lambda x: x.get("say") or x["t"]      # "464 °C" is spoken (and checked) as "464 degrees Celsius"

from omnivoice import OmniVoice   # fp16 on this card (checked: same words and voice match as fp32, 2-3x faster)
model = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cuda:0", dtype=torch.float16)
prompt = VoiceClonePrompt.load(str(V / "prompt.pt"))
g = vs._gen_settings(json.dumps(meta.get("gen") or {}))
instruct = vs.clean_instruct(meta["instruct"]) if hasattr(vs, "clean_instruct") else meta["instruct"]
CH, ref = 48, str(V / "ref.wav")

def run(name, todo, n):
    """n takes of each sentence, the best one kept if it beats what is already there"""
    todo = sorted(todo, key=lambda x: len(said(x)))     # similar lengths together: less padding in each batch
    print(f"{name}: {len(todo)} to go", flush=True)
    t0 = time.time(); done = 0
    with open(SCORES, "a") as log:
        for i in range(0, len(todo), CH):
            chunk = todo[i:i + CH]
            old = read_scores()
            takes = vs._batch_speak(model, [said(x) for x in chunk for _ in range(n)], prompt, vs.STEPS[4], "English", instruct or None, g)
            for j, x in enumerate(chunk):
                (score, words, sim), a = max(((vs._judge_take(c, said(x), ref), c) for c in takes[j * n:(j + 1) * n]), key=lambda s: s[0][0])
                if x["k"] in old and words <= old[x["k"]]["words"] and (OUT / f"{x['k']}.ogg").exists():
                    continue
                wav = V / "tmp.wav"
                torchaudio.save(str(wav), vs._trim(a).reshape(1, -1), 24000)
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "libopus", "-b:a", "48k", str(OUT / f"{x['k']}.ogg")], check=True)
                log.write(json.dumps({"k": x["k"], "words": round(words, 3), "sim": round(sim, 3)}) + "\n"); log.flush()
            done += len(chunk); el = time.time() - t0
            print(f"{name}: {done}/{len(todo)}  {el / 60:.1f} min  ~{el / done * (len(todo) - done) / 60:.0f} min left", flush=True)

s = read_scores()
run("first pass", [x for x in items if x["k"] not in s or not (OUT / f"{x['k']}.ogg").exists()], 1)
s = read_scores()
run("second try", [x for x in items if s[x["k"]]["words"] < 0.95], 2)
s = read_scores()
bad = [x for x in items if s[x["k"]]["words"] < 0.9]
print(f"{len(items)} read, {len(bad)} still below 0.9", flush=True)
import tarfile
with tarfile.open(V / "out.tar", "w") as t:
    t.add(OUT, "out"); t.add(SCORES, "scores.jsonl")
print("ALL DONE", flush=True)
