# { "Depends": "py-genlayer:test" }

import json

from genlayer import *


class DaoRiskAnalyzer(gl.Contract):
    def __init__(self):
        # This demo contract is stateless because each analysis is returned directly.
        pass

    @gl.public.view
    def analyze_proposal(self, proposal: str) -> str:
        prompt = f"""
You are an AI governance risk analyst for a DAO.
Analyze the proposal below and classify the risk as Low, Medium, or High.

Consider:
- treasury transfers and their size
- missing rationale or unclear return on investment
- governance power concentration
- rushed timelines or weak review process
- security, upgrade, or access control changes
- vague implementation details

Return valid JSON with exactly these keys:
- risk_level: one of "Low", "Medium", or "High"
- explanation: a short explanation in 1-3 sentences

Proposal:
{proposal}
"""

        def run_llm():
            return gl.nondet.exec_prompt(prompt, response_format="json")

        # GenLayer compares validator outputs on the model response.
        result = gl.eq_principle.strict_eq(run_llm)

        if not isinstance(result, dict):
            return json.dumps({
                "risk_level": "Medium",
                "explanation": "The AI model returned an invalid response format, so a medium-risk default was applied."
            })

        risk_level = str(result.get("risk_level", "")).strip().title()
        if risk_level not in ("Low", "Medium", "High"):
            risk_level = "Medium"

        explanation = str(result.get("explanation", "")).strip()
        if not explanation:
            explanation = "The proposal has limited detail, so a medium-risk default was applied."

        return json.dumps(
            {
                "risk_level": risk_level,
                "explanation": explanation,
            }
        )
