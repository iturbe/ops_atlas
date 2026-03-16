# Scenario Lab — Product Spec

## 1. Overview

Scenario Lab is the second major experience inside the local AI Ops Atlas app.

Its purpose is to let a user describe a hypothetical operations scenario and receive a structured AI agent design grounded in the Atlas CSV knowledge base.

This is not intended to be a generic chatbot. It should feel like a focused AI Ops design tool:
- scenario in
- grounded synthesis
- agent blueprint out

The output should be structured, presentation-ready, and clearly useful in an interview setting.

---

## 2. Primary goal

Turn the Atlas from a passive exploration artifact into an active design artifact.

Scenario Lab should demonstrate:
- AI Ops systems thinking
- structured reasoning
- grounding in a curated knowledge base
- ability to rapidly prototype practical AI-enabled workflows
- product taste in how complex outputs are rendered

---

## 3. Non-goals

Scenario Lab is **not** intended to be:
- a full conversational chatbot product
- a production multi-user application
- a full RAG platform
- an agent framework with long-term memory or tools
- an open-ended “ask anything” LLM wrapper

It should remain intentionally narrow, polished, and demo-friendly.

---

## 4. Core user story

As an interview presenter, I want to input a realistic operational scenario and have the app generate a structured AI agent design that:
- feels grounded in the Atlas
- reflects good judgment around autonomy, governance, observability, and human oversight
- is easy to discuss live with interviewers

---

## 5. Experience summary

Scenario Lab should be a dedicated page within the local multi-page app.

The page should have:
- a polished input panel
- a structured output panel
- clear loading and error states
- output rendered as design sections, not chat bubbles

The overall feel should be:
- modern
- productized
- premium
- grounded
- useful

---

## 6. Input model

The user should be able to provide:

### Required
- **Scenario**  
  Freeform description of an operational situation, workflow, pain point, or opportunity.

### Optional structured controls
- **Risk level**
  - low
  - medium
  - high

- **Autonomy target**
  - assistive
  - semi-autonomous
  - highly autonomous

- **Workflow type**
  Examples:
  - support
  - risk / compliance
  - quality assurance
  - logistics
  - incident handling
  - escalation management
  - knowledge operations
  - general / other

Optional later:
- operator involvement level
- latency sensitivity
- customer impact level

---

## 7. Output model

The output should be a structured AI agent blueprint.

Preferred sections:

1. **Agent objective**
2. **Recommended agent type**
3. **Autonomy level**
4. **Inputs and signals**
5. **Decision logic / policy**
6. **Human-in-the-loop checkpoints**
7. **Observability and logging**
8. **Failure modes / risks**
9. **Success metrics**
10. **Rollout plan**
11. **Relevant Atlas concepts used**
12. **Open questions**

These sections should be rendered as cards or well-defined blocks.

This should feel closer to an AI Ops architecture/design review than a plain AI chat response.

---

## 8. Grounding model

Scenario Lab should be grounded in the Atlas CSV.

### Source of truth
The Atlas CSV contains structured knowledge with columns such as:
- Theme
- Subtheme
- Title
- Definition
- Details
- Notes/Example/Extras

### Grounding flow
1. Load and normalize CSV rows from `data/atlas.csv`
2. Retrieve the most relevant rows for the user’s scenario
3. Use those rows to build a grounded prompt
4. Send the grounded prompt to the OpenAI Responses API
5. Return structured JSON to the frontend
6. Render the JSON in a polished way

The output should explicitly reference the Atlas concepts it used.

---

## 9. Retrieval behavior

Retrieval can be lightweight for v1.

### V1 retrieval approach
Use heuristic relevance scoring based on:
- scenario text
- optional workflow type
- keyword overlap across:
  - Theme
  - Subtheme
  - Title
  - Definition
  - Details
  - Notes/Example/Extras

Return the top relevant rows and include them in the prompt context.

### Retrieval design principles
- keep it simple
- keep it explainable
- prefer relevance over volume
- avoid dumping the entire CSV if not necessary

Later enhancements could include embeddings, but that is out of scope for now.

---

## 10. Backend responsibilities

The backend should be a small Flask app.

### Endpoints

#### `GET /api/health`
Returns:
{ "ok": true }
GET /api/atlas/summary

