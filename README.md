# Health GPT

A small, locally run health-education chatbot demo. It explains everyday wellness topics in plain language. It does **not** diagnose, recommend personal treatment, or replace a trusted adult or health professional.

## Run it locally

1. Install Node.js 20.6 or later.
2. Copy `.env.example` to `.env` and add an OpenAI API key. Never commit `.env` or paste a key into a public repo.
3. In this folder, run `node --env-file=.env server.mjs`.
4. Open <http://127.0.0.1:3000>.

If you need help setting up an API key or billing, ask a parent or guardian. API use can cost money. The default model is `gpt-6-luna`; set `OPENAI_MODEL` in `.env` to change it.

## Safety and privacy

- This is for general health learning only. It must not be used for diagnosis, emergencies, medication doses, or personal treatment decisions.
- The page asks people not to enter names, contact details, symptoms tied to them, or other personal health information.
- The app does not save chat messages to a database or browser storage. When live mode is enabled, each message is sent to the OpenAI API for a reply. The API provider's data handling rules still apply; see [OpenAI API data controls](https://developers.openai.com/api/docs/guides/your-data).
- The server binds to `127.0.0.1` by default and does not log message text.
- An emergency keyword check shows a reminder to tell a trusted adult and contact local emergency services. It is not a complete emergency detector.
- Please don’t sell, monetize, or use this project for a side hustle. It’s for learning and personal use.

Without an API key the app runs in a small demo mode with a few sample topics; it does not pretend that those replies came from an AI model.

## Files

- `server.mjs` — local web server and Responses API call
- `public/` — chat interface
- `.env.example` — settings template with no secret values

## References

- [OpenAI Responses API](https://developers.openai.com/api/docs/guides/text?api-mode=responses)
- [OpenAI API data controls](https://developers.openai.com/api/docs/guides/your-data)
- [GPT-6 Luna model](https://developers.openai.com/api/docs/models/gpt-6-luna)
