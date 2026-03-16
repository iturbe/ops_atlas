from __future__ import annotations

import json
import os
from typing import Any, Dict

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from openai import OpenAI

from csv_loader import (
  atlas_summary,
  load_atlas_rows,
  top_relevant_rows_for_scenario,
)
from prompts import (
  agent_blueprint_json_schema,
  build_grounding_snippet,
  build_user_prompt,
  coerce_output_shape,
  get_system_prompt,
)

app = Flask(__name__)
CORS(app)

FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))
DATA_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data"))


def _error(message: str, status: int = 400, *, code: str | None = None, details: Dict[str, Any] | None = None):
  payload: Dict[str, Any] = {"ok": False, "error": {"message": message}}
  if code:
    payload["error"]["code"] = code
  if details:
    payload["error"]["details"] = details
  return jsonify(payload), status


def _normalize_control(value: Any, allowed: list[str]) -> str | None:
  if not isinstance(value, str):
    return None
  v = value.strip().lower()
  return v if v in allowed else None


def _apply_blueprint_defaults(normalized: Dict[str, Any]) -> Dict[str, Any]:
  """Apply fallback values for empty string fields and validate non-empty arrays."""
  if not normalized.get("agent_objective", "").strip():
    normalized["agent_objective"] = "Design an AI-enabled operational agent for the provided scenario."
  if not normalized.get("agent_type", "").strip():
    normalized["agent_type"] = "AI ops copilot"
  if not normalized.get("autonomy_level", "").strip():
    normalized["autonomy_level"] = "unspecified"

  array_fields = [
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
  if all(not normalized.get(name) for name in array_fields):
    raise ValueError("Model returned an empty AgentBlueprint (all array fields were empty).")
  return normalized


def _extract_json_from_responses_output(resp: Any) -> Dict[str, Any]:
  """
  Best-effort extraction of JSON content from a Responses API result.
  """
  candidate_strings: list[str] = []

  try:
    output_items = getattr(resp, "output", None) or getattr(resp, "outputs", None)
  except Exception:
    output_items = None

  if isinstance(output_items, list) and output_items:
    for item in output_items:
      content = getattr(item, "content", None)
      if not content:
        continue
      for part in content:
        input_json = getattr(part, "input_json", None)
        if isinstance(input_json, dict):
          return input_json
        text = getattr(part, "text", None)
        if isinstance(text, str):
          candidate_strings.append(text)

  for attr in ("output_text", "text", "content"):
    try:
      val = getattr(resp, attr, None)
    except Exception:
      val = None
    if isinstance(val, str):
      candidate_strings.append(val)

  for s in candidate_strings:
    try:
      # Strip markdown code fences if present so we still parse correctly
      text = s.strip()
      if text.startswith("```"):
        lines = text.split("\n")
        if lines[0].startswith("```"):
          lines = lines[1:]
        if lines and lines[-1].strip() == "```":
          lines = lines[:-1]
        text = "\n".join(lines)
      return json.loads(text)
    except Exception:
      continue

  raise ValueError("Unable to extract JSON from model response")


def _get_openai_client() -> OpenAI:
  api_key = os.getenv("OPENAI_API_KEY")
  if not api_key:
    raise RuntimeError("Missing OPENAI_API_KEY environment variable")
  return OpenAI(api_key=api_key)


@app.get("/")
def home():
  """
  Serve the Home + workflow landing page.
  """
  return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/atlas")
def atlas_page():
  """
  Serve the Atlas page shell.
  """
  return send_from_directory(FRONTEND_DIR, "atlas.html")


@app.get("/scenario-lab")
def scenario_lab_page():
  """
  Serve the Scenario Lab page shell.
  """
  return send_from_directory(FRONTEND_DIR, "scenario-lab.html")


@app.get("/styles.css")
def styles_asset():
  return send_from_directory(FRONTEND_DIR, "styles.css")


@app.get("/home.js")
def home_asset():
  return send_from_directory(FRONTEND_DIR, "home.js")


@app.get("/atlas.js")
def atlas_asset():
  return send_from_directory(FRONTEND_DIR, "atlas.js")


@app.get("/scenario-lab.js")
def scenario_lab_asset():
  return send_from_directory(FRONTEND_DIR, "scenario-lab.js")


@app.get("/shared.js")
def shared_asset():
  return send_from_directory(FRONTEND_DIR, "shared.js")


@app.get("/data/my_workflow.md")
def workflow_markdown():
  """
  Serve the workflow markdown as a static asset for the Home page.
  """
  return send_from_directory(DATA_DIR, "my_workflow.md")


@app.get("/health")
def legacy_health_check():
  """
  Backwards-compatible health check.
  """
  return jsonify({"status": "ok"}), 200


@app.get("/atlas")
def legacy_atlas():
  """
  Backwards-compatible endpoint for serving full atlas data from CSV.
  """
  rows = load_atlas_rows()
  return jsonify({"rows": rows}), 200


@app.get("/api/health")
def api_health():
  """
  Lightweight health check endpoint for the multi-page app.
  """
  rows = load_atlas_rows()
  summary = atlas_summary(rows)
  return jsonify({"ok": True, "atlas": summary}), 200


@app.get("/api/atlas/summary")
def api_atlas_summary():
  """
  Return summary information about the Atlas CSV for diagnostics and UI.
  """
  rows = load_atlas_rows()
  if not rows:
    return _error(
      "Atlas CSV not found or empty.",
      status=500,
      code="atlas_unavailable",
      details={"csv_path": os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "atlas.csv"))},
    )
  return jsonify({"ok": True, "summary": atlas_summary(rows)}), 200


