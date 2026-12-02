import { io } from "socket.io-client";

const getSocketURL = () => {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  if (import.meta.env.VITE_API_URL) return import.meta.env.VITE_API_URL.replace("/api", "");
  if (typeof window !== "undefined" && window.location.hostname.includes("vercel.app")) {
    return "https://api-security-scanner-puum.onrender.com";
  }
  return "http://localhost:5000";
};

const SOCKET_URL = getSocketURL();

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ["websocket", "polling"],
  auth: (cb) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    cb({ token });
  },
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 10000,
  randomizationFactor: 0.5,
  timeout: 45000,
});

export default socket;
