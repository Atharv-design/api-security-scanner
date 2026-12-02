import React, { useState, useEffect } from "react";
import { socket } from "./socketClient";
import SocketContext from "./SocketContext";
import { useAuth } from "../contexts/AuthContext";

export const SocketProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [latency, setLatency] = useState(0);

  useEffect(() => {
    const ensureConnected = () => {
      const token = localStorage.getItem("token");
      if (currentUser && token) {
        if (!socket.connected) {
          socket.connect();
        }
      } else if (socket.connected) {
        socket.disconnect();
      }
    };

    ensureConnected();

    const onConnect = () => {
      setIsConnected(true);
    };

    const onDisconnect = () => {
      setIsConnected(false);
      setLatency(0);
    };

    const onConnectError = () => {
      setIsConnected(false);
      setLatency(0);
    };

    const onHeartbeat = (data) => {
      if (data && data.ts) {
        const ping = Date.now() - new Date(data.ts).getTime();
        setLatency(Math.max(0, ping));
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        ensureConnected();
      }
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("system:heartbeat", onHeartbeat);
    window.addEventListener("athx-token-updated", ensureConnected);
    window.addEventListener("online", ensureConnected);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("system:heartbeat", onHeartbeat);
      window.removeEventListener("athx-token-updated", ensureConnected);
      window.removeEventListener("online", ensureConnected);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [currentUser]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, latency }}>
      {children}
    </SocketContext.Provider>
  );
};

export default SocketProvider;
