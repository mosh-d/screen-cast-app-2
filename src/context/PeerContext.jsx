import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";
import Peer from "peerjs";

const PeerContext = createContext();

export const usePeer = () => {
  const context = useContext(PeerContext);
  if (!context) {
    throw new Error("usePeer must be used within PeerProvider");
  }
  return context;
};

export const PeerProvider = ({ children }) => {
  const [peerId, setPeerId] = useState("");
  const [status, setStatus] = useState("idle"); // idle, loading, connected, ended, ready-to-join
  const [isHost, setIsHost] = useState(false);
  const [messages, setMessages] = useState([]);

  const peerRef = useRef(null);
  const connRef = useRef(null);

  const addMessage = (type, text) => {
    setMessages((prev) => [...prev, { type, text }]);
  };

  const setupDataConnection = (conn, onQualityRequest) => {
    conn.on("open", () => {
      setStatus("connected");
      addMessage("system", "Connected to peer");

      // SHARE SCREEN WITH LATE JOINER (if applicable)
      console.log("Connection opened, checking for screen share...");
      console.log(
        "window.__shareScreenWithPeer exists?",
        !!window.__shareScreenWithPeer
      );

      if (window.__shareScreenWithPeer) {
        console.log("Calling __shareScreenWithPeer with peer ID:", conn.peer);
        window.__shareScreenWithPeer(conn.peer);
      } else {
        console.log("No __shareScreenWithPeer callback available");
      }
    });

    conn.on("data", (data) => {
      if (data.type === "chat") {
        addMessage("them", data.msg);
      } else if (data.type === "request-quality") {
        console.log("Guest requested quality toggle");
        if (onQualityRequest) onQualityRequest();
      } else if (data.type === "quality-changed") {
        // Host telling guest the new quality
        console.log("Quality changed to:", data.quality);
        if (window.__onQualityChanged) {
          window.__onQualityChanged(data.quality);
        }
      } else if (data.type === "end-call") {
        setStatus("ended");
      }
    });

    conn.on("close", () => {
      addMessage("system", "Peer disconnected");
      setStatus("ended");
    });
  };

  const initializePeer = (onCall, onQualityRequest) => {
    const urlParams = new URLSearchParams(window.location.search);
    const targetId = urlParams.get("id");

    const savedId = localStorage.getItem("host_peer_id");
    const config = {
      debug: 2,
      config: {
        iceServers: [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:global.stun.twilio.com:3478" },
        ],
      },
    };

    const peer = targetId
      ? new Peer(undefined, config)
      : savedId
      ? new Peer(savedId, config)
      : new Peer(undefined, config);

    peerRef.current = peer;

    peer.on("open", (id) => {
      setPeerId(id);
      console.log("My ID:", id);

      if (!targetId) {
        localStorage.setItem("host_peer_id", id);
        setIsHost(true);
      } else {
        setStatus("ready-to-join");
      }
    });

    peer.on("connection", (conn) => {
      connRef.current = conn;
      setupDataConnection(conn, onQualityRequest);
    });

    peer.on("call", (call) => {
      console.log("Incoming call...", call.metadata);
      if (onCall) onCall(call);
    });

    peer.on("error", (err) => {
      console.error("Peer Error:", err);
      if (err.type === "peer-unavailable") {
        setStatus("error");
        alert(
          "This link is no longer active (Host is offline). Please ask for a new link."
        );
      } else if (err.type === "unavailable-id") {
        alert("This Host ID is active in another tab. Please close it.");
      }
    });

    return peer;
  };

  const joinRoom = (id, startLocalStream, setupCall) => {
    if (!peerRef.current) return;

    const conn = peerRef.current.connect(id);
    connRef.current = conn;
    setupDataConnection(conn);

    startLocalStream().then((stream) => {
      const call = peerRef.current.call(id, stream, {
        metadata: { type: "video" },
      });
      setupCall(call, setStatus);
    });
  };

  const createSession = (startLocalStream) => {
    if (!peerId) return;
    setStatus("connected");
    // Start local stream for host
    if (startLocalStream) {
      startLocalStream();
    }
  };

  const leaveCall = () => {
    if (peerRef.current) peerRef.current.destroy();
    setStatus("ended");
  };

  const sendMessage = (text) => {
    if (!text.trim()) return;
    if (connRef.current) {
      connRef.current.send({ type: "chat", msg: text });
      addMessage("me", text);
    }
  };

  const sendQualityRequest = () => {
    if (connRef.current) {
      connRef.current.send({ type: "request-quality" });
    }
  };

  const value = {
    peerId,
    status,
    setStatus,
    isHost,
    messages,
    peerRef,
    connRef,
    initializePeer,
    joinRoom,
    createSession,
    leaveCall,
    sendMessage,
    sendQualityRequest,
    addMessage,
  };

  return <PeerContext.Provider value={value}>{children}</PeerContext.Provider>;
};
