/**
 * PostgreSQL bridge for serverless deployment environments.
 *
 * Vercel's build and runtime need a reachable PostgreSQL endpoint. This bridge
 * exposes the local database over HTTP using the PostgreSQL v3 wire protocol so
 * a small TCP-to-HTTP adapter can sit in front of it.
 *
 * Endpoints:
 *   POST /open   -> starts a session, returns { sessionId }
 *   POST /send   -> { sessionId, data(base64) } streams bytes to the server
 *   GET  /recv?sessionId= -> long-poll returns base64 bytes from the server
 *
 * This is deployment plumbing for environments without native TCP egress.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { connect, type Socket } from "node:net";

const PORT = Number(process.env.BRIDGE_PORT ?? 15433);
const PG_HOST = process.env.BRIDGE_PG_HOST ?? "127.0.0.1";
const PG_PORT = Number(process.env.BRIDGE_PG_PORT ?? 5432);

type Session = {
  socket: Socket;
  chunks: Buffer[];
  waiters: Array<(chunk: Buffer | null) => void>;
  closed: boolean;
};

const sessions = new Map<string, Session>();
let counter = 0;

function newId() {
  counter += 1;
  return `p${counter}_${Date.now().toString(36)}`;
}

async function openSession(): Promise<Session> {
  const socket = connect({ host: PG_HOST, port: PG_PORT });
  const session: Session = { socket, chunks: [], waiters: [], closed: false };

  socket.on("data", (chunk) => {
    // The PostgreSQL SSLRequest is an 8-byte packet with code 80877103.
    // Answer with "N" (SSL not supported) so the client proceeds in cleartext.
    if (
      chunk.length >= 8 &&
      chunk.readInt32BE(0) === 8 &&
      chunk.readInt32BE(4) === 80877103
    ) {
      socket.write(Buffer.from([0x4e]));
      return;
    }

    const waiter = session.waiters.shift();
    if (waiter) waiter(chunk);
    else session.chunks.push(chunk);
  });

  socket.on("close", () => {
    session.closed = true;
    for (const waiter of session.waiters) waiter(null);
    session.waiters = [];
  });

  socket.on("error", () => {
    session.closed = true;
    for (const waiter of session.waiters) waiter(null);
    session.waiters = [];
  });

  await new Promise<void>((resolve, reject) => {
    socket.once("connect", () => resolve());
    socket.once("error", reject);
  });

  return session;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 20_000_000) reject(new Error("payload too large"));
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function json(res: ServerResponse, status: number, payload: unknown) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "POST,GET,OPTIONS",
  });
  res.end(body);
}

const server = createServer((req, res) => {
  void (async () => {
    if (req.method === "OPTIONS") {
      json(res, 204, {});
      return;
    }

    const url = new URL(req.url ?? "/", "http://localhost");

    try {
      if (req.method === "POST" && url.pathname === "/open") {
        const session = await openSession();
        const sessionId = newId();
        sessions.set(sessionId, session);
        json(res, 200, { sessionId });
        return;
      }

      if (req.method === "POST" && url.pathname === "/send") {
        const parsed = JSON.parse(await readBody(req)) as {
          sessionId?: string;
          data?: string;
        };
        const session = parsed.sessionId ? sessions.get(parsed.sessionId) : undefined;
        if (!session || !parsed.data) {
          json(res, 404, { error: "session not found" });
          return;
        }
        session.socket.write(Buffer.from(parsed.data, "base64"));
        json(res, 200, { ok: true });
        return;
      }

      if (req.method === "GET" && url.pathname === "/recv") {
        const sessionId = url.searchParams.get("sessionId") ?? "";
        const session = sessions.get(sessionId);
        if (!session) {
          json(res, 404, { error: "session not found" });
          return;
        }

        const chunk = await new Promise<Buffer | null>((resolve) => {
          const buffered = session.chunks.shift();
          if (buffered) {
            resolve(buffered);
            return;
          }
          if (session.closed) {
            resolve(null);
            return;
          }
          session.waiters.push(resolve);
          setTimeout(() => {
            const index = session.waiters.indexOf(resolve);
            if (index >= 0) {
              session.waiters.splice(index, 1);
              resolve(null);
            }
          }, 20_000);
        });

        if (chunk === null) {
          json(res, 200, { data: null, closed: session.closed });
          return;
        }
        json(res, 200, { data: chunk.toString("base64"), closed: false });
        return;
      }

      json(res, 404, { error: "not found" });
    } catch (error) {
      json(res, 500, {
        error: error instanceof Error ? error.message : "bridge error",
      });
    }
  })();
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`bridge listening on 127.0.0.1:${PORT}`);
});
