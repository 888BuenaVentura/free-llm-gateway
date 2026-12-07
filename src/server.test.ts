import { describe, it, expect, beforeAll } from "vitest";
import request from "supertest";
import { app } from "./server.js";

describe("Free LLM Gateway", () => {
  it("GET /health responde 200 con status ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body.providers).toBeDefined();
  });

  it("GET /metrics responde 200 con estructura correcta", async () => {
    const res = await request(app).get("/metrics");
    expect(res.status).toBe(200);
    expect(res.body.metrics).toBeDefined();
    expect(res.body.uptime).toBeDefined();
  });

  it("GET / responde 200 con HTML (dashboard)", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/html");
  });
});   