import { handleAI } from "./ai";
import initialData from "../study_data.json";
import assets from "../.sites-build/assets.json";

type Bucket = {
  get(key: string): Promise<{ text(): Promise<string> } | null>;
  put(key: string, value: string, options?: unknown): Promise<unknown>;
};
type Env = { BUCKET?: Bucket; GEMINI_API_KEY?: string };
import { isStudySnapshot } from "../shared/everests";

const headers = { "Cache-Control": "no-store" };
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/features" && request.method === "GET")
        return Response.json({ ai: Boolean(env.GEMINI_API_KEY) }, { headers });
      if (url.pathname === "/api/study-data") {
        if (!env.BUCKET)
          return Response.json(
            { error: "O armazenamento está indisponível." },
            { status: 503, headers },
          );
        if (request.method === "GET") {
          const stored = await env.BUCKET.get("study-data.json");
          return new Response(
            stored ? await stored.text() : JSON.stringify(initialData),
            {
              headers: {
                ...headers,
                "Content-Type": "application/json; charset=utf-8",
              },
            },
          );
        }
        if (request.method === "POST") {
          const body = await request.text();
          if (body.length > 50 * 1024 * 1024)
            return Response.json(
              { error: "Os dados excedem o limite permitido." },
              { status: 413, headers },
            );
          const data = JSON.parse(body);
          if (!isStudySnapshot(data))
            return Response.json(
              { error: "Dados de estudo inválidos." },
              { status: 400, headers },
            );
          await env.BUCKET.put("study-data.json", JSON.stringify(data), {
            httpMetadata: { contentType: "application/json" },
          });
          return Response.json({ success: true }, { headers });
        }
        return new Response("Method not allowed", {
          status: 405,
          headers: { Allow: "GET, POST" },
        });
      }
      if (url.pathname.startsWith("/api/")) {
        if (request.method !== "POST")
          return new Response("Method not allowed", { status: 405 });
        return await handleAI(request, env);
      }
      if (request.method !== "GET" && request.method !== "HEAD")
        return new Response("Method not allowed", { status: 405 });
      const path = url.pathname === "/" ? "/index.html" : url.pathname;
      const asset = (assets as Record<string, { data: string; type: string }>)[
        path
      ];
      const selected =
        asset ??
        (!path.split("/").pop()?.includes(".")
          ? assets["/index.html"]
          : undefined);
      if (!selected) return new Response("Not found", { status: 404 });
      const bytes = Uint8Array.from(atob(selected.data), (c) =>
        c.charCodeAt(0),
      );
      return new Response(request.method === "HEAD" ? null : bytes, {
        headers: {
          "Content-Type": selected.type,
          "Cache-Control": path.startsWith("/assets/")
            ? "public, max-age=31536000, immutable"
            : "no-cache",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (error) {
      console.error(
        "Hosted request failed:",
        error instanceof Error ? error.message : "unknown",
      );
      return Response.json(
        { error: "Não foi possível concluir a solicitação. Tente novamente." },
        { status: 500, headers },
      );
    }
  },
};
