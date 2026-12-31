/**
 * TCP-to-HTTP adapter for the PostgreSQL bridge.
 *
 * Exposes the HTTP-based PostgreSQL bridge on a local TCP port so a standard
 * PostgreSQL client (and therefore Drizzle, psql, or a serverless function)
 * can connect with an ordinary `postgres://` connection string.
 *
 * Each accepted TCP connection gets its own bridge session. Client bytes are
 * POSTed to the bridge; server bytes are long-polled back and written to the
 * socket.
 */
import { createServer } from "node:http";
import { createServer as createTcpServer, type Socket } from "node:net";

const LISTEN_PORT = Number(process.env.ADAPTER_PORT ?? 15434);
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

async function handleConnection(socket: Socket): Promise<void> {
  let sessionId: string;
  try {
    sessionId = await bridgeOpen();
  } catch {
    socket.destroy();
    return;
  }

  // Client -> bridge
  socket.on("data", (chunk: Buffer) => {
    void bridgeSend(sessionId, chunk).catch(() => socket.destroy());
  });

  socket.on("error", () => socket.destroy());

  // Bridge -> client
  try {
    for (;;) {
      const chunk = await bridgeRecv(sessionId);
      if (chunk === null) break;
      if (!socket.write(chunk)) {
        await new Promise<void>((resolve) => socket.once("drain", resolve));
      }
    }
  } catch {
    // Bridge unreachable; close the client socket.
  }

  socket.end();
}

createTcpServer((socket) => {
  void handleConnection(socket);
}).listen(LISTEN_PORT, "127.0.0.1", () => {
  console.log(`adapter listening on 127.0.0.1:${LISTEN_PORT}`);
});

// Keep the HTTP server module referenced so the process stays alive cleanly.
createServer((_req, res) => res.writeHead(404).end());
