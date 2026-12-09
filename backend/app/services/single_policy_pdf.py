"""Read claim blocks and tables with a default policy and explicit row overrides."""
import re
from datetime import datetime
from decimal import Decimal
from difflib import get_close_matches

from .reconciled_pdf import _amount, _cells, _identifier, _key, _require, StructuredPDFError


ALIASES = {
    "insured": ("Named Insured", "Insured Name"),
    "account": ("Account Number", "Account No."),
    "carrier": ("Writing Carrier", "Carrier"),
    "policy": ("Policy Number", "Policy No."),
    "coverage": ("Line of Business", "Coverage", "LOB"),
    "region": ("Jurisdiction", "State", "Province"),
    "currency": ("Currency",),
    "effective": ("Effective Date", "Policy Effective"),
    "expiration": ("Expiration Date", "Policy Expiration"),
    "evaluation": ("Evaluation Date", "Valuation Date", "As Of Date"),
    "claim": ("Claim Number", "Claim No.", "Claim #", "Claim ID"),
    "status": ("Status", "Claim Status"),
    "loss": ("Date of Loss", "Loss Date"),
    "reported": ("Date Reported", "Reported Date", "Reported"),
    "closed": ("Date Closed", "Closed Date", "Closed"),
    "paid": ("Paid", "Total Paid", "Paid Amount"),
    "reserve": ("Reserve", "Reserves", "Outstanding Reserve"),
    "incurred": ("Total Incurred", "Incurred"),
    "description": ("Description", "Loss Description"),
    "litigation": ("Litigation",),
    "count": ("Claims", "Claim Count"),
}
KEYS = {_key(alias): field for field, aliases in ALIASES.items() for alias in aliases}
LABEL = re.compile(
    r"(?<!\w)(" + "|".join(
        re.escape(alias).replace(r"\ ", r"\s*")
        for alias in sorted((a for aliases in ALIASES.values() for a in aliases), key=len, reverse=True)
    ) + r")\s*:", re.I,
)
TOTAL = re.compile(r"^\s*(?:report\s*totals?|grand\s*totals?)\b\s*[:|]?", re.I)
AMOUNTS = ("paid", "reserve", "incurred")


def _fields(line, ocr, allowed=None):
    for part in line.split("|"):
        if ocr and ":" in part:
            name, value = part.split(":", 1)
            key = _key(name)
            if key not in KEYS:
                options = (alias for alias, field in KEYS.items() if allowed is None or field in allowed)
                matches = get_close_matches(key, options, n=3, cutoff=.78)
                fields = {KEYS[match] for match in matches}
                if len(fields) == 1:
                    key = matches[0]
            if key in KEYS:
                part = ALIASES[KEYS[key]][0] + ":" + value
        matches = list(LABEL.finditer(part))
        for i, match in enumerate(matches):
            field = KEYS[_key(match[1])]
            if field == "description" and allowed is None:
                yield field, part[match.end():].strip()
                break
            end = matches[i + 1].start() if i + 1 < len(matches) else len(part)
            value = part[match.end():end].strip(" \t_")
            if allowed is None or field in allowed:
                yield field, value


def _date(value, currency, ocr, warnings, label):
    if not value or value in {"-", "—", "N/A"}:
        return None
    local = "%d/%m/%Y" if currency == "CAD" else "%m/%d/%Y"
    for fmt in ("%Y-%m-%d", local):
        try:
            parsed = datetime.strptime(value, fmt)
        except ValueError:
            continue
        if not ocr or parsed.strftime(fmt) == value:
            return parsed.date().isoformat()
    if ocr:
        warnings.append(f"Could not verify OCR date for {label}.")
        return None
    raise StructuredPDFError(f"Invalid date for {label}.")


def _id(value, ocr, *, policy=False):
    if ocr:
        value = re.sub(r"\s*-\s*", "-", value)
        value = re.sub(r"\s+", "-" if policy else "", value)
    return value.upper()


def _financials(fields, ocr):
    values = [fields.get(k, "") for k in AMOUNTS]
    if ocr:
        # Spaces may be read in place of thousands separators.
        values = [re.sub(r"(?<=\d)\s+(?=\d{3}(?:\.|$))", ",", v) for v in values]
    return tuple(_amount(v) for v in values)


