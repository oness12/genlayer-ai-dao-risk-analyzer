import "dotenv/config";

import express from "express";
import { resolve } from "node:path";

import { getAnalysisResponse, getHealthPayload } from "./apiHandlers.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const publicDir = resolve(process.cwd(), "public");

// Serve the static demo frontend and parse JSON API requests.
app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

app.get("/api/health", (_request, response) => {
  response.json(getHealthPayload());
});

app.post("/api/analyze", async (request, response) => {
  // Forward the proposal to the shared analysis handler used by Vercel functions.
  const result = await getAnalysisResponse(request.body?.proposal);

  response.status(result.status).json(result.body);
});

app.listen(port, () => {
  console.log(`GenLayer AI DAO Risk Analyzer running on http://localhost:${port}`);
});
