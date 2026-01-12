# PeerJS Server

Self-hosted PeerJS signaling server for the ScreenCast application.

## Local Development

```bash
# Install dependencies
npm install

# Run the server
npm start
```

The server will run on port 9000 by default (or PORT environment variable if set).

## Deployment to Render

1. Push this directory to a GitHub repository
2. Go to [render.com](https://render.com) and sign up/login
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Configure:
   - **Name**: `screencast-peerjs-server` (or any name you prefer)
   - **Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
6. Click "Create Web Service"

Render will provide you with a URL like: `https://screencast-peerjs-server.onrender.com`

## Update Your React App

After deployment, update `src/context/PeerContext.jsx` in your main app:

```javascript
const config = {
  debug: 2,
  host: "screencast-peerjs-server.onrender.com", // Replace with your Render URL
  secure: true,
  port: 443,
  path: "/myapp",
  config: {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:global.stun.twilio.com:3478" },
    ],
  },
};
```

## Testing

Connect to: `https://your-server-url.onrender.com/myapp`

You should see the PeerJS server info page.
