import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDB } from "./database";
import { register, faceLogin, getUser, logout, updateLocation, updateUser } from "./routes/auth";
import { authenticateToken, checkDatabaseConnection } from "./auth";

export function createServer() {
  const app = express();

  // Connect to MongoDB (optional in development)
  connectDB().catch(console.error);

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: '10mb' })); // Increased limit for base64 images
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Auth routes (with database check)
  app.post("/api/auth/register", checkDatabaseConnection, register);
  app.post("/api/auth/face-login", checkDatabaseConnection, faceLogin);
  app.post("/api/auth/logout", logout); // No DB needed for logout

  // Protected routes
  app.get("/api/auth/user", authenticateToken, checkDatabaseConnection, getUser);
  app.post("/api/auth/location", authenticateToken, checkDatabaseConnection, updateLocation);
  app.put("/api/auth/user", authenticateToken, checkDatabaseConnection, updateUser);

  // Health check
  app.get("/api/ping", (_req, res) => {
    res.json({ message: "Server is running - MongoDB status: " + (mongoose.connection.readyState === 1 ? "Connected" : "Disconnected") });
  });

  return app;
}
