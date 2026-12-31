/**
 * PostgreSQL-over-WebSocket client front-end.
 *
 * Presents the WebSocket bridge as a standard PostgreSQL TCP endpoint. A
 * PostgreSQL client connects here, the SSL negotiation is answered locally,
 * and the remaining bytes are shuttled over the WebSocket.
 *
 * This lets standard tooling (Drizzle, psql, node-postgres) speak to a
 * PostgreSQL server that is only reachable through an HTTP tunnel.
 */
import { createServer as createTcpServer, type Socket } from "node:net";
import WebSocket from "ws";

const LISTEN_PORT = Number(process.env.FRONT_PORT ?? 15440);
const WS_URL = process.env.FRONT_WS_URL ?? "ws://127.0.0.1:15435";

/** PostgreSQL SSLRequest packet code. */
const SSL_REQUEST_CODE = 80877103;

type Conn = {
  ws: WebSocket;
  /** Bytes received from the client before the socket was ready. */
  pending: Buffer[];
  /** True once the WebSocket is open and safe to send on. */
  ready: boolean;
};

const connections = new Set<Conn>();

function send(conn: Conn, payload: Buffer) {
  if (!conn.ready || conn.ws.readyState !== WebSocket.OPEN) {
    conn.pending.push(payload);
    return;
  }
  conn.ws.send(new Uint8Array(payload));
}

function flush(conn: Conn) {
  if (!conn.ready) return;
  while (conn.pending.length > 0) {
    const chunk = conn.pending.shift();
    if (chunk) conn.ws.send(new Uint8Array(chunk));
  }
}

createTcpServer((socket: Socket) => {
  const ws = new WebSocket(WS_URL, { perMessageDeflate: false });
  const conn: Conn = { ws, pending: [], ready: false };
  connections.add(conn);

  const cleanup = () => {
    connections.delete(conn);
    try {
      ws.close();
    } catch {
      // Already closing.
    }
    socket.destroy();
  };

  ws.on("open", () => {
    conn.ready = true;
    flush(conn);
  });

  ws.on("message", (data: Buffer) => {
    if (socket.writable) socket.write(data as Buffer);
  });

  ws.on("close", () => socket.end());
  ws.on("error", () => socket.destroy());

  // Client -> WebSocket. The first packet may be an SSLRequest, which must
  // be answered with "N" (SSL not supported) before the session starts.
  let negotiated = false;

  socket.on("data", (chunk: Buffer) => {
    if (!negotiated) {
      negotiated = true;

      if (chunk.length >= 8) {
        const length = chunk.readInt32BE(0);
        const code = chunk.readInt32BE(4);

        if (length === 8 && code === SSL_REQUEST_CODE) {
          // Answer locally and do not forward the SSLRequest.
          socket.write(Buffer.from([0x4e])); // 'N'
          return;
        }
      }

      send(conn, chunk);
      return;
    }

    send(conn, chunk);
  });

  socket.on("error", cleanup);
  socket.on("close", () => {
    connections.delete(conn);
    try {
      ws.close();
    } catch {
      // Already closed.
    }
  });
}).listen(LISTEN_PORT, "127.0.0.1", () => {
  console.log(`front listening on 127.0.0.1:${LISTEN_PORT}`);
});
