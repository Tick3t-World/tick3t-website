import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import type { RequestHandler } from "express";

const centralRoutes = /^\/(?:auth\/(?:web|forgot-password|reset-password|verify-email|resend-verification)|users|gifts|merchants|organizers|tickets|marketplace|payments|ton|developer|account)(?:\/|$)/;
const eventReads = /^\/events(?:\/[^/]+)?\/?$/;
const backend = process.env.TICK3T_BACKEND_URL ? new URL(process.env.TICK3T_BACKEND_URL) : null;
if (backend && !["http:", "https:"].includes(backend.protocol)) {
  throw new Error("TICK3T_BACKEND_URL must use HTTP or HTTPS");
}

export const centralApiProxy: RequestHandler = (req, res, next) => {
  const centralEventRead = backend && req.method === "GET" && eventReads.test(req.path);
  if (!centralEventRead && !centralRoutes.test(req.path)) return next();
  if (!backend) {
    res.status(503).json({ error: "Tick3t API is not configured" });
    return;
  }

  const headers = Object.fromEntries(
    ["accept", "authorization", "content-type", "content-length", "cookie", "origin"]
      .filter(name => req.headers[name] !== undefined)
      .map(name => [name, req.headers[name]]),
  );
  const request = backend.protocol === "https:" ? httpsRequest : httpRequest;
  const upstream = request(backend, { path: req.url, method: req.method, headers, timeout: 30_000 }, response => {
    res.status(response.statusCode ?? 502);
    for (const name of ["content-type", "content-disposition", "cache-control", "location", "retry-after", "set-cookie"]) {
      const value = response.headers[name];
      if (value !== undefined) res.setHeader(name, value);
    }
    response.on("error", () => res.destroy());
    response.pipe(res);
  });
  upstream.on("timeout", () => upstream.destroy());
  upstream.on("error", () => {
    if (res.headersSent) res.destroy();
    else res.status(502).json({ error: "Tick3t API is unavailable" });
  });
  res.on("close", () => { if (!res.writableFinished) upstream.destroy(); });
  req.pipe(upstream);
};
