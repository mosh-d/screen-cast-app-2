import React from "react";
import { useMedia } from "../context/MediaContext";

export const Sidebar = ({ sidebarOpen }) => {
  const { localVideoRef, remoteCameraRef, hasRemoteCamera } = useMedia();

  // On mobile, only render if open to prevent viewport width issues
  if (
    typeof window !== "undefined" &&
    window.innerWidth <= 768 &&
    !sidebarOpen
  ) {
    return null;
  }

  return (
    <div className="sidebar-stack">
      {hasRemoteCamera && (
        <div className="sidebar-video-card">
          <video
            ref={(el) => {
              if (el && remoteCameraRef.current)
                el.srcObject = remoteCameraRef.current;
            }}
            autoPlay
            playsInline
            style={{ transform: "scaleX(-1)" }}
          />
          <span>Partner</span>
        </div>
      )}

      <div className="sidebar-video-card">
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          style={{ transform: "scaleX(-1)" }}
        />
        <span>You</span>
      </div>
    </div>
  );
};
