/**
 * PostgreSQL TCP relay for cloudflared.
 *
 * Cloudflared quick tunnels expose HTTP(S) origins. This process accepts
 * PostgreSQL wire-protocol connections on a local port, wraps each byte stream
 * in a newline-delimited base64 envelope, and POSTs it to the tunnel origin.
 * The cloudflared edge terminates TLS and forwards the request here.
 *
 * Used only to make the local development database reachable from the Vercel
 * build and runtime environment. It is not part of the application bundle.
 */
import { createServer } from "node:http";
import { connect } from "node:net";

const LISTEN_PORT = Number(process.env.RELAY_LISTEN_PORT ?? 15432);
const TARGET_PORT = Number(process.env.RELAY_TARGET_PORT ?? 5432);
const TARGET_HOST = process.env.RELAY_TARGET_HOST ?? "127.0.0.1";

type Session = {
  id: string;
  socket: import("node:net").Socket;
};

const sessions = new Map<string, Session>();
let sessionCounter = 0;

function nextSessionId() {
  sessionCounter += 1;
  return `s${sessionCounter}_${Date.now().toString(36)}`;
}

/**
 * Receives an envelope describing a chunk of PostgreSQL bytes belonging to a
 * session. The session is created on first sight of an id.
 */
async function handleEnvelope(
  sessionId: string,
  direction: "up" | "down",
  payload: string,
) {
  if (direction === "up") {
    let session = sessions.get(sessionId);
    if (!session) {
      const socket = connect({ host: TARGET_HOST, port: TARGET_PORT });
      socket.on("data", (chunk) => {
        void push(sessionId, "down", chunk.toString("base64"));
      });
      socket.on("error", () => {
        sessions.delete(sessionId);
      });
      await new Promise<void>((resolve, reject) => {
        socket.once("connect", () => resolve());
        socket.once("error", reject);
      });
      session = { id: sessionId, socket };
      sessions.set(sessionId, session);
    }
    session.socket.write(Buffer.from(payload, "base64"));
    return;
  }

  const session = sessions.get(sessionId);
  if (session) {
    session.socket.write(Buffer.from(payload, "base64"));
  }
}

/**
 * Streams data back to the cloudflared edge by POSTing each chunk. The edge
 * streams the response body to the original TCP client.
 */
async function push(
  sessionId: string,
  direction: "up" | "down",
  base64: string,
) {
  try {
    const res = await fetch(process.env.RELAY_PUSH_URL ?? "", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, direction, payload: base64 }),
    });
    await res.arrayBuffer();
  } catch {
    // The edge may not be reachable; the session is torn down on socket error.
  }
}

const server = createServer((req, res) => {
  if (req.method !== "POST") {
    res.writeHead(405).end();
    return;
  }

  let body = "";
  req.on("data", (chunk) => {
    body += chunk;
  });

  req.on("end", () => {
    void (async () => {
      try {
        const parsed = JSON.parse(body) as {
          sessionId?: string;
          direction?: "up" | "down";
          payload?: string;
        };

        if (parsed.sessionId && parsed.direction && parsed.payload !== undefined) {
          await handleEnvelope(parsed.sessionId, parsed.direction, parsed.payload);
        }

        res.writeHead(200, { "content-type": "text/plain" }).end("ok");
      } catch {
        res.writeHead(400).end("bad request");
      }
    })();
  });
});

server.listen(LISTEN_PORT, "127.0.0.1", () => {
  console.log(`relay listening on 127.0.0.1:${LISTEN_PORT}`);
});
