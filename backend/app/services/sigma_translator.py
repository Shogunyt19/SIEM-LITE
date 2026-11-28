import yaml
import json
from typing import Optional


def sigma_yaml_to_elastic_query(sigma_yaml: str) -> Optional[dict]:
    """
    Convert a Sigma rule YAML to an Elasticsearch bool query DSL.
    Handles common detection fields: keywords, fieldname: value,
    condition: selection, NOT filters.
    """
    try:
        rule = yaml.safe_load(sigma_yaml)
        detection = rule.get("detection", {})

        must_clauses = []
        must_not_clauses = []

        condition = detection.get("condition", "selection")

        for key, val in detection.items():
            if key == "condition":
                continue

            if isinstance(val, dict):
                for field, pattern in val.items():
                    # Handle field|modifier style (e.g. process.args|contains)
                    actual_field = field.split("|")[0] if "|" in field else field
                    modifier = field.split("|")[1] if "|" in field else None

                    if isinstance(pattern, list):
                        clauses = []
                        for p in pattern:
                            if modifier == "contains":
                                clauses.append({
                                    "bool": {
                                        "should": [
                                            {"match_phrase": {actual_field: str(p)}},
                                            {"wildcard": {actual_field: f"*{p}*"}},
                                        ],
                                        "minimum_should_match": 1,
                                    }
                                })
                            elif modifier == "re":
                                clauses.append({"regexp": {actual_field: p}})
                            else:
                                clauses.append({"match": {actual_field: p}})
                        combined = {"bool": {"should": clauses, "minimum_should_match": 1}}
                        if key.startswith("filter"):
                            must_not_clauses.append(combined)
                        else:
                            must_clauses.append(combined)
                    else:
                        if modifier == "contains":
                            clause = {
                                "bool": {
                                    "should": [
                                        {"match_phrase": {actual_field: str(pattern)}},
                                        {"wildcard": {actual_field: f"*{pattern}*"}},
                                    ],
                                    "minimum_should_match": 1,
                                }
                            }
                        elif modifier == "re":
                            clause = {"regexp": {actual_field: pattern}}
                        else:
                            clause = {"match": {actual_field: pattern}}

                        if key.startswith("filter"):
                            must_not_clauses.append(clause)
                        else:
                            must_clauses.append(clause)

            elif isinstance(val, list):
                # keywords list
                keyword_clauses = [{"multi_match": {"query": kw, "fields": ["*"]}} for kw in val]
                must_clauses.append({"bool": {"should": keyword_clauses, "minimum_should_match": 1}})

        query: dict = {"bool": {}}
        if must_clauses:
            query["bool"]["must"] = must_clauses
        if must_not_clauses:
            query["bool"]["must_not"] = must_not_clauses
        if not must_clauses and not must_not_clauses:
            query = {"match_all": {}}

        return query
    except Exception:
        return None


def extract_mitre_from_sigma(sigma_yaml: str) -> list[str]:
    """Extract MITRE technique IDs from Sigma rule tags."""
    try:
        rule = yaml.safe_load(sigma_yaml)
        tags = rule.get("tags", [])
        techniques = []
        for tag in tags:
            # e.g. attack.t1059.001 -> T1059.001
            if tag.lower().startswith("attack.t"):
                tech = tag[7:].upper()  # strip "attack."
                techniques.append(tech)
        return techniques
    except Exception:
        return []
