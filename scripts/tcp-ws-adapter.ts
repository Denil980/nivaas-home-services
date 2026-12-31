/**
 * WebSocket-to-PostgreSQL bridge adapter.
 *
 * Cloudflare quick tunnels forward HTTP traffic, so raw TCP cannot be exposed
 * directly. This process accepts a WebSocket connection from the tunnel edge,
 * opens a matching session against the local PostgreSQL bridge, and shuttles
 * binary frames in both directions. A small TCP front-end then presents the
 * WebSocket as an ordinary PostgreSQL port for local clients.
 */
import { WebSocketServer, type WebSocket } from "ws";
import { createServer } from "node:http";

const PORT = Number(process.env.WS_ADAPTER_PORT ?? 15435);
const BRIDGE_URL = process.env.BRIDGE_URL ?? "http://127.0.0.1:15433";

async function bridgeOpen(): Promise<string> {
  const res = await fetch(`${BRIDGE_URL}/open`, { method: "POST" });
  const data = (await res.json()) as { sessionId: string };
  return data.sessionId;
}

async function bridgeSend(sessionId: string, data: Buffer): Promise<void> {
  await fetch(`${BRIDGE_URL}/send`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId, data: data.toString("base64") }),
  });
}

async function bridgeRecv(sessionId: string): Promise<Buffer | null> {
  const res = await fetch(`${BRIDGE_URL}/recv?sessionId=${sessionId}`);
  const data = (await res.json()) as { data: string | null };
  if (data.data === null) return null;
  return Buffer.from(data.data, "base64");
}

const httpServer = createServer((req, res) => {
  // Health endpoint for the tunnel edge.
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" }).end(
      JSON.stringify({ ok: true, service: "nivaas-db-bridge" }),
    );
    return;
  }
  res.writeHead(200, { "content-type": "text/plain" }).end("nivaas db bridge");
});

const wss = new WebSocketServer({ server: httpServer });

wss.on("connection", (ws: WebSocket) => {
  void (async () => {
    let sessionId: string;
    try {
      sessionId = await bridgeOpen();
    } catch {
      ws.close();
      return;
    }

    ws.on("message", (data: Buffer | ArrayBuffer | Buffer[], isBinary: boolean) => {
      // The front-end sends PostgreSQL wire bytes as binary frames. Text
      // frames are diagnostic messages and are ignored.
      if (!isBinary) return;

      const buffer = Array.isArray(data)
        ? Buffer.concat(data)
        : Buffer.isBuffer(data)
          ? data
          : Buffer.from(data as ArrayBuffer);
      void bridgeSend(sessionId, buffer).catch(() => ws.close());
    });

    ws.on("error", () => ws.close());

    try {
      for (;;) {
        const chunk = await bridgeRecv(sessionId);
        if (chunk === null) break;
        if (ws.readyState === ws.OPEN) ws.send(new Uint8Array(chunk), { binary: true });
      }
    } catch {
      // Bridge became unreachable.
    }

    try {
      ws.close();
    } catch {
      // Already closed.
    }
  })();
});

httpServer.listen(PORT, "127.0.0.1", () => {
  console.log(`ws adapter listening on 127.0.0.1:${PORT}`);
});
