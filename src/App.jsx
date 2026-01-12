import React, { useState, useEffect } from "react";
import { PeerProvider, usePeer } from "./context/PeerContext";
import { MediaProvider, useMedia } from "./context/MediaContext";
import { Landing } from "./components/Landing";
import { Stage } from "./components/Stage";
import { Sidebar } from "./components/Sidebar";
import { Controls } from "./components/Controls";
import { Chat } from "./components/Chat";
import { Toast } from "./components/Toast";

function AppContent() {
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768);
  const [chatOpen, setChatOpen] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);

  const { status, peerId, initializePeer, joinRoom, connRef } = usePeer();
  const {
    handleIncomingCall,
    setupCall,
    startLocalStream,
    shareScreenWithPeer,
    toastMsg,
    cycleQuality,
    receiveQualityUpdate,
  } = useMedia();

  const { peerRef, setStatus } = usePeer();

  // Logging
  const addToLogs = (msg) => {
    setLogs((prev) => [msg, ...prev]);
  };

  useEffect(() => {
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;

    console.log = (...args) => {
      addToLogs(`[LOG] ${args.join(" ")}`);
      originalLog(...args);
    };
    console.warn = (...args) => {
      addToLogs(`[WARN] ${args.join(" ")}`);
      originalWarn(...args);
    };
    console.error = (...args) => {
      addToLogs(`[ERR] ${args.join(" ")}`);
      originalError(...args);
    };
    return () => {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
    };
  }, []);

  // Responsive Sidebar
  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(window.innerWidth > 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Initialize Peer
  useEffect(() => {
    const peer = initializePeer(
      (call) => handleIncomingCall(call, setStatus),
      () => {
        // Callback when guest requests quality change
        if (window.__onQualityRequest) {
          window.__onQualityRequest();
        }
      }
    );

    // Cleanup
    const handleCleanup = () => {
      if (peer) peer.destroy();
    };
    window.addEventListener("beforeunload", handleCleanup);
    return () => {
      window.removeEventListener("beforeunload", handleCleanup);
      handleCleanup();
    };
  }, []);

  // Setup quality request callback
  useEffect(() => {
    window.__onQualityRequest = () => {
      cycleQuality(true, null, connRef);
    };
  }, [cycleQuality, connRef]);

  // Setup quality changed callback (for guests)
  useEffect(() => {
    window.__onQualityChanged = (newQuality) => {
      receiveQualityUpdate(newQuality);
    };
  }, [receiveQualityUpdate]);

  // Setup late joiner sharing
  useEffect(() => {
    window.__shareScreenWithPeer = (peerId) => {
      shareScreenWithPeer(peerId, peerRef);
    };
  }, [shareScreenWithPeer, peerRef]);

  const copyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set("id", peerId);
    navigator.clipboard.writeText(url.toString());
    // Use showToast from context
  };

  const copyLogs = () => {
    navigator.clipboard.writeText(logs.join("\n"));
  };

  const shouldShowLanding =
    status === "idle" ||
    status === "loading" ||
    status === "error" ||
    status === "ready-to-join" ||
    status === "ended";

  if (shouldShowLanding) {
    return (
      <>
        <Landing />
        <Toast message={toastMsg} />
      </>
    );
  }

  return (
    <div className="room-page">
      <div className="main-layout">
        <Stage />
        <Sidebar sidebarOpen={sidebarOpen} />
      </div>

      <Controls
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
        setChatOpen={setChatOpen}
        chatOpen={chatOpen}
        copyLink={copyLink}
      />

      <Chat chatOpen={chatOpen} setChatOpen={setChatOpen} />

      <Toast message={toastMsg} />

      {/* Debug Console */}
      <button
        style={{
          position: "fixed",
          bottom: 10,
          right: 10,
          opacity: 0.5,
          background: "none",
          border: "none",
          color: "#fff",
        }}
        onClick={() => setShowLogs(!showLogs)}
      >
        <i className="fas fa-bug"></i>
      </button>
      {showLogs && (
        <div
          className="debug-console"
          style={{
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
            height: "200px",
            background: "rgba(0,0,0,0.9)",
            color: "#0f0",
            overflowY: "auto",
            padding: "10px",
            fontSize: "12px",
            zIndex: 9999,
            fontFamily: "monospace",
          }}
        >
          <div
            style={{
              position: "sticky",
              top: 0,
              background: "#000",
              paddingBottom: 5,
              borderBottom: "1px solid #333",
              marginBottom: 5,
            }}
          >
            <strong>Debug Console </strong>
            <button
              onClick={copyLogs}
              style={{
                marginLeft: 10,
                background: "#333",
                color: "#fff",
                border: "none",
                padding: "2px 8px",
                cursor: "pointer",
              }}
            >
              Copy Logs
            </button>
            <button
              onClick={() => setShowLogs(false)}
              style={{
                float: "right",
                background: "none",
                color: "#fff",
                border: "none",
                cursor: "pointer",
              }}
            >
              X
            </button>
          </div>
          {logs.map((log, i) => (
            <div key={i}>{log}</div>
          ))}
        </div>
      )}
    </div>
  );
}

function App() {
  return (
    <PeerProvider>
      <MediaProvider>
        <AppContent />
      </MediaProvider>
    </PeerProvider>
  );
}

export default App;
