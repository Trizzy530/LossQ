from datetime import date
from types import SimpleNamespace

from app.services.submission_evidence import build_submission_evidence


def test_submission_evidence_merges_overlaps_and_flags_same_line_gap():
    def term(start, end, line="WC"):
        return {"line_of_business": line, "effective_date": start, "expiration_date": end}

    profile = {
        "evaluation_date": "2026-10-01",
        "policies": [
            term("2022-01-01", "2023-01-01"),
            term("2022-06-01", "2023-06-01"),
            term("2024-01-01", "2025-01-01"),
            term("2023-06-01", "2024-01-01", "GL"),
        ],
    }
    evidence = build_submission_evidence(profile, [], today=date(2026, 12, 1))

    assert evidence["valuation_age_days"] == 61
    assert evidence["policy_schedule_gaps"] == [
        {"line": "WC", "start": date(2023, 6, 1), "end": date(2024, 1, 1)}
    ]


def test_submission_evidence_compares_recorded_totals_without_inference():
    def claim(number, total, deleted=False):
        return SimpleNamespace(
            claim_number=number,
            policy_number="P1",
            paid_amount=0.1,
            reserve_amount=0.2,
            total_incurred=total,
            is_deleted=deleted,
        )

    evidence = build_submission_evidence(
        {"evaluation_date": "01/02/2026"},
        [claim("matches", 0.3), claim("review", 1), claim("missing", None), claim("deleted", 1, True)],
    )

    assert evidence["valuation_date"] is None
    assert [row["claim_number"] for row in evidence["claim_total_mismatches"]] == ["review"]
