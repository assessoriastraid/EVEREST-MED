import assert from "node:assert/strict";
import { test } from "node:test";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import handler from "../api/study-data";

const account = { everestyVersion: 1, activeId: null, everests: [] };
const version = "2026-12-01T12:00:00+00:00";
const token = "Bearer test-token";

function responseRecorder() {
  let status = 0;
  const headers = new Map<string, string>();
  const response = {
    setHeader: (name: string, value: string) => headers.set(name, value),
    status: (code: number) => { status = code; return response; },
    json: () => response,
  };
  return { res: response as unknown as VercelResponse, status: () => status, headers };
}

test("gravação autenticada só substitui a versão lida e recupera a resposta de uma gravação repetida", async (context) => {
  const request = (body: object) => ({ method: "POST", headers: { authorization: token, "if-match": `"${version}"` }, body }) as VercelRequest;
  const nextVersion = "2026-12-01T12:10:00+00:00";
  let current = { ...account, profileName: "Anterior" };
  let currentVersion = version;
  const calls: { method: unknown; query: URLSearchParams; body: string | undefined }[] = [];
  context.mock.method(globalThis, "fetch", async (input: string | URL, init?: RequestInit) => {
    const url = new URL(input);
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "ana" });
    calls.push({ method: init?.method ?? "GET", query: url.searchParams, body: init?.body?.toString() });
    if (init?.method === "PATCH") {
      if (url.searchParams.get("updated_at") !== `eq.${currentVersion}`) return Response.json([]);
      current = JSON.parse(init.body!.toString()).data;
      currentVersion = nextVersion;
      return Response.json([{ updated_at: currentVersion }]);
    }
    return Response.json([{ data: current, updated_at: currentVersion }]);
  });
  const saved = responseRecorder();
  await handler(request({ ...account, profileName: "Ana" }), saved.res);
  assert.equal(saved.status(), 200);
  assert.equal(saved.headers.get("ETag"), `"${nextVersion}"`);
  assert.equal(calls[0].query.get("user_id"), "eq.ana");
  assert.equal(calls[0].query.get("updated_at"), `eq.${version}`);
  assert.equal(calls[0].method, "PATCH");
  assert.equal(Object.hasOwn(JSON.parse(calls[0].body!), "user_id"), false);

  const retry = responseRecorder();
  await handler(request({ profileName: "Ana", ...account }), retry.res);
  assert.equal(retry.status(), 200);
  const conflict = responseRecorder();
  await handler(request({ ...account, profileName: "Outra aba" }), conflict.res);
  assert.equal(conflict.status(), 412);
  assert.equal(calls.at(-1)?.query.get("user_id"), "eq.ana");
  assert.equal(current.profileName, "Ana");
});

test("primeiro registro evita substituir uma conta criada por outra aba", async (context) => {
  context.mock.method(globalThis, "fetch", async (input: string | URL, init?: RequestInit) => {
    if (new URL(input).pathname === "/auth/v1/user") return Response.json({ id: "ana" });
    if (init?.method === "POST") {
      assert.equal(new Headers(init.headers).get("Prefer"), "return=representation");
      assert.equal(JSON.parse(init.body!.toString()).user_id, "ana");
      return new Response("", { status: 409 });
    }
    return Response.json([{ data: { ...account, profileName: "Usado" }, updated_at: version }]);
  });
  const result = responseRecorder();
  await handler({ method: "POST", headers: { authorization: token, "if-match": '"new"' }, body: account } as VercelRequest, result.res);
  assert.equal(result.status(), 412);
  const unauthenticated = responseRecorder();
  await handler({ method: "GET", headers: {} } as VercelRequest, unauthenticated.res);
  assert.equal(unauthenticated.status(), 401);
});

test("aceita identificador de versão fraco emitido por proxy", async (context) => {
  context.mock.method(globalThis, "fetch", async (input: string | URL, init?: RequestInit) => {
    if (new URL(input).pathname === "/auth/v1/user") return Response.json({ id: "ana" });
    assert.equal(new URL(input).searchParams.get("updated_at"), `eq.${version}`);
    assert.equal(init?.method, "PATCH");
    return Response.json([{ updated_at: version }]);
  });
  const result = responseRecorder();
  await handler({
    method: "POST",
    headers: { authorization: token, "if-match": `W/"${version}"` },
    body: account,
  } as VercelRequest, result.res);
  assert.equal(result.status(), 200);
});

test("exige versão lida antes de gravar e limita leituras ao usuário autenticado", async (context) => {
  const requested: string[] = [];
  context.mock.method(globalThis, "fetch", async (input: string | URL) => {
    const url = new URL(input);
    if (url.pathname === "/auth/v1/user") return Response.json({ id: "usuario-a" });
    requested.push(url.searchParams.get("user_id") ?? "");
    return Response.json([{ data: account, updated_at: version }]);
  });
  const read = responseRecorder();
  await handler({ method: "GET", headers: { authorization: token } } as VercelRequest, read.res);
  assert.equal(read.status(), 200);
  assert.deepEqual(requested, ["eq.usuario-a"]);
  const write = responseRecorder();
  await handler({ method: "POST", headers: { authorization: token }, body: account } as VercelRequest, write.res);
  assert.equal(write.status(), 428);
  assert.deepEqual(requested, ["eq.usuario-a"]);
});
