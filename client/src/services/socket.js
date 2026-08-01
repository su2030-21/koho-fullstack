import { io } from "socket.io-client";
import { SERVER_URL } from "./api.js";

export const socket = io(SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
});

socket.on("connect_error", (error) => {
  console.error(`[socket] Could not connect to ${SERVER_URL}:`, error.message);
});

export function emitWithReply(event, payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, error: `No response after ${timeoutMs / 1000} seconds. Check the backend and MongoDB.` });
    }, timeoutMs);

    socket.emit(event, payload, (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result || { ok: false, error: "The server returned an empty response." });
    });
  });
}
