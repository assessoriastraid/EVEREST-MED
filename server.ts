import express from "express";
import path from "node:path";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import studyData from "./api/study-data";
import adminUsers from "./api/admin-users";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
const app = express();
const PORT = 3000;
app.use(express.json({ limit: "4mb" }));
app.all("/api/study-data", (req, res) =>
  studyData(req as unknown as VercelRequest, res as unknown as VercelResponse),
);
app.all("/api/admin-users", (req, res) =>
  adminUsers(req as unknown as VercelRequest, res as unknown as VercelResponse),
);
app.use("/api", (_req, res) =>
  res.status(404).json({ error: "Rota não encontrada." }),
);
async function start() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (_req, res) => res.sendFile(path.resolve("dist/index.html")));
  }
  app.listen(PORT, "0.0.0.0", () =>
    console.log(`Server running on http://localhost:${PORT}`),
  );
}
start();
