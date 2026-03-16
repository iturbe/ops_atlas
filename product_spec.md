# AI Ops Atlas + Scenario Lab — Product Spec

## 1. Overview

This project is a local multi-page web app designed as an interview artifact for an AI Ops role.

It has two primary experiences:

1. **Atlas**
   - An interactive explorer for a hierarchical AI Ops knowledge map loaded from CSV.
   - Purpose: demonstrate structured thinking, information design, and technical/product taste.

2. **Scenario Lab**
   - A scenario-to-agent designer powered by a small local backend and the OpenAI Responses API.
   - Purpose: demonstrate the ability to turn ambiguous operational scenarios into structured AI agent designs grounded in the Atlas knowledge base.

The artifact should feel more like a polished product prototype than a slide deck.

---

## 2. Goals

### Primary goal
Create a memorable interview artifact that shows:
- technical initiative
- product sense
- systems thinking
- AI Ops design judgment
- ability to rapidly prototype useful interfaces

### Secondary goal
Demonstrate how structured operational knowledge can be transformed into a practical AI agent design workflow.

---

## 3. Non-goals

This is **not** intended to be:
- a production SaaS app
- a full RAG platform
- a general-purpose chatbot
- a multi-user system
- a hosted deployment

Keep the scope intentionally small, elegant, and demo-friendly.

---

## 4. Product architecture

## Project structure

```text
frontend/
  index.html
  scenario-lab.html
  styles.css
  atlas.js
  scenario-lab.js
  shared.js

backend/
  app.py
  prompts.py
  csv_loader.py
  requirements.txt
  .env.example

data/
  atlas.csv

product_spec.md
README.md