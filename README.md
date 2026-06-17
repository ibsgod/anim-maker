# AI Animation Studio

A browser-based frame-by-frame animation studio (think a tiny Adobe Flash) with a generative-AI assist. Draw raster frames on a timeline, play them back at a configurable FPS (default 24), and use a cloud image model to generate new frames from a text prompt while matching the style of your existing drawing.

## Features

- Freehand drawing canvas (pen + eraser, color, brush size) with smoothed strokes
- Frame timeline: add / duplicate / delete / reorder / select frames
- Onion skinning (faint overlay of the previous frame)
- Playback with adjustable FPS, looping
- AI panel:
  - **Next frame** - continue the motion in the same style
  - **In-between** - generate a frame between two surrounding keyframes
  - **Extend frame** - inpaint/outpaint the current frame
- Export: WebM video and current-frame PNG

## Architecture

- **Frontend**: Vite + React + TypeScript, HTML5 Canvas 2D, `zustand` store. Each frame is an offscreen canvas (raster).
- **Backend**: a minimal Node/Express proxy in `server/` that holds your API key and talks to the image model. The browser only ever calls `/api/*`, so the key is never shipped to the client.
- Vite dev-proxies `/api` to the server on port `8787`.

## Setup

```bash
npm install
cp .env.example .env   # then edit .env and set ONE provider's key
```

On Windows PowerShell use `Copy-Item .env.example .env` instead of `cp`.

### AI provider (pick one)

- **Hugging Face (free monthly credits)** - create a token with the "Inference Providers" permission at https://huggingface.co/settings/tokens and set `HF_TOKEN` in `.env`. Uses `black-forest-labs/FLUX.1-Kontext-dev` (image-to-image), so it edits your frame while keeping its style. Free accounts get ~$0.10/month of inference credit (a handful of edits); change `HF_IMAGE_MODEL` to use a different model.
- **Google Gemini** - get a key at https://aistudio.google.com/apikey and set `GEMINI_API_KEY`. Uses `gemini-2.5-flash-image`. Note: image generation may not be available on the free tier.
- **OpenAI** - set `OPENAI_API_KEY`. Uses `gpt-image-1` (requires billing).

Auto-detected from whichever key is present (HF first, then Gemini, then OpenAI). Force one with `AI_PROVIDER=huggingface|gemini|openai`. Restart the server after editing `.env`.

Note: image-to-image takes one source image, so on Hugging Face the "In-between" mode uses the current frame as the base rather than truly interpolating two keyframes.

## Run

```bash
npm run dev
```

This starts both the proxy server (port 8787) and the Vite dev server. Open the printed local URL (default http://localhost:5173).

Drawing, the timeline, playback, and export all work without an API key. The AI panel requires `OPENAI_API_KEY` to be set in `.env`.

## Swapping the AI provider

The server defines an `AIProvider` interface in `server/providers/types.ts`. The default implementation (`server/providers/openai.ts`) uses OpenAI's `gpt-image-1` image-edit endpoint. To use Stability, Replicate, or a local model, implement the interface and swap it in `server/index.ts`.

## Notes / out of scope (v1)

Vector tools, layers, audio, multi-project management, and cloud persistence are not included. Frames live in memory for the session; a JSON save/load could be added later.
