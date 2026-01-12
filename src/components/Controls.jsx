import React from "react";
import { useMedia } from "../context/MediaContext";
import { usePeer } from "../context/PeerContext";

export const Controls = ({
  toggleSidebar,
  sidebarOpen,
  setChatOpen,
  chatOpen,
  copyLink,
}) => {
  const {
    camEnabled,
    micEnabled,
    isScreenSharing,
    hasRemoteScreen,
    quality,
    toggleMic,
    toggleCam,
    toggleScreenShare,
    cycleQuality,
  } = useMedia();

  const { isHost, peerRef, connRef, leaveCall, sendQualityRequest } = usePeer();

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.log(
          `Error attempting to enable full-screen mode: ${err.message} (${err.name})`
        );
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  return (
    <div className="controls-bar">
      <button
        onClick={toggleMic}
        className={`btn icon-only ${!micEnabled ? "danger" : ""}`}
      >
        <i
          className={`fas ${
            micEnabled ? "fa-microphone" : "fa-microphone-slash"
          }`}
        ></i>
      </button>

      <button
        onClick={toggleCam}
        className={`btn icon-only ${!camEnabled ? "danger" : ""}`}
      >
        <i className={`fas ${camEnabled ? "fa-video" : "fa-video-slash"}`}></i>
      </button>

      <button
        onClick={() => toggleScreenShare(peerRef, connRef)}
        className={`btn icon-only primary ${isScreenSharing ? "success" : ""}`}
      >
        <i className="fas fa-desktop"></i>
      </button>

      {((isHost && isScreenSharing) || (!isHost && hasRemoteScreen)) && (
        <button
          onClick={() => cycleQuality(isHost, sendQualityRequest, connRef)}
          className="btn icon-only"
          title={`Quality: ${quality === "1080p" ? "HD" : "SD"}`}
          style={{ fontSize: "0.8rem", fontWeight: "bold" }}
        >
          {quality === "1080p" ? "HD" : "SD"}
        </button>
      )}

      <button
        onClick={toggleFullScreen}
        className="btn icon-only"
        title="Toggle Fullscreen"
      >
        <i className="fas fa-expand"></i>
      </button>

      <div className="divider"></div>

      <button onClick={() => setChatOpen(!chatOpen)} className="btn icon-only">
        <i className="fas fa-comment"></i>
      </button>

      <button onClick={copyLink} className="btn icon-only success">
        <i className="fas fa-link"></i>
      </button>

      <button onClick={leaveCall} className="btn icon-only danger">
        <i className="fas fa-phone-slash"></i>
      </button>

      <button
        onClick={toggleSidebar}
        className={`btn icon-only mobile-toggle ${
          sidebarOpen ? "primary" : ""
        }`}
      >
        <i className="fas fa-users"></i>
      </button>
    </div>
  );
};
