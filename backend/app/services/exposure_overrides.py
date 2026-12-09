import json


EXPOSURE_FIELDS = ("payroll", "employee_count", "experience_mod", "current_premium")


def exposure_validation(value):
    try:
        data = json.loads(value) if isinstance(value, str) else value
    except ValueError:
        return {}
    return data if isinstance(data, dict) else {}


def merge_exposure_values(validation, stored_validation, *, pdf_values=None, overrides=None):
    """Keep source values and manual edits independent within the profile metadata."""
    effective = {}
    for key in ("pdf_exposure_values", "exposure_overrides"):
        validation.pop(key, None)
        if isinstance(stored_validation.get(key), dict):
            validation[key] = dict(stored_validation[key])

    if pdf_values is not None:
        validation["pdf_exposure_values"] = pdf_values

    if overrides:
        manual = validation.setdefault("exposure_overrides", {})
        for field in EXPOSURE_FIELDS:
            if field not in overrides:
                continue
            if overrides[field] is None:
                manual.pop(field, None)
            else:
                manual[field] = overrides[field].strip()

    if "pdf_exposure_values" in validation:
        effective.update({field: validation["pdf_exposure_values"].get(field, "") for field in EXPOSURE_FIELDS})
    effective.update(validation.get("exposure_overrides", {}))
    if "experience_mod" in effective:
        effective["mod"] = effective["experience_mod"]
    return effective
