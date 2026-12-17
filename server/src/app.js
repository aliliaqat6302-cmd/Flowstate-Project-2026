import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.routes.js";
import entitiesRoutes from "./routes/entities.routes.js";
import functionsRoutes from "./routes/functions.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import customerPortalRoutes from "./routes/customer-portal.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));

  // Uploaded files (product/branch logos, etc.)
  app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRoutes);
  app.use("/api/customer-portal", customerPortalRoutes);
  app.use("/api/entities", entitiesRoutes);
  app.use("/api/functions", functionsRoutes);
  app.use("/api/upload", uploadRoutes);

  app.use("/api", notFoundHandler);
  app.use(errorHandler);

  return app;
}
const app = createApp();

export default app;