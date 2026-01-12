import React from "react";

export const Toast = ({ message }) => {
  if (!message) return null;
  return <div className="toast">{message}</div>;
};
