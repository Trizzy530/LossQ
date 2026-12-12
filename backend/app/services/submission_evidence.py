from collections import defaultdict
from datetime import date, datetime, timezone
from decimal import Decimal


def _read_date(value, date_format):
    if not value:
        return None
    raw = str(value).strip()
    formats = ["%Y-%m-%d", "%Y/%m/%d"]
    if date_format == "DD/MM/YYYY":
        formats.append("%d/%m/%Y")
    elif date_format == "MM/DD/YYYY":
        formats.append("%m/%d/%Y")
    for pattern in formats:
        try:
            return datetime.strptime(raw, pattern).date()
        except ValueError:
            continue
    return None


def build_submission_evidence(profile, claims, *, today=None):
    today = today or datetime.now(timezone.utc).date()
    validation = profile.get("validation") or {}
    market = validation.get("market_context") or {} if isinstance(validation, dict) else {}
    date_format = market.get("date_format") if isinstance(market, dict) else None
    valuation = _read_date(profile.get("evaluation_date"), date_format)
    periods = []
    by_line = defaultdict(set)
    for policy in profile.get("policies") or []:
        if not isinstance(policy, dict):
            continue
        start = _read_date(policy.get("effective_date"), date_format)
        end = _read_date(policy.get("expiration_date"), date_format)
        line = str(policy.get("line_of_business") or policy.get("coverage") or "").strip()
        valid = bool(start and end and start < end)
        periods.append({
            "policy_number": policy.get("policy_number"),
            "line": line,
            "start": start,
            "end": end,
            "valid": valid,
        })
        if valid and line:
            by_line[line.upper()].add((start, end))

    gaps = []
    for line, terms in sorted(by_line.items()):
        covered_until = date.min
        for start, end in sorted(terms):
            if covered_until != date.min and start > covered_until:
                gaps.append({"line": line, "start": covered_until, "end": start})
            covered_until = max(covered_until, end)

    mismatches = []
    for claim in claims:
        if getattr(claim, "is_deleted", False):
            continue
        amounts = (claim.paid_amount, claim.reserve_amount, claim.total_incurred)
        if any(value is None for value in amounts):
            continue
        paid, reserved, incurred = map(lambda value: Decimal(str(value)), amounts)
        if all(value.is_finite() for value in (paid, reserved, incurred)) and abs(paid + reserved - incurred) > Decimal("0.01"):
            mismatches.append({
                "claim_number": claim.claim_number,
                "policy_number": claim.policy_number,
                "paid": paid,
                "reserved": reserved,
                "incurred": incurred,
            })

    return {
        "valuation_date": valuation,
        "valuation_age_days": (today - valuation).days if valuation else None,
        "policy_periods": periods,
        "policy_schedule_gaps": gaps,
        "claim_total_mismatches": mismatches,
    }
