/**
 * Custom Next.js Server with Socket.io
 *
 * Run with: npx ts-node --esm server.ts
 * Or in production: node server.js (after build)
 */

import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { initializeSocketServer } from "./lib/socket/server";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = parseInt(process.env.PORT || "3001", 10);

// Initialize Next.js app
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  // Create HTTP server
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  // Initialize Socket.io
  const io = initializeSocketServer(httpServer);

  // Start server
  httpServer.listen(port, () => {
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> Socket.io server running`);
    console.log(`> Environment: ${dev ? "development" : "production"}`);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log("\n> Shutting down...");
    io.close(() => {
      console.log("> Socket.io closed");
      httpServer.close(() => {
        console.log("> HTTP server closed");
        process.exit(0);
      });
    });
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
});
