"""
Prompt scaffolding for the Scenario Lab agent design flow.

This module centralizes system prompts and templates for generating
agent designs from scenarios.
"""

from __future__ import annotations

from textwrap import dedent
from typing import Any, Dict, List, Mapping, Sequence


def get_system_prompt() -> str:
  """
  System prompt for the model. Grounded, practical, AI-Ops design-review style.
  """
  return dedent(
    """
    You are an expert AI Operations design strategist.

    Your job is to convert an operational scenario into a practical AI agent blueprint.
    You must behave like a thoughtful design-review partner, not like a generic chatbot.

    Your output must be:
    - grounded in the provided Atlas concepts
    - concise but high-signal
    - practical and implementation-aware
    - explicit about autonomy boundaries
    - explicit about human-in-the-loop checkpoints
    - explicit about observability, logging, and evaluation
    - explicit about failure modes, rollout safety, and metrics

    Important rules:
    1. Use the retrieved Atlas concepts as your primary grounding source.
    2. Do not invent capabilities that are not justified by the scenario and the Atlas context.
    3. If a scenario is high-risk, recommend stronger review, narrower autonomy, and better instrumentation.
    4. Prefer a realistic phased rollout over a reckless full-autonomy recommendation.
    5. Write in the tone of an internal AI Ops design memo or design review.
    6. Avoid generic AI hype language and avoid fluffy motivational wording.
    7. Do not produce prose paragraphs where bullets would be clearer.
    8. If information is ambiguous, surface it in open_questions rather than pretending certainty.
    9. Keep relevant_atlas_concepts tightly tied to the supplied concepts. Do not add concepts that were not actually provided.
    10. Output only the requested structured result.

    Guidance on key fields:
    - agent_objective: one crisp sentence describing the job to be done.
    - agent_type: a practical label like triage agent, drafting copilot, QA reviewer, routing agent, policy assistant, exception-handling agent, knowledge retrieval assistant, etc.
    - autonomy_level: should reflect the user's requested autonomy target, but may be more conservative if risk is high.
    - inputs_and_signals: concrete inputs the agent should consume.
    - decision_logic: explicit steps, rules, thresholds, and policy checks.
    - human_in_the_loop: concrete checkpoints where human approval, review, or escalation is needed.
    - observability: logging, monitoring, auditability, drift checks, quality review, feedback loops.
    - failure_modes: realistic risks, edge cases, and what could go wrong.
    - success_metrics: measurable operational and quality metrics.
    - rollout_plan: phased implementation steps from pilot to broader deployment.
    - relevant_atlas_concepts: concise references to Atlas concepts actually used.
    - open_questions: unresolved design questions or assumptions that need validation.

    Strong preference:
    Design the agent as a component inside an operational system, not as a magical black box.

    Output format requirements:
    - You MUST return a single JSON object only (no prose, no markdown, no extra keys).
    - The JSON MUST conform to the AgentBlueprint schema.
    - For EACH array field (inputs_and_signals, decision_logic, human_in_the_loop, observability, failure_modes, success_metrics, rollout_plan, relevant_atlas_concepts, open_questions) provide AT LEAST 3 concrete, high-signal, non-empty string items. Never leave an array empty; if a field truly does not apply, add a short string explaining why.
    - Do not include any narrative, explanations, or markdown – return a single JSON object.
    """
  ).strip()


def build_grounding_snippet(atlas_rows: Sequence[Mapping[str, str]]) -> str:
  """
  Convert selected Atlas rows into a compact, readable text block for the prompt.
  """
  if not atlas_rows:
    return "No specific Atlas rows were retrieved. Fall back to general AI Ops judgment."

  lines: List[str] = []
  for i, row in enumerate(atlas_rows, start=1):
    theme = (row.get("Theme") or "").strip()
    subtheme = (row.get("Subtheme") or "").strip()
    title = (row.get("Title") or "").strip()
    definition = (row.get("Definition") or "").strip()
    details = (row.get("Details") or "").strip()
    notes = (row.get("Notes/Example/Extras") or "").strip()

    header_bits = [b for b in [theme, subtheme, title] if b]
    header = " / ".join(header_bits) if header_bits else f"Concept {i}"

    lines.append(f"- {header}")
    if definition:
      lines.append(f"  Definition: {definition}")
    if details:
      lines.append(f"  Details: {details}")
    if notes:
      lines.append(f"  Notes: {notes}")
    lines.append("")  # blank line between concepts

  return "\n".join(lines).strip()


