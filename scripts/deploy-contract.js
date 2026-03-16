import "dotenv/config";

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

async function main() {
  const privateKey = process.env.GENLAYER_PRIVATE_KEY;

  if (!privateKey) {
    throw new Error("GENLAYER_PRIVATE_KEY is required to deploy the intelligent contract.");
  }

  const networkName = process.env.GENLAYER_NETWORK || "localnet";
  const endpoint = process.env.GENLAYER_RPC_URL || "http://localhost:4000/api";
  const chain = NETWORKS[networkName] ?? localnet;
  const contractPath = resolve(process.cwd(), "contracts", "dao_risk_analyzer.py");
  const code = readFileSync(contractPath, "utf8");

  // Deployment is handled from Node so the demo uses one backend stack.
  const client = createClient({
    account: createAccount(privateKey),
    chain,
    endpoint
  });
  const transactionHash = await client.deployContract({ code });
  const receipt = await client.waitForTransactionReceipt({
    hash: transactionHash,
    status: TransactionStatus.ACCEPTED
  });
  const contractAddress = receipt.txDataDecoded?.contractAddress;

  if (!contractAddress) {
    throw new Error("Deployment completed, but the contract address was not found in the receipt.");
  }

  console.log(`Contract deployed at: ${contractAddress}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
