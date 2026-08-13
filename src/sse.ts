import express from "express";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { createServer } from "./server.js";
import { initDb } from "./db.js";

const app = express();
const transports = new Map<string, SSEServerTransport>();

app.get("/", (_req, res) => {
  res.json({ name: "project-manager", status: "ok", transport: "sse" });
});

app.get("/sse", async (_req, res) => {
  const transport = new SSEServerTransport("/messages", res);
  transports.set(transport.sessionId, transport);
  res.on("close", () => transports.delete(transport.sessionId));

  const server = createServer();
  await server.connect(transport);
  console.error(`SSE session started: ${transport.sessionId}`);
});

app.post("/messages", async (req, res) => {
  const sessionId = req.query.sessionId as string | undefined;
  const transport = sessionId && transports.get(sessionId);
  if (!transport) {
    res.status(400).json({ error: "Unknown or missing sessionId" });
    return;
  }
  await transport.handlePostMessage(req, res);
});

const port = Number(process.env.PORT ?? 8000);
initDb();
app.listen(port, "0.0.0.0", () => {
  console.error(`project-manager MCP server (SSE) listening on 0.0.0.0:${port}`);
});
