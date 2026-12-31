/**
 * PostgreSQL client over WebSocket.
 *
 * Some deployment targets (notably serverless builders and edge runtimes) do
 * not expose raw TCP egress, so a standard `postgres://` connection cannot be
 * opened. This module speaks the PostgreSQL v3 wire protocol over a WebSocket
 * instead, using the same wire format, so the existing `pg`-compatible client
 * only needs a different transport.
 *
 * The implementation covers the subset of the protocol the application uses:
 * startup, cleartext or MD5 password authentication, simple and extended
 * query execution, and ready-for-query status handling.
 */
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import WebSocket from "ws";

/* ==========================================================================
   SCRAM-SHA-256 (RFC 5802 / RFC 7677)
   PostgreSQL's default authentication method. Implemented here because the
   WebSocket transport needs to complete the exchange itself.
   ========================================================================== */

function int32(value: number): Buffer {
  const buffer = Buffer.alloc(4);
  buffer.writeInt32BE(value, 0);
  return buffer;
}

/**
 * Frames a message with a type byte and an int32 length, matching the
 * PostgreSQL v3 protocol.
 *
 * The length field counts the body plus four bytes, which is the framing the
 * reference `pg` client produces.
 */
function framedMessage(type: number, body: Buffer): Buffer {
  const message = Buffer.alloc(5 + body.length);
  message.writeUInt8(type, 0);
  message.writeInt32BE(body.length + 4, 1);
  body.copy(message, 5);
  return message;
}

function xorBuffers(a: Buffer, b: Buffer): Buffer {
  const result = Buffer.alloc(a.length);
  for (let i = 0; i < a.length; i += 1) {
    result[i] = a[i] ^ b[i];
  }
  return result;
}

function hmac(key: Buffer, message: Buffer): Buffer {
  return createHmac("sha256", key).update(message).digest();
}

function sha256(value: Buffer): Buffer {
  return createHash("sha256").update(value).digest();
}

interface ScramState {
  clientNonce: string;
  clientFirstBare: string;
  serverFirst: string;
  salt: Buffer;
  iterations: number;
  saltedPassword: Buffer;
}

function parseServerFirst(message: string) {
  const fields = new Map<string, string>();
  for (const part of message.split(",")) {
    const index = part.indexOf("=");
    if (index > 0) fields.set(part.slice(0, index), part.slice(index + 1));
  }
  return {
    nonce: fields.get("nonce") ?? "",
    salt: Buffer.from(fields.get("s") ?? "", "base64"),
    iterations: Number(fields.get("i") ?? "4096"),
  };
}

/**
 * Produces the client-final message and the expected server signature for the
 * given password and server challenge.
 */
function buildScramResponse(
  state: ScramState,
  serverFirst: string,
  password: string,
) {
  const parsed = parseServerFirst(serverFirst);
  // The server echoes the client nonce and appends its own, so the full
  // nonce value is what the client must send back.
  const nonce = parsed.nonce;

  // Channel binding "biws" is the base64 of "n,," (no channel binding).
  const channelBinding = "biws";
  const clientFinalWithoutProof = `c=${channelBinding},r=${nonce}`;

  const serverFirstMessage = `r=${nonce},s=${parsed.salt.toString("base64")},i=${parsed.iterations}`;
  const authMessage = `${state.clientFirstBare},${serverFirstMessage},${clientFinalWithoutProof}`;

  const saltedPassword = pbkdf2Sync(
    password,
    parsed.salt,
    parsed.iterations,
    32,
    "sha256",
  );

  const clientKey = hmac(saltedPassword, Buffer.from("Client Key", "utf8"));
  const storedKey = sha256(clientKey);

  const clientSignature = hmac(
    storedKey,
    Buffer.from(authMessage, "utf8"),
  );
  const clientProof = xorBuffers(clientKey, clientSignature);

  const serverKey = hmac(saltedPassword, Buffer.from("Server Key", "utf8"));
  const serverSignature = hmac(
    serverKey,
    Buffer.from(authMessage, "utf8"),
  );

  const clientFinal = `${clientFinalWithoutProof},p=${clientProof.toString("base64")}`;

  return { clientFinal, serverSignature };
}

export interface WireQueryResult {
  fields: { name: string; dataTypeID: number }[];
  rows: unknown[][];
  rowCount: number;
  command: string;
}

