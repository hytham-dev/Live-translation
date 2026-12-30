# LM Studio translation

The LM Studio engine transcribes speech on your computer with Whisper — the same
local models, download and graphics-processor options as offline subtitles — and
then translates each caption line with a language model served by
[LM Studio](https://lmstudio.ai/), or any OpenAI-compatible server you point it at.
It exists because Whisper's own translation writes English only: with a local
translation model, captions can be written in Spanish or any other language the
model handles, with no cloud account and no per-hour charge.

## Setup

1. In LM Studio, download a translation-capable model (a small one is right for
   captions: TranslateGemma 4B or Qwen3-4B, for example), load it, and start the
   local server (Developer tab). LM Studio's server listens on
   `http://127.0.0.1:1234` by default.
2. In this app, choose **Live translation**, then the **LM Studio** engine.
3. Leave the server address empty for LM Studio's default
   (`http://127.0.0.1:1234/v1`), or enter another OpenAI-compatible base URL.
   Leave the model empty to use whichever model LM Studio has loaded, or name
   one exactly as LM Studio does.
4. Pick the Whisper model and spoken language as for offline subtitles, choose
   the caption language, and start.

## What leaves the computer

Audio never does: Whisper transcribes locally. Caption *text* — each transcribed
line, the previous few lines for context, and your names-and-terms list — goes to
the server address you configured. With the default address that server is LM
Studio on this same computer, so nothing leaves the machine. If you enter another
computer's address, caption text goes there; the choice is yours and visible in
the setup sheet.

## Notes

- Translation runs line by line as Whisper concludes each fragment, and the
  caption grows as the model streams its answer. Expect captions roughly a
  second or two behind speech on a discrete graphics processor.
- If the server is not running or the model is not loaded, captions fall back to
  the source language and the status line says why; fixing LM Studio mid-session
  resumes translation without restarting.
- One caption language at a time, like the other local engines.
- Developers: `LMSTUDIO_BASE_URL`, `LMSTUDIO_MODEL` and `LMSTUDIO_API_KEY`
  environment variables override the setup sheet and supply the optional key.
