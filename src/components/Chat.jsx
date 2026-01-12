import React, { useState } from "react";
import { usePeer } from "../context/PeerContext";

export const Chat = ({ chatOpen, setChatOpen }) => {
  const { messages, sendMessage } = usePeer();
  const [inputText, setInputText] = useState("");

  const handleSend = () => {
    sendMessage(inputText);
    setInputText("");
  };

  if (!chatOpen) return null;

  return (
    <div className="chat-sidebar">
      <div className="chat-header">
        <h3>Chat</h3>
        <button onClick={() => setChatOpen(false)} className="close-btn">
          &times;
        </button>
      </div>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.type}`}>
            {m.text}
          </div>
        ))}
      </div>
      <div className="chat-input-area">
        <input
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && handleSend()}
          placeholder="Type a message..."
        />
        <button
          onClick={handleSend}
          className="btn icon-only"
          style={{ width: 40, height: 40 }}
        >
          <i className="fas fa-paper-plane"></i>
        </button>
      </div>
    </div>
  );
};