@app.post("/api/generate-agent")
def api_generate_agent():
  """
  Turn a scenario + optional controls into a structured agent blueprint.
  """
  try:
    payload = request.get_json(force=True, silent=False)
  except Exception:
    return _error("Request body must be valid JSON.", status=400, code="invalid_json")

  if not isinstance(payload, dict):
    return _error("JSON body must be an object.", status=400, code="invalid_payload")

  scenario = str(payload.get("scenario", "")).strip()
  if not scenario:
    return _error("`scenario` is required and must be a non-empty string.", status=400, code="missing_scenario")

  risk_level = _normalize_control(payload.get("risk_level"), ["low", "medium", "high"])
  autonomy_target = _normalize_control(
    payload.get("autonomy_target"),
    ["assistive", "semi-autonomous", "highly autonomous"],
  )
  workflow_type = _normalize_control(
    payload.get("workflow_type"),
    [
      "support",
      "risk / compliance",
      "quality assurance",
      "logistics",
      "incident handling",
      "escalation management",
      "knowledge operations",
      "general / other",
    ],
  )

  rows = load_atlas_rows()
  if not rows:
    return _error(
      "Atlas CSV is missing or empty. Ensure data/atlas.csv exists.",
      status=500,
      code="atlas_unavailable",
    )

  ranked = top_relevant_rows_for_scenario(rows, scenario=scenario, workflow_type=workflow_type, limit=12)
  selected_rows = [row for (row, _score) in ranked]

  grounding_snippet = build_grounding_snippet(selected_rows)
  user_message = build_user_prompt(
    scenario=scenario,
    risk_level=risk_level or "unspecified",
    autonomy_target=autonomy_target or "unspecified",
    workflow_type=workflow_type or "unspecified",
    atlas_block=grounding_snippet,
  )

  model = os.getenv("OPENAI_MODEL", "gpt-4.1-mini")

  try:
    client = _get_openai_client()
  except RuntimeError as exc:
    return _error(str(exc), status=500, code="missing_api_key")

  try:
    # Note: some client versions do not support response_format on responses.create.
    # We instead enforce strict JSON via the prompt and parse it on our side.
    response = client.responses.create(
      model=model,
      input=[
        {"role": "system", "content": get_system_prompt()},
        {
          "role": "user",
          "content": [{"type": "input_text", "text": user_message}],
        },
      ],
    )
  except Exception as exc:
    return _error(
      "Error while calling the OpenAI Responses API.",
      status=502,
      code="openai_error",
      details={"message": str(exc)},
    )

  try:
    raw_blueprint = _extract_json_from_responses_output(response)
  except Exception as exc:
    return _error(
      "Model response could not be parsed as valid agent blueprint JSON.",
      status=502,
      code="invalid_model_output",
      details={"message": str(exc)},
    )

  try:
    normalized = coerce_output_shape(raw_blueprint)
    normalized = _apply_blueprint_defaults(normalized)
  except Exception as exc:
    return _error(
      "Failed to normalize model output into the expected schema.",
      status=500,
      code="normalization_error",
      details={"message": str(exc)},
    )

  referenced_concepts = []
  for row in selected_rows:
    theme = (row.get("Theme") or "").strip()
    subtheme = (row.get("Subtheme") or "").strip()
    title = (row.get("Title") or "").strip()
    parts = [p for p in [theme, subtheme, title] if p]
    if parts:
      referenced_concepts.append(" / ".join(parts))

  # If the model did not populate relevant_atlas_concepts at all, fall back to our retrieval labels.
  if not normalized.get("relevant_atlas_concepts") and referenced_concepts:
    normalized["relevant_atlas_concepts"] = referenced_concepts

  return jsonify(
    {
      "ok": True,
      "blueprint": normalized,
      "retrieval": {
        "count": len(selected_rows),
        "concept_labels": referenced_concepts,
      },
    }
  ), 200


if __name__ == "__main__":
  app.run(host="127.0.0.1", port=5000, debug=True)