def parse_single_policy_layout(text, *, ocr=False):
    profile_fields = {}
    header_policies = set()
    rows = []
    totals = {}
    columns = None
    current = None
    in_totals = False
    claims_after_totals = False
    conflicting_policy_fields = False
    required = {"claim", "status", "loss", *AMOUNTS}
    for line in text.splitlines():
        if not line.strip():
            continue
        total = TOTAL.match(line)
        if total:
            in_totals = True
            line = line[total.end():]
        labeled_fields = list(_fields(line, ocr))
        fields = dict(labeled_fields)
        line_policies = {_id(value, ocr, policy=True) for field, value in labeled_fields if field == "policy"}
        if "claim" in fields:
            conflicting_policy_fields |= len(line_policies) > 1
        else:
            header_policies.update(line_policies)
        cells = _cells(line)
        header = tuple(KEYS.get(_key(cell)) for cell in cells)
        recognized = [field for field in header if field is not None]
        if required.issubset(header) and len(set(recognized)) == len(recognized):
            columns = header
            continue
        table_row = columns and len(cells) > columns.index("claim") and _identifier(cells[columns.index("claim")])
        if in_totals:
            claims_after_totals |= "claim" in fields or bool(table_row)
            totals.update(_fields(line, ocr, {"count", *AMOUNTS}))
        elif "claim" in fields:
            current = fields
            rows.append(current)
        elif table_row:
            if len(cells) == len(columns):
                current = dict(zip(columns, cells))
                rows.append(current)
            else:
                rows.append({})
                current = None
        elif current is not None:
            current.update({key: value for key, value in fields.items() if key != "policy"})
        elif not rows:
            profile_fields.update(fields)

    currency = profile_fields.get("currency", "").upper()
    if not rows or not in_totals or currency not in {"USD", "CAD"}:
        return None
    _require(len(header_policies) <= 1 and not claims_after_totals and not conflicting_policy_fields,
             "The PDF has ambiguous policy assignments or claims after the report totals. Review before uploading.")
    if not all(profile_fields.get(k) for k in ("policy", "account", "insured", "carrier", "coverage")):
        return None

    policy = _id(profile_fields["policy"], ocr, policy=True)
    account = _id(profile_fields["account"], ocr, policy=True)
    _require(_identifier(policy) and _identifier(account) and policy != account, "Invalid policy or account identifier.")
    coverage = profile_fields["coverage"]
    warnings = []
    claims = {}
    policies = {policy: {"line_of_business": coverage, "claim_count": 0, "total_incurred": Decimal(0)}}
    for row in rows:
        claim_policy = _id(row["policy"], ocr, policy=True) if "policy" in row else policy
        _require(_identifier(claim_policy) and claim_policy != account, "Invalid or missing claim policy identifier.")
        number = _id(row.get("claim", ""), ocr)
        key = (number, claim_policy)
        _require(_identifier(number) and key not in claims and number not in {policy, account, claim_policy},
                 "Invalid or duplicate claim identifier.")
        status = row.get("status", "").lower()
        if ocr and status not in {"open", "closed"}:
            status = next(iter(get_close_matches(status, ("open", "closed"), n=1, cutoff=.8)), "")
        _require(status in {"open", "closed"}, "Unrecognized claim status.")
        paid, reserve, incurred = _financials(row, ocr)
        _require(paid + reserve == incurred, "Claim financial amounts do not reconcile.")
        dates = {f"date_{'of_loss' if key == 'loss' else key}": _date(row.get(key), currency, ocr, warnings, f"{number} {key}")
                 for key in ("loss", "reported", "closed")}
        if ocr and not row.get("loss"):
            warnings.append(f"Could not verify OCR date for {number} loss.")
        elif not ocr:
            _require(dates["date_of_loss"] is not None, "Claim date of loss is missing.")
        claim_coverage = row.get("coverage") or (coverage if claim_policy == policy else "")
        policy_summary = policies.setdefault(claim_policy, {
            "line_of_business": claim_coverage, "claim_count": 0, "total_incurred": Decimal(0),
        })
        policy_summary["claim_count"] += 1
        policy_summary["total_incurred"] += incurred
        claims[key] = {
            "claim_number": number, "policy_number": claim_policy, "status": status.title(),
            "line_of_business": claim_coverage, "claim_type": claim_coverage, **dates,
            "paid_amount": float(paid), "reserve_amount": float(reserve), "total_incurred": float(incurred),
            "description": row.get("description", ""), "litigation": row.get("litigation", "").lower() == "yes",
        }
    reported = _financials(totals, ocr)
    calculated = tuple(sum((Decimal(str(claim[k])) for claim in claims.values()), Decimal(0))
                       for k in ("paid_amount", "reserve_amount", "total_incurred"))
    _require(calculated == reported, "Extracted claims do not match report totals.")
    if "count" in totals:
        _require(totals["count"].isdigit() and int(totals["count"]) == len(claims), "Claim count does not match report total.")

    state = re.match(r"^[A-Za-z]{2}\b", profile_fields.get("region", ""))
    dates = {f"{key}_date": _date(profile_fields.get(key), currency, ocr, warnings, key)
             for key in ("effective", "expiration", "evaluation")}
    insured = profile_fields["insured"]
    carrier = profile_fields["carrier"]
    policy_rows = [
        dict(summary, policy_number=number, coverage=summary["line_of_business"], carrier_name=carrier,
             total_incurred=float(summary["total_incurred"]), **(dates if number == policy else {}))
        for number, summary in policies.items()
    ]
    profile = dict(
        business_name=insured, insured_name=insured, named_insured=insured,
        carrier=carrier, carrier_name=carrier, writing_carrier=carrier,
        account_number=account, customer_number=account, policy_number=policy, main_policy=policy,
        policy_numbers=list(policies), policies=policy_rows, state=state[0].upper() if state else "",
        country="Canada" if currency == "CAD" else "United States", currency=currency, **dates,
        validation={
            "structured_reconciled": True, "structured_pdf_reconciled": True,
            "claim_count": len(claims), "policy_count": len(policies), "ocr_used": ocr,
            "extraction_warnings": warnings,
            "reported_totals": dict(zip(("reported_total_paid", "reported_total_reserve", "reported_total_incurred"), map(float, reported))),
            "calculated_total_incurred": float(calculated[2]),
        },
    )
    return list(claims.values()), profile
