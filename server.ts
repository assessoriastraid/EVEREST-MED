import express from "express";
import path from "node:path";
import fs from "node:fs";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { handleAI } from "./worker/ai";
import { isStudySnapshot } from "./shared/everests";
dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });
const app = express();
const PORT = 3000;
const DB_FILE = path.resolve(process.cwd(), "study_data.json");
app.use(express.json({ limit: "50mb" }));
app.get("/api/features", (_req, res) =>
  res.json({ ai: Boolean(process.env.GEMINI_API_KEY) }),
);
app.get("/api/study-data", (_req, res) => {
  try {
    res
      .set("Cache-Control", "no-store")
      .json(JSON.parse(fs.readFileSync(DB_FILE, "utf8")));
  } catch {
    res.status(500).json({ error: "Não foi possível carregar seus estudos." });
  }
});
app.post("/api/study-data", (req, res) => {
  if (!isStudySnapshot(req.body))
    return res.status(400).json({ error: "Dados de estudo inválidos." });
  try {
    fs.writeFileSync(
      `${DB_FILE}.tmp`,
      JSON.stringify(req.body, null, 2),
      "utf8",
    );
    fs.renameSync(`${DB_FILE}.tmp`, DB_FILE);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Não foi possível salvar seus estudos." });
  }
});
app.post("/api/ai-feynman-evaluate", async (req, res) => {
  const request = new Request("https://local.test/api/ai-feynman-evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req.body),
  });
  const response = await handleAI(request, {
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  });
  res
    .status(response.status)
    .type("json")
    .send(await response.text());
});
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
