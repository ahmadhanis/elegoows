import { WebSocketServer } from "ws";
import http from "http";

const PORT = process.env.PORT || 3000;

// === CONFIG ===
const VALID_DEVICE_TOKEN = "CHANGE_ME_SECURE_TOKEN";

// === STATE ===
let espSocket = null;
let browserSocket = null;

// === HTTP SERVER (Render requires one) ===
const server = http.createServer((req, res) => {
  res.writeHead(200);
  res.end("Elegoo WS Relay Running");
});

// === WS SERVER ===
const wss = new WebSocketServer({ server });

wss.on("connection", (ws, req) => {
  const auth = req.headers["authorization"];

  // ---- ESP32 CONNECTION ----
  if (auth === VALID_DEVICE_TOKEN) {
    console.log("[WS] ESP32 connected");

    if (espSocket) {
      console.log("[WS] Existing ESP32 replaced");
      espSocket.close();
    }

    espSocket = ws;

    ws.on("message", (data, isBinary) => {
      if (browserSocket && browserSocket.readyState === 1) {
        browserSocket.send(data, { binary: isBinary });
      }
    });

    ws.on("close", () => {
      console.log("[WS] ESP32 disconnected");
      espSocket = null;
      if (browserSocket) browserSocket.close();
    });

    return;
  }

  // ---- BROWSER CONNECTION ----
  console.log("[WS] Browser connected");

  if (!espSocket) {
    ws.close(1011, "Printer offline");
    return;
  }

  if (browserSocket) {
    console.log("[WS] Existing browser replaced");
    browserSocket.close();
  }

  browserSocket = ws;

  ws.on("message", (data, isBinary) => {
    if (espSocket && espSocket.readyState === 1) {
      espSocket.send(data, { binary: isBinary });
    }
  });

  ws.on("close", () => {
    console.log("[WS] Browser disconnected");
    browserSocket = null;
  });
});

// === START ===
server.listen(PORT, () => {
  console.log(`WS Relay listening on port ${PORT}`);
});
