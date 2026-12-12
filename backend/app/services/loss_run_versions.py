from math import isfinite

from app.models.loss_run_version import LossRunVersion
from app.services.underwriting_intelligence import clean, claim_key, compare_renewal_claims


AMOUNTS = ("paid_amount", "reserve_amount", "total_incurred")
CLAIM_DETAILS = ("line_of_business", "date_of_loss", "date_reported", "date_closed")
POLICY_DETAILS = ("effective_date", "expiration_date", "limits", "deductible", "retention")
POLICY_FIELDS = ("coverage", *POLICY_DETAILS)


def _policy_scope(claims, policies=()):
    scope = {claim["policy_number"].upper(): set() for claim in claims}
    for policy in policies:
        if not isinstance(policy, dict):
            continue
        number = clean(policy.get("policy_number")).upper()
        if not number:
            continue
        coverage = clean(policy.get("coverage") or policy.get("line_of_business"))
        scope.setdefault(number, set()).add((coverage, *(clean(policy.get(field)) for field in POLICY_DETAILS)))
    return scope


def compare_loss_run_versions(current, prior):
    current_data, prior_data = current.claims, prior.claims
    current_rows = current_data.get("rows", []) if isinstance(current_data, dict) else current_data
    prior_rows = prior_data.get("rows", []) if isinstance(prior_data, dict) else prior_data
    current_scope = _policy_scope(current_rows, current_data.get("policies", []) if isinstance(current_data, dict) else [])
    prior_scope = _policy_scope(prior_rows, prior_data.get("policies", []) if isinstance(prior_data, dict) else [])
    scope_changed = current_scope.keys() != prior_scope.keys()
    policy_changes = []
    for number in sorted(current_scope.keys() & prior_scope.keys()):
        before, after = prior_scope[number], current_scope[number]
        if before and after and before != after:
            policy_changes.append({
                "policy_number": number,
                "before": [dict(zip(POLICY_FIELDS, values)) for values in sorted(before)],
                "after": [dict(zip(POLICY_FIELDS, values)) for values in sorted(after)],
            })
    result = compare_renewal_claims(current_rows, prior_rows, extra_text_fields=CLAIM_DETAILS)
    scope_warning = scope_changed or bool(policy_changes) or any(
        "line_of_business" in claim["changes"] for claim in result["changed_claims"]
    )
    if scope_warning:
        result.update(deltas=None, direction=None)
    return {
        **result,
        "currency": current.currency,
        "policy_scope_changed": scope_warning,
        "current_only_policies": sorted(current_scope.keys() - prior_scope.keys()),
        "prior_only_policies": sorted(prior_scope.keys() - current_scope.keys()),
        "policy_changes": policy_changes,
        "valuation_date_change": (
            {"before": prior.valuation_date, "after": current.valuation_date}
            if prior.valuation_date != current.valuation_date else None
        ),
        "coverage_history_available": isinstance(current_data, dict) and isinstance(prior_data, dict),
    }


def record_loss_run_version(db, profile, filenames, profile_data, claims):
    if profile is None or not claims:
        return

    # Retain the source upload's parsed values, independent of database deduplication.
    # Skip snapshots whose rows cannot be matched unambiguously across uploads.
    rows = []
    keys = set()
    for claim in claims:
        claim_number = clean(claim.get("claim_number"))
        policy_number = clean(claim.get("policy_number"))
        key = claim_key(claim)
        if not claim_number or not policy_number or key in keys:
            return
        keys.add(key)
        row = {
            "claim_number": claim_number,
            "policy_number": policy_number,
            "status": clean(claim.get("status")),
            **{field: clean(claim.get(field)) for field in CLAIM_DETAILS},
        }
        for field in AMOUNTS:
            value = claim.get(field)
            try:
                amount = float(str(value).strip().replace("$", "").replace(",", ""))
            except ValueError:
                return
            if not isfinite(amount):
                return
            row[field] = amount
        rows.append(row)

    scope = _policy_scope(rows, profile_data.get("policies") or [])
    policies = [
        {"policy_number": number, **dict(zip(POLICY_FIELDS, values))}
        for number, terms in sorted(scope.items())
        for values in sorted(terms)
    ]
    db.add(LossRunVersion(
        profile_id=profile.id,
        organization_id=profile.organization_id,
        label=", ".join(filenames)[:500],
        valuation_date=clean(profile_data.get("evaluation_date")) or None,
        currency=clean(profile_data.get("currency") or profile_data.get("market_currency")).upper() or None,
        claims={"rows": rows, "policies": policies},
    ))
