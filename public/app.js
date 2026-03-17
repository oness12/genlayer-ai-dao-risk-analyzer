const proposalInput = document.querySelector("#proposal");
const analyzeButton = document.querySelector("#analyzeButton");
const buttonText = document.querySelector("#buttonText");
const buttonSpinner = document.querySelector("#buttonSpinner");
const resultCard = document.querySelector("#result");
const riskLevel = document.querySelector("#riskLevel");
const explanation = document.querySelector("#explanation");
const status = document.querySelector("#status");

function setLoadingState(isLoading) {
  analyzeButton.disabled = isLoading;
  buttonText.textContent = isLoading ? "Analyzing..." : "Analyze Risk";
  if (isLoading) {
    buttonSpinner.classList.remove("is-hidden");
  } else {
    buttonSpinner.classList.add("is-hidden");
  }
}

async function analyzeProposal() {
  const proposal = proposalInput.value.trim();

  if (!proposal) {
    status.textContent = "Paste a DAO proposal before running the analysis.";
    resultCard.classList.add("is-hidden");
    return;
  }

  setLoadingState(true);
  status.textContent = "Sending proposal to the GenLayer intelligent contract...";

  try {
    // The frontend stays thin and lets the Express API handle GenLayer details.
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ proposal })
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "Analysis request failed.");
    }

    riskLevel.textContent = payload.riskLevel;
    explanation.textContent = payload.explanation;
    resultCard.classList.remove("is-hidden");
    status.textContent =
      payload.source === "genlayer"
        ? `Analysis complete via contract ${payload.contractAddress}.`
        : "Analysis complete in local demo mode. Configure GenLayer to use the intelligent contract.";
  } catch (error) {
    resultCard.classList.add("is-hidden");
    status.textContent = error instanceof Error ? error.message : "Unknown request error.";
  } finally {
    setLoadingState(false);
  }
}

analyzeButton.addEventListener("click", analyzeProposal);
