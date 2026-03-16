import { GenLayerService } from "./genlayerService.js";

const genLayerService = new GenLayerService();

function normalizeProposal(proposal) {
  return String(proposal ?? "").trim();
}

export function getHealthPayload() {
  return { ok: true };
}

export async function getAnalysisResponse(proposalInput) {
  const proposal = normalizeProposal(proposalInput);

  if (!proposal) {
    return {
      status: 400,
      body: {
        error: "Proposal text is required."
      }
    };
  }

  try {
    const analysis = await genLayerService.analyzeProposal(proposal);

    return {
      status: 200,
      body: analysis
    };
  } catch (error) {
    return {
      status: 500,
      body: {
        error: error instanceof Error ? error.message : "Unknown analysis error."
      }
    };
  }
}
