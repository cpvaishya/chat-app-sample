# chat-app-sample

A minimal real-time chat app built with Node.js and browser APIs. It uses Server-Sent Events for live updates and has no external package dependencies.

## Run locally

Requires Node.js 18 or newer.

```sh
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Open it in multiple tabs to try chatting between clients. Set `PORT` to use a different port.

## How it works

- `server.js` serves the page, accepts messages at `POST /messages`, and broadcasts them through `GET /events`.
- `public/index.html` is the chat UI; names and message text are rendered as text rather than HTML.
- Messages are stored in memory (up to 100) and disappear when the server restarts. This is a learning sample, not a production-ready chat service.
