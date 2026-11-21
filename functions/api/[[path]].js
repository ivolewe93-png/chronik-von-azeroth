// Leitet alle Anfragen an /api/... an die Server-API weiter.
import { handle } from "../../src/api.js";

export async function onRequest(context) {
  try {
    return await handle(context.request, context.env);
  } catch (e) {
    return new Response(JSON.stringify({ error: "Serverfehler" }), {
      status: 500, headers: { "content-type": "application/json; charset=utf-8" }
    });
  }
}
