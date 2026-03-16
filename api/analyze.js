import "dotenv/config";

import { getAnalysisResponse } from "../server/apiHandlers.js";

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json"
    }
  });
}

async function parseRequestBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export async function POST(request) {
  const body = await parseRequestBody(request);
  const result = await getAnalysisResponse(body.proposal);

  return jsonResponse(result.body, result.status);
}

export async function GET() {
  return jsonResponse({ error: "Method not allowed." }, 405);
}

export default async function handler(request) {
  if (request.method === "POST") {
    return POST(request);
  }

  return GET();
}
