from __future__ import annotations
import csv
import os
from collections import defaultdict
from typing import Dict, Iterable, List, Mapping, Tuple

from dotenv import load_dotenv


load_dotenv()


AtlasRow = Dict[str, str]


def get_atlas_path() -> str:
  """
  Resolve the path to the atlas CSV file.
  """
  root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
  default_path = os.path.join(root_dir, "data", "atlas.csv")
  return os.getenv("ATLAS_CSV_PATH", default_path)


def load_atlas_rows() -> List[AtlasRow]:
  """
  Load atlas rows from the configured CSV file.
  """
  path = get_atlas_path()
  if not os.path.exists(path):
    return []

  with open(path, newline="", encoding="utf-8") as f:
    reader = csv.DictReader(f)
    return [
      {k: (v or "").strip() for k, v in row.items()}
      for row in reader
    ]


def atlas_summary(rows: Iterable[AtlasRow]) -> Dict[str, object]:
  """
  Compute a lightweight summary of the atlas for diagnostics / UI.
  """
  themes = set()
  subthemes = set()
  count = 0

  for row in rows:
    count += 1
    theme = (row.get("Theme") or "").strip()
    subtheme = (row.get("Subtheme") or "").strip()
    if theme:
      themes.add(theme)
    if subtheme:
      subthemes.add(subtheme)

  return {
    "total_rows": count,
    "total_themes": len(themes),
    "total_subthemes": len(subthemes),
  }


def _tokenize(text: str) -> List[str]:
  """
  Very simple tokenizer for retrieval. Keeps it explainable and dependency-free.
  """
  if not text:
    return []
  cleaned = "".join(ch.lower() if ch.isalnum() or ch.isspace() else " " for ch in text)
  return [t for t in cleaned.split() if t]


def _keywords_from_scenario(scenario: str, workflow_type: Optional[str] = None) -> List[str]:
  tokens = _tokenize(scenario)
  if workflow_type:
    tokens.extend(_tokenize(workflow_type))
  # De-duplicate while preserving order.
  seen = set()
  unique: List[str] = []
  for t in tokens:
    if t not in seen:
      seen.add(t)
      unique.append(t)
  return unique


def score_row_for_scenario(
  row: Mapping[str, str],
  scenario: str,
  workflow_type: Optional[str] = None,
) -> float:
  """
  Lightweight, explainable relevance scoring based on keyword overlap.

  Uses Theme, Subtheme, Title, Definition, Details, and Notes/Example/Extras.
  Also lightly boosts rows whose text explicitly references the workflow_type.
  """
  keywords = _keywords_from_scenario(scenario, workflow_type)
  if not keywords:
    return 0.0

  fields = [
    row.get("Theme", ""),
    row.get("Subtheme", ""),
    row.get("Title", ""),
    row.get("Definition", ""),
    row.get("Details", ""),
    row.get("Notes/Example/Extras", ""),
  ]
  text_tokens = _tokenize(" ".join(fields))
  if not text_tokens:
    return 0.0

  vocab = defaultdict(int)
  for tok in text_tokens:
    vocab[tok] += 1

  score = 0.0
  for kw in keywords:
    score += vocab.get(kw, 0)

  # Simple workflow-type boost if present as a standalone token.
  if workflow_type:
    wt = workflow_type.lower().strip()
    if wt and wt in text_tokens:
      score *= 1.2

  return float(score)


def top_relevant_rows_for_scenario(
  rows: Iterable[AtlasRow],
  scenario: str,
  workflow_type: Optional[str] = None,
  limit: int = 12,
) -> List[Tuple[AtlasRow, float]]:
  """
  Rank rows by heuristic relevance and return the top N with scores.
  """
  scored: List[Tuple[AtlasRow, float]] = []
  for row in rows:
    s = score_row_for_scenario(row, scenario=scenario, workflow_type=workflow_type)
    if s <= 0:
      continue
    scored.append((row, s))

  scored.sort(key=lambda pair: pair[1], reverse=True)
  return scored[: max(limit, 1)]


