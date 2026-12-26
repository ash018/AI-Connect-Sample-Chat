# TensorPass AI Connect Setup & Troubleshooting

## Setup

### Install dependencies

```bash
npm install
npm install @tensorpass/aiconnect
```

### Configure environment variables

Create `.env.local` in the project root (do not commit real keys):

```env
VITE_TENSORPASS_KEY=tpk_your_site_key_here
```

Ensure the origin you use for testing (such as `http://localhost:5173`) is allowlisted for your site key in TensorPass.

### Run the dev server

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173/`).

## Notes & Troubleshooting

- **SDK API shape:** In this version of `@tensorpass/aiconnect`, `AiConnect` does not expose a `client.chat()` method; `client.fetch` is used for chat-completions-style requests.
- **Transient 503 (`provider_down`) errors:** If the upstream model/provider behind the wallet returns `503`, retry with short backoff or switch accounts/providers in the wallet or status bar.
- **Security:** If a live `tpk_` key was ever pasted into logs or shared code, rotate or revoke it.
