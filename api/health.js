import "dotenv/config";

import { getHealthPayload } from "../server/apiHandlers.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json"
    }
  });
}

export function GET() {
  return jsonResponse(getHealthPayload());
}

export default function handler(request) {
  if (request.method && request.method !== "GET") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  return GET();
}
