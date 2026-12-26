# On the rented GPU: the exact versions that worked on 2026-12-16. Prints INSTALL_OK at the end.
set -e
apt-get update -qq && apt-get install -y -qq ffmpeg >/dev/null
pip install -q torch==2.7.1 torchaudio==2.7.1 --index-url https://download.pytorch.org/whl/cu126
pip install -q "git+https://github.com/k2-fsa/OmniVoice@4d5ed0f0621507e8aebd4560bde316549e85c553" fastapi uvicorn python-multipart soundfile peft num2words
pip install -q transformers==5.20.2 tokenizers==0.23.3
pip uninstall -y -q torchvision || true
python -c "from omnivoice import OmniVoice"
echo INSTALL_OK
