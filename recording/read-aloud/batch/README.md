# Violet read-aloud batch (rented GPU)

1. `npm run build && node scripts/read-aloud-collect.mjs` writes `recording/read-aloud/missing.json` (what has no clip yet).
2. Upload to `/workspace/v` on the machine: `gen_batch.py`, `missing.json`, Studio's `voice_server.py`, and the voice's
   `prompt.pt`, `ref.wav`, `meta.json` (Studio voice `8e2a904402a9`; never put the voice files in this repo).
   `fs.py` (secret in `TOK`, port 8000) takes the uploads and hands the clips back.
3. `setup.sh` installs the versions that worked, then `HF_HOME=/workspace/hf python -u gen_batch.py > gen.log`.
   One take each, then best of 2 for the ones Whisper heard wrong. Safe to start again: finished clips are skipped.
4. On the PC: `bash sync.sh <pod id> <token file> <folder>` copies clips home as they are made.
5. `node scripts/read-aloud-import.mjs <folder>` adds them to the site (existing clips are never touched). Delete the machine.
