import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  
  // Socket.io initialization with CORS
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  app.use(cors());
  app.use(express.json());

  // In-memory store for locations
  let locationHistory: any[] = [];

  // --- REST API ENDPOINTS ---

  // Webhook for Colota
  app.post('/api/location', (req, res) => {
    const locationData = req.body;
    
    if (!locationData) {
      return res.status(400).json({ error: 'Veri alınamadı' });
    }

    // Assign timestamp if not provided by Colota
    if (!locationData.timestamp) {
      locationData.timestamp = new Date().toISOString();
    }

    // Determine normalized lat/lng for convenience
    const lat = locationData.lat ?? locationData.latitude;
    const lng = locationData.lon ?? locationData.longitude;
    
    if (lat !== undefined && lng !== undefined) {
       locationData.normalizedLat = parseFloat(lat);
       locationData.normalizedLng = parseFloat(lng);
    }

    locationHistory.push(locationData);
    if (locationHistory.length > 100) {
      locationHistory.shift();
    }

    // Broadcast to web clients
    io.emit('new_location', locationData);
    
    // Reply 200 OK for Colota app
    res.status(200).json({ status: 'success' });
  });

  app.get('/api/history', (req, res) => {
    res.json(locationHistory);
  });

  // --- WEBSOCKET MANAGEMENT ---
  io.on('connection', (socket) => {
    console.log(`[+] Yeni web istemcisi bağlandı: ${socket.id}`);
    
    // Send existing history
    socket.emit('history_data', locationHistory);
    
    socket.on('disconnect', () => {
      console.log(`[-] İstemci ayrıldı: ${socket.id}`);
    });
  });

  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Colota Backend + Vite Dashboard running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
