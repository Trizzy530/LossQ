import json
import re
from decimal import Decimal


COUNT_FIELDS = {
    "employee_count", "physician_count", "vehicle_count", "driver_count",
    "square_footage", "location_count", "unit_count",
}
EXPOSURE_FIELDS = COUNT_FIELDS | {
    "current_premium", "expiring_premium", "target_renewal_premium", "payroll",
    "experience_mod", "revenue", "receipts", "liquor_sales", "property_tiv",
    "building_value", "contents_value", "deductible", "retention",
    "cargo_limit", "umbrella_limit", "exposure_change_percent",
    "cyber_revenue", "professional_revenue",
}
EXPOSURE_ALIASES = {
    "revenue": ("revenue_sales", "sales", "annual_revenue", "gross_sales"),
    "receipts": ("gross_receipts",),
    "payroll": ("annual_payroll", "total_payroll", "estimated_payroll"),
    "employee_count": ("employees", "number_of_employees"),
    "physician_count": ("physicians",),
    "vehicle_count": ("vehicles", "power_units", "number_of_vehicles"),
    "driver_count": ("drivers", "number_of_drivers"),
    "location_count": ("locations", "number_of_locations"),
    "unit_count": ("units",),
    "square_footage": ("sqft",),
    "experience_mod": ("mod", "experience_modifier", "experience_modification", "e_mod"),
    "current_premium": ("current_total_premium",),
    "property_tiv": ("tiv", "total_insured_value"),
    "liquor_sales": ("alcohol_sales",),
    "retention": ("sir", "retention_sir"),
    "umbrella_limit": ("excess_limit", "umbrella_excess_limit"),
}
EFFECTIVE_ALIASES = {
    "experience_mod": "mod",
    "revenue": "sales",
    "property_tiv": "tiv",
    "liquor_sales": "alcohol_sales",
}


def exposure_key(label):
    return re.sub(r"[^a-z0-9]", "", str(label).lower())


EXPOSURE_LABELS = {
    exposure_key(label): field
    for field in EXPOSURE_FIELDS
    for label in (field, *EXPOSURE_ALIASES.get(field, ()))
}


def normalize_exposure_value(field, raw_value):
    value = str(raw_value).strip()
    if field in COUNT_FIELDS or field == "experience_mod":
        pattern = r"(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?"
    elif field == "exposure_change_percent":
        pattern = r"[+-]?[0-9]+(?:\.[0-9]+)?\s*%?"
    else:
        pattern = r"(?:(?:USD|CAD|US\$|CA\$|C\$)\s*)?\$?\s*(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?"
    if not re.fullmatch(pattern, value, re.I):
        return ""
    number = Decimal(re.sub(r"[^0-9.+-]", "", value))
    if field in COUNT_FIELDS and number != number.to_integral_value():
        return ""
    canonical = format(number, "f")
    return canonical.rstrip("0").rstrip(".") if "." in canonical else canonical


def normalize_extracted_exposures(profile):
    """Prefer the parser's final account totals and use its exposure maps as fallback."""
    validation = exposure_validation(profile.get("validation"))
    nested_sources = [
        source.get(key) for source in (profile, validation)
        for key in ("exposure_inputs", "exposureInputs", "exposures")
    ]
    candidates = {}
    for source in (profile, *nested_sources):
        if not isinstance(source, dict):
            continue
        for label, raw_value in source.items():
            field = EXPOSURE_LABELS.get(exposure_key(label))
            if field and (value := normalize_exposure_value(field, raw_value)):
                candidates.setdefault(field, set()).add(value)

    extracted = {}
    for field in EXPOSURE_FIELDS:
        for key in (field, *EXPOSURE_ALIASES.get(field, ())):
            if value := normalize_exposure_value(field, profile.get(key)):
                extracted[field] = value
                break
        else:
            values = candidates.get(field, set())
            if len(values) == 1:
                extracted[field] = next(iter(values))
    return extracted


def exposure_validation(value):
    try:
        data = json.loads(value) if isinstance(value, str) else value
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def merge_exposure_values(validation, stored_validation, *, extracted_values=None, overrides=None):
    """Keep source values and manual edits independent within the profile metadata."""
    effective = {}
    for key in ("pdf_exposure_values", "extracted_exposure_values", "exposure_overrides"):
        validation.pop(key, None)
    previous_values = stored_validation.get("extracted_exposure_values")
    legacy_pdf = stored_validation.get("pdf_exposure_values")
    stored_manual = stored_validation.get("exposure_overrides")
    manual = {
        field: stored_manual[field] for field in EXPOSURE_FIELDS if field in stored_manual
    } if isinstance(stored_manual, dict) else {}

    if extracted_values is not None:
        extracted = {field: extracted_values.get(field, "") for field in EXPOSURE_FIELDS}
        validation["extracted_exposure_values"] = extracted
        effective.update(extracted)
    elif isinstance(previous_values, dict):
        validation["extracted_exposure_values"] = previous_values
        effective.update({field: previous_values.get(field, "") for field in EXPOSURE_FIELDS})
    elif isinstance(legacy_pdf, dict):
        validation["pdf_exposure_values"] = legacy_pdf
        effective.update({field: legacy_pdf.get(field, "") for field in ("payroll", "employee_count", "experience_mod", "current_premium")})

    if overrides:
        for field in EXPOSURE_FIELDS:
            if field not in overrides:
                continue
            if overrides[field] is None:
                manual.pop(field, None)
            else:
                manual[field] = overrides[field].strip()

    if manual or "exposure_overrides" in stored_validation:
        validation["exposure_overrides"] = manual
    effective.update(manual)
    for field, alias in EFFECTIVE_ALIASES.items():
        if field in effective:
            effective[alias] = effective[field]
    return effective
