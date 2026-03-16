import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { createAccount, createClient } from "genlayer-js";
import {
  localnet,
  studionet,
  testnetAsimov,
  testnetBradbury
} from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";

const NETWORKS = {
  localnet,
  studionet,
  "testnet-asimov": testnetAsimov,
  "testnet-bradbury": testnetBradbury
};

function parseTreasuryAmount(proposal) {
  const amountMatch = proposal.match(/\$?\s*([\d,]+(?:\.\d+)?)(?:\s*(usdc|usd|usdt|dai|gen|eth|tokens?))?/i);

  if (!amountMatch) {
    return 0;
  }

  return Number(amountMatch[1].replace(/,/g, ""));
}

function getMockAnalysis(proposal) {
  const normalizedProposal = proposal.toLowerCase();
  const amount = parseTreasuryAmount(proposal);
  let score = 0;
  const reasons = [];

  if (amount >= 250000) {
    score += 2;
    reasons.push("large treasury transfer");
  } else if (amount >= 50000) {
    score += 1;
    reasons.push("meaningful treasury spend");
  }

  if (/(new multisig|new committee|new team|new wallet|new signers?)/i.test(normalizedProposal)) {
    score += 1;
    reasons.push("funds are assigned to a newly formed group");
  }

  if (/(upgrade|proxy|mint|pause|admin|owner|access control|signer|validator)/i.test(normalizedProposal)) {
    score += 2;
    reasons.push("sensitive control or security changes");
  }

  if (/(urgent|immediately|asap|without review|fast-track|emergency)/i.test(normalizedProposal)) {
    score += 1;
    reasons.push("limited review time");
  }

  if (/(unclear|tbd|to be determined|no roi|without details|broad mandate)/i.test(normalizedProposal)) {
    score += 1;
    reasons.push("missing implementation detail or ROI");
  }

  let riskLevel = "Low";

  if (score >= 4) {
    riskLevel = "High";
  } else if (score >= 2) {
    riskLevel = "Medium";
  }

  const explanation =
    reasons.length > 0
      ? `Demo mode assessment: ${reasons[0].charAt(0).toUpperCase()}${reasons[0].slice(1)}${reasons[1] ? `, ${reasons[1]},` : ""} increases governance risk for this proposal.`
      : "Demo mode assessment: the proposal appears routine and does not show obvious treasury, security, or governance red flags.";

  return {
    source: "mock",
    riskLevel,
    explanation
  };
}

function getChainConfig(networkName) {
  return NETWORKS[networkName] ?? localnet;
}

function getClient() {
  const networkName = process.env.GENLAYER_NETWORK || "localnet";
  const endpoint = process.env.GENLAYER_RPC_URL || "http://localhost:4000/api";
  const privateKey = process.env.GENLAYER_PRIVATE_KEY;

  const clientConfig = {
    chain: getChainConfig(networkName),
    endpoint
  };

  if (privateKey) {
    clientConfig.account = createAccount(privateKey);
  }

  return createClient(clientConfig);
}

export class GenLayerService {
  constructor() {
    this.client = getClient();
    this.contractAddress = process.env.GENLAYER_CONTRACT_ADDRESS || "";
    this.mockMode =
      process.env.GENLAYER_MOCK_MODE === "true" ||
      (!process.env.GENLAYER_CONTRACT_ADDRESS && !process.env.GENLAYER_PRIVATE_KEY);
    // The backend can auto-deploy the contract from this source file when enabled.
    this.contractPath = resolve(process.cwd(), "contracts", "dao_risk_analyzer.py");
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) {
      return;
    }

    this.initialized = true;
  }

  async ensureContractAddress() {
    await this.initialize();

    if (this.contractAddress) {
      return this.contractAddress;
    }

    if (!process.env.GENLAYER_PRIVATE_KEY) {
      throw new Error(
        "GENLAYER_CONTRACT_ADDRESS is missing. Set it after deploying the contract, or provide GENLAYER_PRIVATE_KEY and set GENLAYER_AUTO_DEPLOY=true."
      );
    }

    if (process.env.GENLAYER_AUTO_DEPLOY !== "true") {
      throw new Error(
        "GENLAYER_CONTRACT_ADDRESS is missing and auto-deploy is disabled. Run `npm run deploy:contract` first."
      );
    }

    // Deploy once and keep the resulting address in memory for later requests.
    const code = readFileSync(this.contractPath, "utf8");
    const transactionHash = await this.client.deployContract({
      code
    });
    const receipt = await this.client.waitForTransactionReceipt({
      hash: transactionHash,
      status: TransactionStatus.ACCEPTED
    });
    const contractAddress = receipt.txDataDecoded?.contractAddress;

    if (!contractAddress) {
      throw new Error("Contract deployment completed, but the contract address was not found in the receipt.");
    }

    this.contractAddress = contractAddress;
    return this.contractAddress;
  }

  async analyzeProposal(proposal) {
    if (this.mockMode) {
      return getMockAnalysis(proposal);
    }

    const contractAddress = await this.ensureContractAddress();

    // The contract returns a JSON string so the HTTP API can stay simple.
    const rawResult = await this.client.readContract({
      address: contractAddress,
      functionName: "analyze_proposal",
      args: [proposal]
    });

    const parsedResult =
      typeof rawResult === "string" ? JSON.parse(rawResult) : rawResult;

    return {
      source: "genlayer",
      contractAddress,
      riskLevel: parsedResult.risk_level,
      explanation: parsedResult.explanation
    };
  }
}