Returns summary information such as:

total rows

total themes

total subthemes

POST /api/generate-agent

Accepts JSON input like:

{
  "scenario": "A customer support queue has repetitive refund requests with policy edge cases...",
  "risk_level": "medium",
  "autonomy_target": "semi-autonomous",
  "workflow_type": "support"
}

Returns structured JSON for the Scenario Lab UI.

## 11. API and security
API key handling

The OpenAI API key must remain server-side only.

Requirements:

load API key from environment variables

never expose the key in frontend code

never commit secrets to source control

Error handling

Backend should gracefully handle:

missing API key

missing CSV

malformed input

model failure

invalid JSON / schema mismatch

Return readable JSON errors.

## 12. Prompting behavior

The model should be prompted to behave like an AI Ops design strategist.

It should:

ground recommendations in the provided Atlas rows

avoid generic AI fluff

produce concise, high-signal outputs

recommend autonomy with care

explicitly include observability, metrics, risk, and human review points

avoid pretending certainty where ambiguity exists

The result should sound like:

a serious operating design proposal

not a chatty assistant

## 13. Structured output schema

The backend should request a structured JSON response in a schema similar to:

{
  "agent_objective": "string",
  "agent_type": "string",
  "autonomy_level": "string",
  "inputs_and_signals": ["string"],
  "decision_logic": ["string"],
  "human_in_the_loop": ["string"],
  "observability": ["string"],
  "failure_modes": ["string"],
  "success_metrics": ["string"],
  "rollout_plan": ["string"],
  "relevant_atlas_concepts": ["string"],
  "open_questions": ["string"]
}

If needed, the backend may normalize imperfect model outputs before returning them to the frontend.

## 14. Frontend UX requirements
Layout

Prefer a two-panel layout on desktop:

Left panel

Input / controls:

page title

concise explainer

textarea for scenario

dropdowns for optional controls

generate button

example chips

status / loading indicator

Right panel

Output / results:

empty state before generation

loading state while generating

structured rendered result after completion

error state if needed

## 15. UI design requirements

Scenario Lab should visually belong to the same product family as Atlas.

Design goals

dark premium theme

clean typography

restrained accent color

polished spacing

soft shadows

subtle motion

crisp hierarchy

Rendering goals

Do not render a wall of markdown.

Do render:

section cards

pills/tags

grouped bullet sections

visual emphasis on important outputs

referenced Atlas concepts as tags or chips

## 16. States
Empty state

Before generation:

invite the user to describe an ops problem

show one or two examples

Loading state

While waiting for the backend:

show a polished spinner or skeleton

indicate that the blueprint is being generated

Success state

Render all structured sections clearly.

Error state

Show a calm, readable message with enough detail to debug locally.

## 17. Example scenarios

Helpful sample scenarios:

“A customer support team receives high volumes of repetitive refund requests, but a meaningful share are policy edge cases that still need judgment.”

“An ops team manually reviews thousands of onboarding submissions and only a small portion are actually risky.”

“Incident tickets are being routed manually and often bounce between teams before reaching the correct owner.”

“A marketplace operations team wants an agent that drafts responses and recommends actions, but final approval should remain with human operators.”

These can be offered as quick-fill chips.

## 18. Functional requirements

Scenario Lab must:

accept user input

validate that scenario is not empty

send a request to the Flask backend

display loading state

render structured output

render errors gracefully

preserve page usability after errors

support repeated generation runs

## 19. Nice-to-have features

If easy, include:

example prompt chips

copy blueprint button

grounded concepts count pill

“last scenario submitted” persistence in localStorage

“use atlas references” section showing which CSV rows were retrieved

These are secondary to core correctness and polish.

## 20. Implementation priorities
Phase 1

scenario page layout

form controls

generate button

loading / error / success states

Phase 2

backend endpoint

CSV retrieval

grounded OpenAI Responses API call

structured JSON return

Phase 3

polish output rendering

example chips

copy button

improved relevance retrieval

## 21. Quality bar

The final experience should feel:

elegant

useful

intentional

grounded

interview-worthy

It should make the user feel:
“I didn’t just make an interactive slide deck — I prototyped a practical AI Ops design tool.”