#!/bin/bash
# records the app's voice on this Mac with the local Kokoro model; log: voice_record.log
cd "$(dirname "$0")"
PY="$HOME/Library/Application Support/VoiceStudio/runtime/project/.venv/bin/python"
unset HF_TOKEN HUGGING_FACE_HUB_TOKEN HUGGINGFACE_TOKEN
export HF_HUB_DISABLE_IMPLICIT_TOKEN=1 HF_HUB_DISABLE_TELEMETRY=1 PYTORCH_ENABLE_MPS_FALLBACK=1
{ date; caffeinate -i "$PY" tools/voice/generate.py; echo "== exit $?"; } > voice_record.log 2>&1
