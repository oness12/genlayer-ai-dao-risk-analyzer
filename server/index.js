import "dotenv/config";

import express from "express";
import { resolve } from "node:path";

import { GenLayerService } from "./genlayerService.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const publicDir = resolve(process.cwd(), "public");
const genLayerService = new GenLayerService();

// Serve the static demo frontend and parse JSON API requests.
app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/analyze", async (request, response) => {
  const proposal = String(request.body?.proposal || "").trim();

  if (!proposal) {
    response.status(400).json({
      error: "Proposal text is required."
    });
    return;
  }

  try {
    // Forward the proposal to the GenLayer intelligent contract.
    const analysis = await genLayerService.analyzeProposal(proposal);

    response.json(analysis);
  } catch (error) {
    response.status(500).json({
      error: error instanceof Error ? error.message : "Unknown analysis error."
    });
  }
});

app.listen(port, () => {
  console.log(`GenLayer AI DAO Risk Analyzer running on http://localhost:${port}`);
});
