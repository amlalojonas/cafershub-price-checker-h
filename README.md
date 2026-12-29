# CafersHub Price Checker

A small server-side proxy and dashboard for the CafersHub Reseller API. It supports only:

- `GET /api/balance`
- `GET /api/bundles`
- `GET /api/mtn-verification?phone=...`
- `GET /healthz`

There is deliberately no order/purchase endpoint.

## Deploy on Render

1. Push this folder to a **new private GitHub repository** (do not add it to the UADS production repository).
2. In Render, create a new Web Service from that repository.
3. Runtime: Node; Build: `npm install`; Start: `npm start`; Health check: `/healthz`.
4. In the Render service's Environment page, add `CAFERSHUB_API_KEY` with the full API key. Do not put the key in source code, GitHub, this README, or browser JavaScript.
5. Deploy. Open the generated `onrender.com` URL and press **Refresh data**.

## Security notes

- The API key is only used by `server.js` on the server and is never returned to the browser.
- Do not enable public order endpoints or expose the API key to clients.
- Rotate the key in CafersHub if it was exposed.
- Use a private GitHub repository and restrict access to the Render service.
