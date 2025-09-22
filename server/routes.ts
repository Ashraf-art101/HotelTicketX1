import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { checkPermission } from "./middlewares/permissions";
import { analyzeTicket } from "./services/openai";
import { sendTicketNotification } from "./services/email";
import multer from "multer";
import path from "path";
import fs from "fs";
import { insertTicketSchema, insertMessageSchema } from "@shared/schema";
import express from "express";

// Extend WebSocket type
declare module 'ws' {
  interface WebSocket {
    ticketId?: string;
  }
}

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
  }),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

export function registerRoutes(app: Express): Server {
  // Setup authentication routes
  setupAuth(app);

  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // Tickets routes
  app.get("/api/tickets", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const filters = {
        status: req.query.status,
        section: req.query.section,
        assignedTo: req.query.assignedTo
      };
      
      const tickets = await storage.getTickets(filters);
      res.json(tickets);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const ticket = await storage.getTicket(req.params.id);
      if (!ticket) return res.sendStatus(404);
      
      res.json(ticket);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch ticket" });
    }
  });

  app.post("/api/tickets", upload.array('photos', 5), async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const ticketData = insertTicketSchema.parse({
        ...req.body,
        createdBy: req.user!.id
      });
      
      const ticket = await storage.createTicket(ticketData);
      
      // Handle file uploads
      if (req.files && Array.isArray(req.files)) {
        for (const file of req.files) {
          await storage.createTicketPhoto({
            ticketId: ticket.id,
            filename: file.filename,
            url: `/uploads/${file.filename}`,
            uploadedBy: req.user!.id
          });
        }
      }
      
      // AI Analysis
      try {
        const analysis = await analyzeTicket(ticket.title, ticket.description);
        await storage.createAiBrief({
          ticketId: ticket.id,
          briefText: analysis.summary,
          keywords: analysis.keywords,
          confidenceScore: analysis.confidence,
          aiModel: "gpt-5",
          suggestions: analysis.suggestions
        });
      } catch (aiError) {
        console.error("AI analysis failed:", aiError);
      }
      
      // Send email notification
      try {
        await sendTicketNotification(ticket, 'created');
      } catch (emailError) {
        console.error("Email notification failed:", emailError);
      }
      
      res.status(201).json(ticket);
    } catch (error) {
      console.error(error);
      res.status(400).json({ error: "Failed to create ticket" });
    }
  });

  app.patch("/api/tickets/:id", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const oldTicket = await storage.getTicket(req.params.id);
      if (!oldTicket) return res.sendStatus(404);
      
      const updatedTicket = await storage.updateTicket(req.params.id, req.body);
      if (!updatedTicket) return res.sendStatus(404);
      
      // Create history entry
      await storage.createTicketHistory({
        ticketId: req.params.id,
        userId: req.user!.id,
        action: "updated",
        oldValue: oldTicket,
        newValue: req.body
      });
      
      res.json(updatedTicket);
    } catch (error) {
      res.status(400).json({ error: "Failed to update ticket" });
    }
  });

  // Messages routes
  app.get("/api/tickets/:id/messages", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const messages = await storage.getTicketMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  app.post("/api/tickets/:id/messages", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const messageData = insertMessageSchema.parse({
        ...req.body,
        ticketId: req.params.id,
        senderId: req.user!.id
      });
      
      const message = await storage.createMessage(messageData);
      
      // Broadcast to WebSocket clients
      wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify({
            type: 'new_message',
            ticketId: req.params.id,
            message
          }));
        }
      });
      
      res.status(201).json(message);
    } catch (error) {
      res.status(400).json({ error: "Failed to create message" });
    }
  });

  // AI Analysis routes
  app.get("/api/tickets/:id/ai-analysis", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const aiBrief = await storage.getAiBrief(req.params.id);
      res.json(aiBrief);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch AI analysis" });
    }
  });

  // Statistics routes
  app.get("/api/stats/tickets", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const stats = await storage.getTicketStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  });

  // Users routes
  app.get("/api/users", checkPermission("manage_users"), async (req, res) => {
    try {
      // Implementation would go here
      res.json([]);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Roles routes
  app.get("/api/roles", async (req, res) => {
    try {
      if (!req.isAuthenticated()) return res.sendStatus(401);
      
      const roles = await storage.getRoles();
      res.json(roles);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch roles" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('WebSocket client connected');
    
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        // Broadcast message to all clients in the same ticket room
        if (data.type === 'join_ticket') {
          (ws as any).ticketId = data.ticketId;
        }
        
        if (data.type === 'chat_message') {
          wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN && (client as any).ticketId === data.ticketId) {
              client.send(JSON.stringify(data));
            }
          });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('WebSocket client disconnected');
    });
  });

  return httpServer;
}
