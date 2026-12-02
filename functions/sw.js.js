import { swSource } from "../src/sw.js";
export const onRequestGet = ({ env }) => new Response(swSource((env.CF_PAGES_COMMIT_SHA || "dev").slice(0, 12)), {
  headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache", "service-worker-allowed": "/" }
});
