import React from "react";
import { useMedia } from "../context/MediaContext";
import { usePeer } from "../context/PeerContext";

export const Stage = () => {
  const { mainVideoRef, isScreenSharing, hasRemoteScreen } = useMedia();
  const { isHost } = usePeer();

  return (
    <div className="stage-container">
      <video
        ref={mainVideoRef}
        autoPlay
        playsInline
        muted={isHost && isScreenSharing}
        style={{ backgroundColor: "#000" }}
      />
      <div
        className={`video-overlay ${
          isScreenSharing || hasRemoteScreen ? "hidden" : ""
        }`}
      >
        {isHost ? (
          <p>
            You are the Host. <br />
            Click <i className="fas fa-desktop"></i> to start sharing movie.
          </p>
        ) : (
          <p>Waiting for host to share screen...</p>
        )}
      </div>
    </div>
  );
};
