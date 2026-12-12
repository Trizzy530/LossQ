from math import isfinite

from app.models.loss_run_version import LossRunVersion
from app.services.underwriting_intelligence import clean, claim_key


AMOUNTS = ("paid_amount", "reserve_amount", "total_incurred")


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

    db.add(LossRunVersion(
        profile_id=profile.id,
        organization_id=profile.organization_id,
        label=", ".join(filenames)[:500],
        valuation_date=clean(profile_data.get("evaluation_date")) or None,
        currency=clean(profile_data.get("currency") or profile_data.get("market_currency")).upper() or None,
        claims=rows,
    ))
