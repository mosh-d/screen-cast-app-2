import React from "react";
import { usePeer } from "../context/PeerContext";
import { useMedia } from "../context/MediaContext";

export const Landing = () => {
  const { peerId, status, createSession, joinRoom, setStatus } = usePeer();
  const { startLocalStream, setupCall } = useMedia();

  return (
    <div className="landing-page">
      <div className="glass-panel">
        <h1>
          ScreenCast
        </h1>
        <p>Sope & Zainab's private P2P Streaming</p>

        {status === "loading" ? (
          <p>
            <i className="fas fa-spinner fa-spin spinner"></i> Connecting...
          </p>
        ) : status === "error" ? (
          <div className="error-container">
            <p style={{ color: "#ff4d4d", marginBottom: "1rem" }}>
              <i className="fas fa-exclamation-circle"></i> Connection Failed
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn primary"
            >
              Try Again
            </button>
          </div>
        ) : status === "ended" ? (
          <div className="ended-container">
            <p style={{ marginBottom: "1rem", color: "var(--text-muted)" }}>
              Call Ended
            </p>
            <button
              onClick={() => window.location.reload()}
              className="btn primary"
            >
              <i className="fas fa-redo"></i> Reconnect
            </button>
          </div>
        ) : status === "ready-to-join" ? (
          <div className="lobby-container">
            <p style={{ marginBottom: "1rem" }}>Ready to join room?</p>
            <button
              onClick={() => {
                const urlParams = new URLSearchParams(window.location.search);
                setStatus("loading");
                joinRoom(urlParams.get("id"), startLocalStream, setupCall);
              }}
              className="btn primary success"
            >
              <i className="fas fa-sign-in-alt"></i> Join Room
            </button>
          </div>
        ) : (
          <div className="actions">
            {peerId ? (
              <button
                onClick={() => createSession(startLocalStream)}
                className="btn primary"
              >
                <i className="fas fa-play"></i> Start Streaming
              </button>
            ) : (
              <p>
                <i className="fas fa-spinner fa-spin spinner"></i>{" "}
                Initializing...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
