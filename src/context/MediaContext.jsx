import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";

const MediaContext = createContext();

export const useMedia = () => {
  const context = useContext(MediaContext);
  if (!context) {
    throw new Error("useMedia must be used within MediaProvider");
  }
  return context;
};

export const MediaProvider = ({ children }) => {
  const [camEnabled, setCamEnabled] = useState(false); // Start with camera OFF
  const [micEnabled, setMicEnabled] = useState(false); // Start with mic MUTED
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [hasRemoteCamera, setHasRemoteCamera] = useState(false);
  const [hasRemoteScreen, setHasRemoteScreen] = useState(false);
  const [quality, setQuality] = useState("720p");
  const [toastMsg, setToastMsg] = useState("");

  const callRef = useRef(null);
  const screenCallRef = useRef(null);
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const remoteCameraRef = useRef(null);
  const remoteScreenRef = useRef(null);
  const localVideoRef = useRef(null);
  const mainVideoRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3000);
  };

  const startLocalStream = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;

      // Disable tracks by default (user can enable via buttons)
      stream.getAudioTracks()[0].enabled = false;
      stream.getVideoTracks()[0].enabled = false;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      setCamEnabled(false); // Keep disabled initially
      setMicEnabled(false); // Keep muted initially
      return stream;
    } catch (err) {
      console.warn("No cam/mic", err);
      showToast("Camera Error: Device may be in use!");
      return null;
    }
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMicEnabled(audioTrack.enabled);
        console.log("Mic toggled:", audioTrack.enabled ? "ON" : "OFF");
        showToast(`Microphone ${audioTrack.enabled ? "On" : "Muted"}`);
      }
    }
  };

  const toggleCam = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setCamEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async (peerRef, connRef) => {
    if (isScreenSharing) {
      // STOP SHARING
      if (screenCallRef.current) {
        screenCallRef.current.close();
        screenCallRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => t.stop());
        screenStreamRef.current = null;
      }
      setIsScreenSharing(false);
    } else {
      // START SHARING
      try {
        showToast("Select 'Share Audio' for movie sound!");

        const constraints = {
          video: {
            cursor: "always",
            frameRate: { ideal: 60 },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: true,
        };

        const stream = await navigator.mediaDevices.getDisplayMedia(
          constraints
        );
        screenStreamRef.current = stream;
        setIsScreenSharing(true);

        // Keep focus on call app (prevent browser from switching to shared tab/app)
        setTimeout(() => window.focus(), 100);

        if (mainVideoRef.current) {
          mainVideoRef.current.srcObject = stream;
          mainVideoRef.current.muted = true;
        }

        if (connRef.current && peerRef.current) {
          const peerIdToCall = connRef.current.peer;
          const call = peerRef.current.call(peerIdToCall, stream, {
            metadata: { type: "screen" },
          });
          screenCallRef.current = call;
        }

        stream.getVideoTracks()[0].onended = () => {
          toggleScreenShare(peerRef, connRef);
        };
      } catch (err) {
        console.error("Screen share failed", err);
      }
    }
  };

  const cycleQuality = async (isHost, sendQualityRequest, connRef) => {
    if (!isHost) {
      if (sendQualityRequest) {
        sendQualityRequest();
        showToast("Requested Quality Change...");
      }
      return;
    }

    if (!screenStreamRef.current) return;
    const track = screenStreamRef.current.getVideoTracks()[0];

    const newQuality = quality === "720p" ? "1080p" : "720p";
    setQuality(newQuality);

    const constraints =
      newQuality === "1080p"
        ? { width: 1920, height: 1080, frameRate: 30 }
        : { width: 1280, height: 720, frameRate: 60 };

    try {
      await track.applyConstraints(constraints);
      showToast(
        `Quality: ${newQuality === "1080p" ? "HD (Sharp)" : "SD (Smooth)"}`
      );

      // Broadcast quality change to guest
      if (connRef && connRef.current) {
        connRef.current.send({
          type: "quality-changed",
          quality: newQuality,
        });
      }
    } catch (e) {
      console.error("Quality change failed", e);
      showToast("Quality change not supported by browser");
    }
  };

  const setupCall = (call, setStatus) => {
    callRef.current = call;
    call.on("stream", (remoteStream) => {
      console.log("Received Remote Camera Stream");
      remoteCameraRef.current = remoteStream;
      setHasRemoteCamera(true);
      setStatus("connected");
    });
    call.on("close", () => {
      console.log("Camera Call closed");
      setHasRemoteCamera(false);
    });
  };

  const setupScreenCall = (call, setStatus) => {
    screenCallRef.current = call;
    call.on("stream", (remoteStream) => {
      console.log("Received Remote Screen Stream");
      remoteScreenRef.current = remoteStream;
      setHasRemoteScreen(true);
      setStatus("connected");

      if (mainVideoRef.current) {
        mainVideoRef.current.srcObject = remoteStream;
      }
    });
    call.on("close", () => {
      console.log("Screen Call Closed");
      setHasRemoteScreen(false);
    });
  };

  const handleIncomingCall = (call, setStatus) => {
    const isScreenCall = call.metadata && call.metadata.type === "screen";

    if (isScreenCall) {
      call.answer();
      setupScreenCall(call, setStatus);
    } else {
      startLocalStream().then((stream) => {
        call.answer(stream);
        setupCall(call, setStatus);
      });
    }
  };

  // Share screen with late joiner
  const shareScreenWithPeer = (peerId, peerRef) => {
    console.log(
      "shareScreenWithPeer called with:",
      peerId,
      "peerRef:",
      peerRef
    );
    console.log("screenStreamRef.current:", screenStreamRef.current);

    if (screenStreamRef.current && peerRef.current) {
      console.log("Sharing screen with new peer...", peerId);
      const call = peerRef.current.call(peerId, screenStreamRef.current, {
        metadata: { type: "screen" },
      });
      console.log("Screen share call created:", call);
      // Note: Not overwriting screenCallRef since we might have multiple calls
      // For enterprise version, we'd track calls in an array/map
    } else {
      console.log("Cannot share screen - missing stream or peer:", {
        hasStream: !!screenStreamRef.current,
        hasPeer: !!peerRef.current,
      });
    }
  };

  // Expose to global for PeerContext callback
  useEffect(() => {
    window.__shareScreenWithPeer = (peerId) => {
      // This will be called from PeerContext when new peer connects
      // We need peerRef which will be passed through
    };
  }, []);

  // Sync video elements
  useEffect(() => {
    if (mainVideoRef.current) {
      if (isScreenSharing && screenStreamRef.current) {
        mainVideoRef.current.srcObject = screenStreamRef.current;
      } else if (hasRemoteScreen && remoteScreenRef.current) {
        mainVideoRef.current.srcObject = remoteScreenRef.current;
      }
    }

    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [isScreenSharing, hasRemoteScreen, camEnabled, micEnabled]);

  const receiveQualityUpdate = (newQuality) => {
    setQuality(newQuality);
    showToast(
      `Quality: ${newQuality === "1080p" ? "HD (Sharp)" : "SD (Smooth)"}`
    );
  };

  const value = {
    camEnabled,
    micEnabled,
    isScreenSharing,
    hasRemoteCamera,
    hasRemoteScreen,
    quality,
    toastMsg,
    callRef,
    screenCallRef,
    localStreamRef,
    screenStreamRef,
    remoteCameraRef,
    remoteScreenRef,
    localVideoRef,
    mainVideoRef,
    showToast,
    startLocalStream,
    toggleMic,
    toggleCam,
    toggleScreenShare,
    cycleQuality,
    setupCall,
    setupScreenCall,
    handleIncomingCall,
    shareScreenWithPeer,
    receiveQualityUpdate,
  };

  return (
    <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
  );
};