type Message = {
  type: "data" | "ready" | "error" | "notice";
  payload: Buffer;
};

export class WebSocketPostgresClient {
  private ws: WebSocket | null = null;

  private incoming = Buffer.alloc(0);

  private readyResolvers: Array<(value: void) => void> = [];

  private errorRejectors: Array<(reason: Error) => void> = [];

  private currentRows: unknown[][] = [];

  private currentFields: { name: string; dataTypeID: number }[] = [];

  private currentCommand = "";

  private currentError: Error | null = null;

  constructor(
    private readonly url: string,
    private readonly credentials: {
      user: string;
      password: string;
      database: string;
      applicationName?: string;
    },
  ) {}

  private connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.url, {
        perMessageDeflate: false,
        // Some networks resolve the tunnel hostname to IPv6 first, which is
        // unreachable from the sandbox. Prefer IPv4 for stability.
        family: 4,
        handshakeTimeout: 30_000,
      });
      this.ws = ws;

      ws.on("open", () => {
        void this.performStartup().then(resolve).catch(reject);
      });
      ws.on("error", (error) => reject(error));
      ws.on("close", () => {
        this.ws = null;
      });
      ws.on("message", (data: Buffer) => this.onData(data));
    });
  }

  private async performStartup() {
    const user = this.credentials.user;
    const database = this.credentials.database;

    // StartupMessage: protocol 3.0, no SSL negotiation over WebSocket.
    // StartupMessage: int32 length, int32 protocol version, then
    // key/value pairs as null-terminated strings, terminated by a final null.
    const pairs: [string, string][] = [
      ["user", user],
      ["database", database],
      ["application_name", this.credentials.applicationName ?? "nivaas"],
      ["client_encoding", "UTF8"],
      ["DateStyle", "ISO, MDY"],
    ];

    let body = Buffer.alloc(0);
    for (const [key, value] of pairs) {
      body = Buffer.concat([
        body,
        Buffer.from(key, "utf8"),
        Buffer.from([0]),
        Buffer.from(value, "utf8"),
        Buffer.from([0]),
      ]);
    }
    body = Buffer.concat([body, Buffer.from([0])]);

    const message = Buffer.alloc(8 + body.length);
    message.writeInt32BE(8 + body.length, 0);
    message.writeInt32BE(196608, 4); // protocol 3.0
    body.copy(message, 8);
    this.write(message);

    await this.waitForReady();

    const salt = Buffer.concat([this.lastSalt]);
    const inner = createHash("md5")
      .update(this.credentials.password + user, "utf8")
      .digest();
    const outer = createHash("md5").update(inner).update(salt).digest("hex");

    const passwordMessage = Buffer.concat([
      Buffer.from([0x70, 0, 0, 0]),
      Buffer.from(outer, "utf8"),
      Buffer.from([0]),
    ]);
    passwordMessage.writeInt32BE(passwordMessage.length, 0);
    this.write(passwordMessage);

    await this.waitForReady();
  }

  /**
   * Performs the SCRAM-SHA-256 exchange. The server drives the flow: it sends
   * the mechanisms list, we pick SCRAM-SHA-256, then the client and server
   * first messages are exchanged.
   */
  private async performScram(): Promise<void> {
    const clientNonce = randomBytes(18).toString("base64");
    // PostgreSQL's own client sends an empty username here; the server takes
    // the authenticated user from the startup packet.
    const clientFirstBare = `n=,r=${clientNonce}`;
    const clientFirst = `n,,${clientFirstBare}`;

    // SASLInitialResponse: mechanism name (null terminated) followed by the
    // length-prefixed initial response.
    const initialPayload = Buffer.from(clientFirst, "utf8");
    if (process.env.WS_PG_DEBUG) {
      console.log(
        `[pg-wire] client-first="${clientFirst}" len=${initialPayload.byteLength}`,
      );
    }

    // Body: mechanism as a null-terminated string, then the initial response
    // prefixed with its int32 byte length.
    // The mechanism is sent as a null-terminated string, then the initial
    // response prefixed with its int32 byte length.
    // The mechanism name is a null-terminated string, followed by the
    // length-prefixed initial response.
    const mechanism = Buffer.from("SCRAM-SHA-256\0", "utf8");
    const body = Buffer.concat([
      mechanism,
      int32(initialPayload.byteLength),
      initialPayload,
    ]);

    this.write(framedMessage(0x70, body));

    const serverFirst = await this.waitForMessage("R");
    if (process.env.WS_PG_DEBUG) {
      console.log(`[pg-wire] server-first raw: ${serverFirst}`);
    }
    const parsed = parseServerFirst(serverFirst);
    const state: ScramState = {
      clientNonce,
      clientFirstBare,
      serverFirst,
      salt: parsed.salt,
      iterations: parsed.iterations,
      saltedPassword: Buffer.alloc(0),
    };

    const { clientFinal, serverSignature } = buildScramResponse(
      state,
      serverFirst,
      this.credentials.password,
    );

    // SCRAMClientFinalMessage: type byte 'p' with the raw client-final text.
    this.write(framedMessage(0x70, Buffer.from(clientFinal, "utf8")));

    const serverFinal = await this.waitForMessage("R");
    const expected = serverSignature.toString("base64");
    if (!serverFinal.includes(expected)) {
      throw new Error("SCRAM server signature verification failed.");
    }

    await this.waitForReady();
  }

  private pendingMessages: Array<{ type: string; payload: Buffer }> = [];

  private messageWaiters: Array<{
    type: string;
    resolve: (value: string) => void;
  }> = [];

  private waitForMessage(type: string): Promise<string> {
    const index = this.pendingMessages.findIndex((m) => m.type === type);
    if (index >= 0) {
      const [message] = this.pendingMessages.splice(index, 1);
      return Promise.resolve(message.payload.toString("utf8"));
    }
    return new Promise((resolve) => {
      this.messageWaiters.push({ type, resolve });
    });
  }

  private lastSalt: Buffer = Buffer.alloc(0);

  private write(payload: Buffer) {
    if (process.env.WS_PG_DEBUG) {
      console.log(
        `[pg-wire] -> ${payload.length} bytes ${payload.subarray(0, 48).toString("hex")}`,
      );
    }
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(new Uint8Array(payload));
    }
  }

  private onData(chunk: Buffer) {
    this.incoming = Buffer.concat([this.incoming, chunk]);

    for (;;) {
      if (this.incoming.length < 5) return;

      const type = String.fromCharCode(this.incoming[0]);
      const length = this.incoming.readInt32BE(1);
      if (this.incoming.length < length + 1) return;

      const payload = this.incoming.subarray(5, length + 1);
      this.incoming = this.incoming.subarray(length + 1);

      if (process.env.WS_PG_DEBUG) {
        console.log(
          `[pg-wire] type=${JSON.stringify(type)} len=${length} payload=${payload.subarray(0, 40).toString("hex")}`,
        );
      }

      this.handleMessage(type, payload);
    }
  }

  private handleMessage(type: string, payload: Buffer) {
    switch (type) {
      case "R": {
        // Authentication message.
        const code = payload.readInt32BE(0);
        if (code === 3) {
          // Cleartext password requested.
          const inner = createHash("md5")
            .update(this.credentials.password + this.credentials.user, "utf8")
            .digest();
          const msg = Buffer.concat([
            Buffer.from([0x70, 0, 0, 0]),
            inner,
            Buffer.from([0]),
          ]);
          msg.writeInt32BE(msg.length, 0);
          this.write(msg);
        } else if (code === 5) {
          // MD5 salt.
          this.lastSalt = payload.subarray(4);
          const inner = createHash("md5")
            .update(this.credentials.password + this.credentials.user, "utf8")
            .digest();
          const outer = createHash("md5")
            .update(inner).update(this.lastSalt).digest("hex");
          const msg = Buffer.concat([
            Buffer.from([0x70, 0, 0, 0]),
            Buffer.from(outer, "utf8"),
            Buffer.from([0]),
          ]);
          msg.writeInt32BE(msg.length, 0);
          this.write(msg);
        } else if (code === 10) {
          // SASL: the server lists the supported mechanisms.
          const mechanisms = payload
            .subarray(4)
            .toString("utf8")
            .split("\0")
            .filter(Boolean);
          if (mechanisms.includes("SCRAM-SHA-256")) {
            void this.performScram().catch((error) => this.fail(error));
          } else {
            this.fail(
              new Error(`Unsupported SASL mechanisms: ${mechanisms.join(", ")}`),
            );
          }
        } else if (code === 11 || code === 12) {
          // SASL continue/final: the server first or final message.
          const waiter = this.messageWaiters.find((w) => w.type === "R");
          if (waiter) {
            this.messageWaiters.splice(this.messageWaiters.indexOf(waiter), 1);
            waiter.resolve(payload.subarray(4).toString("utf8"));
          } else {
            this.pendingMessages.push({ type: "R", payload: payload.subarray(4) });
          }
        }
        break;
      }
      case "Z": {
        // ReadyForQuery
        const resolvers = this.readyResolvers;
        this.readyResolvers = [];
        for (const resolve of resolvers) resolve();
        break;
      }
      case "T": {
        // RowDescription
        const count = payload.readInt16BE(0);
        let offset = 2;
        const fields: { name: string; dataTypeID: number }[] = [];
        for (let i = 0; i < count; i += 1) {
          const nameEnd = payload.indexOf(0, offset);
          const name = payload.subarray(offset, nameEnd).toString("utf8");
          offset = nameEnd + 1;
          offset += 4; // table oid
          offset += 2; // column attr
          const dataTypeID = payload.readInt32BE(offset);
          offset += 4;
          offset += 2; // type size
          offset += 4; // type modifier
          offset += 2; // format code
          fields.push({ name, dataTypeID });
        }
        this.currentFields = fields;
        break;
      }
      case "D": {
        // DataRow
        const count = payload.readInt16BE(0);
        let offset = 2;
        const row: unknown[] = [];
        for (let i = 0; i < count; i += 1) {
          const size = payload.readInt32BE(offset);
          offset += 4;
          if (size === -1) {
            row.push(null);
            continue;
          }
          row.push(payload.subarray(offset, offset + size).toString("utf8"));
          offset += size;
        }
        this.currentRows.push(row);
        break;
      }
      case "C": {
        // CommandComplete
        const tagEnd = payload.indexOf(0, 5);
        this.currentCommand = payload.subarray(5, tagEnd).toString("utf8");
        break;
      }
      case "E": {
        // ErrorResponse
        const fields = payload.subarray(5).toString("utf8");
        const parts = fields.split("\0").filter(Boolean);
        const message = parts
          .filter((part) => /^[A-Z]/.test(part))
          .map((part) => part.slice(1))
          .join(" | ");
        this.currentError = new Error(
          `PostgreSQL error: ${message ?? "unknown"}`,
        );
        const rejectors = this.errorRejectors;
        this.errorRejectors = [];
        for (const reject of rejectors) reject(this.currentError);
        break;
      }
      case "N":
      case "S":
      case "K":
      case "B":
      case "G":
      case "H":
      case "d":
      case "c":
      case "n":
      case "s":
      case "t":
      default:
        break;
    }
  }

  private fail(error: Error) {
    const rejectors = this.errorRejectors;
    this.errorRejectors = [];
    for (const reject of rejectors) reject(error);
  }

  private waitForReady(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.readyResolvers.push(resolve);
      this.errorRejectors.push(reject);
    });
  }

  async query(
    queryTextOrConfig: string | { text: string; values?: unknown[] },
    params: unknown[] = [],
  ): Promise<WireQueryResult> {
    const sql =
      typeof queryTextOrConfig === "string"
        ? queryTextOrConfig
        : queryTextOrConfig.text;
    const values =
      typeof queryTextOrConfig === "string"
        ? params
        : (queryTextOrConfig.values ?? params);

    if (!this.ws) await this.connect();

    this.currentRows = [];
    this.currentFields = [];
    this.currentCommand = "";
    this.currentError = null;

    // Extended query protocol: Parse, Bind, Describe, Execute, Sync.
    // Parameterless statements use the simple query protocol, which needs a
    // single length-prefixed string and avoids extended-protocol framing
    // differences between PostgreSQL versions.
    if (values.length === 0) {
      const queryText = Buffer.concat([
        Buffer.from(sql, "utf8"),
        Buffer.from([0]),
      ]);
      const simpleQuery = Buffer.concat([
        Buffer.from([0x51]),
        Buffer.from([0, 0, 0, 0]),
        queryText,
      ]);
      simpleQuery.writeInt32BE(queryText.length, 1);
      this.write(simpleQuery);

      await this.waitForReady();

      if (this.currentError) throw this.currentError;

      return {
        fields: this.currentFields,
        rows: this.currentRows,
        rowCount: this.currentRows.length,
        command: this.currentCommand,
      };
    }

    // Parse message: statement name, query text and the parameter type OIDs.
    const parse = Buffer.concat([
      Buffer.from("", "utf8"),
      Buffer.from([0]),
      Buffer.from(sql, "utf8"),
      Buffer.from([0]),
      Buffer.from([0, 0]),
    ]);

    // Bind message, matching the layout used by the PostgreSQL wire
    // protocol: portal, statement, parameter count, the bound values, the
    // result format count and the result format codes.
    const parameterCount = Buffer.alloc(2);
    parameterCount.writeInt16BE(values.length, 0);

    const parameterValues = Buffer.concat(
      values.map((value) => {
        if (value === null || value === undefined) {
          const nullValue = Buffer.alloc(4);
          nullValue.writeInt32BE(-1, 0);
          return nullValue;
        }
        if (typeof value === "boolean") {
          const boolValue = Buffer.alloc(5);
          boolValue.writeInt32BE(1, 0);
          boolValue.writeUInt8(value ? 1 : 0, 4);
          return boolValue;
        }
        if (typeof value === "number" && Number.isInteger(value)) {
          const intValue = Buffer.alloc(8);
          intValue.writeInt32BE(4, 0);
          intValue.writeInt32BE(value, 4);
          return intValue;
        }
        const encoded = Buffer.from(
          typeof value === "string" ? value : String(value),
          "utf8",
        );
        const length = Buffer.alloc(4);
        length.writeInt32BE(encoded.length, 0);
        return Buffer.concat([length, encoded]);
      }),
    );

    const resultFormatCount = Buffer.alloc(2);
    resultFormatCount.writeInt16BE(1, 0);
    const resultFormatCode = Buffer.alloc(2);
    resultFormatCode.writeInt16BE(0, 0);

    const bind = Buffer.concat([
      Buffer.from("", "utf8"),
      Buffer.from([0]),
      Buffer.from("", "utf8"),
      Buffer.from([0]),
      parameterCount,
      parameterValues,
      resultFormatCount,
      resultFormatCode,
    ]);
    const bindMessage = Buffer.concat([
      Buffer.from([0x42]),
      Buffer.from([0, 0, 0, 0]),
      bind,
    ]);
    bindMessage.writeInt32BE(bind.length, 1);

    // Describe message: describe the portal.
    const describe = Buffer.concat([Buffer.from("P", "utf8"), Buffer.from([0])]);

    // Execute message: portal name and a maximum row count of zero.
    const execute = Buffer.concat([
      Buffer.from("", "utf8"),
      Buffer.from([0]),
      Buffer.from([0, 0, 0, 0]),
    ]);

    // Sync message: ends the extended query sequence.
    const sync = Buffer.from([0x53]);

    this.write(
      Buffer.concat([
        framedMessage(0x50, parse),
        bindMessage,
        framedMessage(0x44, describe),
        framedMessage(0x45, execute),
        framedMessage(0x53, sync),
      ]),
    );

    await this.waitForReady();

    if (this.currentError) throw this.currentError;

    return {
      fields: this.currentFields,
      rows: this.currentRows,
      rowCount: this.currentRows.length,
      command: this.currentCommand,
    };
  }

  async end() {
    if (this.ws) {
      this.write(Buffer.from([0x58, 0, 0, 0, 4]));
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Minimal `postgres` (postgres-js) client surface.
   *
   * Drizzle's postgres-js driver reads the client's `options.parsers` map and
   * calls `unsafe()`. Both are provided here so the same Drizzle queries work
   * over either transport.
   */
  get clientOptions() {
    return {
      parsers: {} as Record<number, (value: string) => unknown>,
      fetch_types: false,
      connection: {},
      onnotice: () => {},
    };
  }

  /**
   * Returns a query handle compatible with the `postgres` (postgres-js)
   * client interface that Drizzle's driver expects.
   */
  unsafe(query: string, params: unknown[] = []) {
    const client = this;
    return {
      async values() {
        const result = await client.query(query, params);
        return result.rows;
      },
      async execute() {
        const result = await client.query(query, params);
        return {
          count: result.rowCount,
          command: result.command,
          fields: result.fields,
        };
      },
      async readable() {
        const result = await client.query(query, params);
        return result.rows;
      },
    };
  }
}

export function randomConnectionId() {
  return randomBytes(8).toString("hex");
}
