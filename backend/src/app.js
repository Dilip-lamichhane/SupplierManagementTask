require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

const supplierRoutes = require("./routes/supplierRoutes");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();

// Security headers
app.use(helmet());

// CORS — support comma-separated list of origins for Vercel preview URLs
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173,http://localhost:3000")
  .split(",")
  .map((s) => s.trim());
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "X-User-Id"],
  })
);

// Body parsing — 10kb limit
app.use(express.json({ limit: "10kb" }));

// Health check
app.get("/health", (req, res) => res.json({ status: "ok" }));

// API routes
app.use("/api", supplierRoutes);

// Central error handler (must be last)
app.use(errorHandler);

module.exports = { app };
