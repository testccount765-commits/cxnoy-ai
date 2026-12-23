# CXNOY AI — Roblox Studio assistant

A small website with a neon-purple chat interface and a Node.js backend that connects to the OpenAI Responses API.

## Requirements
- Node.js 18 or newer
- An OpenAI API key (API usage may incur charges)

## Run locally
1. Extract this folder.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to a file named `.env`.
5. Put your API key after `OPENAI_API_KEY=` in `.env`. Do not put the key in `public/index.html` or share it.
6. Run `npm start`.
7. Open `http://localhost:3000`.

To use a different model, change `OPENAI_MODEL` in `.env` to a model available to your API account.

## Put it online
Deploy the folder to a Node.js host that supports environment variables. Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` in the host's secret/environment settings. Do not commit `.env` or expose the API key in browser code.

## Scope
CXNOY AI helps with Roblox Studio development, Luau, UI, debugging, and games you own or are authorized to edit. It is not an exploit executor or cheat generator.