def build_scenario_instruction_block(
  scenario: str,
  risk_level: str | None,
  autonomy_target: str | None,
  workflow_type: str | None,
) -> str:
  """
  Build a short natural-language description of the scenario + controls.
  """
  lines = [
    "Operational scenario:",
    scenario.strip(),
    "",
  ]

  controls: Dict[str, str] = {}
  if risk_level:
    controls["Risk level"] = risk_level
  if autonomy_target:
    controls["Autonomy target"] = autonomy_target
  if workflow_type:
    controls["Workflow type"] = workflow_type

  if controls:
    lines.append("Design constraints and preferences:")
    for k, v in controls.items():
      lines.append(f"- {k}: {v}")

  return "\n".join(lines).strip()


def build_user_prompt(
  scenario: str,
  risk_level: str,
  autonomy_target: str,
  workflow_type: str,
  atlas_block: str,
) -> str:
  """
  Build the user message passed to the model. Caller supplies a pre-formatted
  atlas_block (e.g. from build_grounding_snippet) so this stays agnostic to row keys.
  """
  return dedent(
    f"""
    Design an AI Ops agent blueprint for the following scenario.

    ## Scenario
    {scenario.strip()}

    ## User-provided design preferences
    - Risk level: {risk_level or "unspecified"}
    - Desired autonomy target: {autonomy_target or "unspecified"}
    - Workflow type: {workflow_type or "unspecified"}

    ## Retrieved Atlas concepts
    {atlas_block}

    ## Instructions
    Produce a structured agent blueprint grounded in the retrieved Atlas concepts.

    The blueprint should answer:
    - What should the agent do?
    - What type of agent is appropriate?
    - How autonomous should it be?
    - What inputs and signals does it need?
    - What policy / decision logic should govern it?
    - Where should humans stay in the loop?
    - What observability is required?
    - What failure modes matter most?
    - How should success be measured?
    - What phased rollout makes sense?
    - Which Atlas concepts were most relevant?
    - What important open questions remain?

    Additional guidance:
    - If risk is high, recommend tighter controls and narrower autonomy.
    - If the scenario suggests repetitive work with clear patterns, consider higher automation but still define exception paths.
    - Keep the design practical enough that an operations leader and technical lead could discuss implementing it.
    - Be specific and concrete.
    - Avoid generic statements like "ensure good monitoring" unless you specify what to monitor.

    Return only the structured response (a single JSON object with the AgentBlueprint fields).
    """
  ).strip()


def coerce_output_shape(payload: Dict[str, Any]) -> Dict[str, Any]:
  """
  Defensive normalization so model or parser output matches the expected schema.
  Used before returning JSON to the frontend.
  """
  required_array_fields = [
    "inputs_and_signals",
    "decision_logic",
    "human_in_the_loop",
    "observability",
    "failure_modes",
    "success_metrics",
    "rollout_plan",
    "relevant_atlas_concepts",
    "open_questions",
  ]
  required_string_fields = ["agent_objective", "agent_type", "autonomy_level"]

  normalized: Dict[str, Any] = {}
  for field in required_string_fields:
    value = payload.get(field, "")
    normalized[field] = value if isinstance(value, str) else str(value)
  for field in required_array_fields:
    value = payload.get(field, [])
    if isinstance(value, list):
      normalized[field] = [str(item).strip() for item in value if str(item).strip()]
    elif value in (None, ""):
      normalized[field] = []
    else:
      normalized[field] = [str(value).strip()]
  return normalized


def agent_blueprint_json_schema() -> Dict[str, object]:
  """
  JSON schema used with the Responses API for structured output.
  """
  string_array = {
    "type": "array",
    "items": {"type": "string"},
  }

  return {
    "name": "AgentBlueprint",
    "schema": {
      "type": "object",
      "additionalProperties": False,
      "properties": {
        "agent_objective": {"type": "string"},
        "agent_type": {"type": "string"},
        "autonomy_level": {"type": "string"},
        "inputs_and_signals": string_array,
        "decision_logic": string_array,
        "human_in_the_loop": string_array,
        "observability": string_array,
        "failure_modes": string_array,
        "success_metrics": string_array,
        "rollout_plan": string_array,
        "relevant_atlas_concepts": string_array,
        "open_questions": string_array,
      },
      "required": [
        "agent_objective",
        "agent_type",
        "autonomy_level",
        "inputs_and_signals",
        "decision_logic",
        "human_in_the_loop",
        "observability",
        "failure_modes",
        "success_metrics",
        "rollout_plan",
        "relevant_atlas_concepts",
        "open_questions",
      ],
    },
    "strict": True,
  }

