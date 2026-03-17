import "dotenv/config";

import { getAnalysisResponse } from "../server/apiHandlers.js";

export default async function handler(req, res) {
  if (req.method === "POST") {
    const proposal = req.body?.proposal;
    const result = await getAnalysisResponse(proposal);

    res.status(result.status).json(result.body);
  } else {
    res.status(405).json({ error: "Method not allowed." });
  }
}
