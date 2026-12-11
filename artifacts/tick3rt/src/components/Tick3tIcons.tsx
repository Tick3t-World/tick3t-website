import { createLucideIcon } from "lucide-react";

// Signature motifs: ticket notches, perforations and live-stage lighting.
// Keep the standard icon prop/ref contract for existing consumers.
export const StageSpotlight = createLucideIcon("StageSpotlight", [
  ["path", { d: "M5 3h8l3 6-6 4-5-5z", key: "housing" }],
  ["path", { d: "m12 12-5 8h15l-6-11M3 3v7", key: "beam" }],
  ["path", { d: "M10 17h8", key: "stage" }],
]);
export const PriorityPass = createLucideIcon("PriorityPass", [
  ["path", { d: "M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z", key: "ticket" }],
  ["path", { d: "M8 5v2m0 4v2m0 4v2m4-10 4 3-4 3", key: "priority" }],
]);
export const DiscoveryPass = createLucideIcon("DiscoveryPass", [
  ["path", { d: "M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z", key: "ticket" }],
  ["circle", { cx: "11", cy: "11", r: "3", key: "lens" }],
  ["path", { d: "m13 13 4 4", key: "handle" }],
]);
export const GiftPass = createLucideIcon("GiftPass", [
  ["path", { d: "M3 8h18v3a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM12 8v11", key: "ticket" }],
  ["path", { d: "M12 8C3 8 5 1 9 4l3 4c9 0 7-7 3-4z", key: "ribbon" }],
]);

export const LiveCelebration = createLucideIcon("LiveCelebration", [
  ["path", { d: "M3 19h18M5 19v-5h14v5M8 14l-4-7m12 7 4-7M12 3v7", key: "stage" }],
  ["path", { d: "m8 5 1 3m7-3-1 3M9 17h6", key: "lights" }],
]);
export const PremiumPass = createLucideIcon("PremiumPass", [
  ["path", { d: "M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z", key: "ticket" }],
  ["path", { d: "m8 10 4-3 4 3-4 6zM8 10h8", key: "premium" }],
]);

export const ExpressScan = createLucideIcon("ExpressScan", [
  ["path", { d: "M3 8V4h5m8 0h5v4m0 8v4h-5m-8 0H3v-4M2 12h6m-3 4h3m3-9 6 5-6 5", key: "scan" }],
]);
export const TicketDesignTool = createLucideIcon("TicketDesignTool", [
  ["path", { d: "M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6zM8 5v2m0 4v2m0 4v2", key: "ticket" }],
  ["path", { d: "m11 15 1-4 4-4 3 3-4 4z", key: "design" }],
]);
export const TicketPattern = createLucideIcon("TicketPattern", [
  ["path", { d: "M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6zM8 8l4 4-4 4m5-8 4 4-4 4", key: "pattern" }],
]);
