import os
import unittest
from io import BytesIO
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from reportlab.pdfgen import canvas
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

os.environ.setdefault("SECRET_KEY", "test-only-lossq-secret")

from app.auth_utils import get_current_user
from app.database import Base
from app.models.claim import Claim
from app.models.organization import Organization
from app.routes import account_profile, loss_intelligence, upload
from app.services.document_intelligence.claim_table_parser import extract_claim_number
from app.services.reconciled_pdf import StructuredPDFError, parse_reconciled_pdf
from app.services.single_policy_pdf import parse_single_policy_layout


PROFILE = """Named Insured: Example Warehouse Ltd.
Account Number: ACCOUNT-9711 | Writing Carrier: Example Mutual
Policy Number: POLICY-5550 | Line of Business: Property | Province: ON
Currency: CAD | Effective Date: 01/02/2025 | Expiration Date: 01/02/2026
"""
TABLE = """Status    Claim No.    Loss Date    Incurred    Paid    Reserves
Closed    ZY-76543     23/05/2025   $42.25      $42.25  $0.00
Description: Pipe damage.
Report Totals | Claim Count: 1 | Paid: $42.25 | Reserve: $0.00 | Total Incurred: $42.25
"""
BLOCK = """Claim Number: 2025-7411 | Status: Closed
Date of Loss: 23/05/2025 | Date Closed: 24/05/2025
Paid: $0.00 Reserve: $0.00 Total Incurred: $0.00
Description: Notification only.
Report Totals
Paid: $0.00 Reserve: $0.00 Total Incurred: $0.00
"""

TWO_POLICY_ROWS = """Claim Number    Policy Number    Status    Loss Date     Paid     Reserve    Incurred
ZY-76543        POLICY-5550      Closed    23/05/2025    $42.25   $0.00      $42.25
Claim Number: ZY-76544 | Policy Number: POLICY-7770 | Status: Open
Date of Loss: 24/05/2025
Paid: $0.00 Reserve: $10.00 Total Incurred: $10.00
Report Totals | Claims: 2 | Paid: $42.25 | Reserve: $10.00 | Total Incurred: $52.25
"""


def make_pdf(text):
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer)
    lines = pdf.beginText(25, 750)
    lines.setFont("Courier", 7)
    for line in text.splitlines():
        lines.textLine(line)
    pdf.drawText(lines)
    pdf.save()
    return buffer.getvalue()


class SinglePolicyPDFTests(unittest.TestCase):
    def test_pdf_entry_point_and_reordered_columns(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "property.pdf"
            path.write_bytes(make_pdf(PROFILE + TABLE))
            claims, profile = parse_reconciled_pdf(path)

        self.assertEqual(profile["policy_numbers"], ["POLICY-5550"])
        self.assertEqual(profile["effective_date"], "2025-02-01")
        self.assertEqual(profile["state"], "ON")
        self.assertEqual(claims[0]["claim_number"], "ZY-76543")
        self.assertEqual(claims[0]["date_of_loss"], "2025-05-23")
        self.assertEqual(claims[0]["total_incurred"], 42.25)
        self.assertEqual(claims[0]["description"], "Pipe damage.")

    def test_ocr_labels_keep_closed_zero_dollar_claim_and_warn_on_unreadable_date(self):
        text = (PROFILE + BLOCK).replace("Account Number", "AccountNum ber")
        text = text.replace("Claim Number", "Clam Num ber").replace("23/05/2025", "23M5/2025")
        claims, profile = parse_single_policy_layout(text, ocr=True)
        self.assertEqual(claims[0]["claim_number"], "2025-7411")
        self.assertEqual(claims[0]["status"], "Closed")
        self.assertEqual(claims[0]["total_incurred"], 0)
        self.assertIsNone(claims[0]["date_of_loss"])
        self.assertTrue(profile["validation"]["extraction_warnings"])

    def test_mismatched_totals_rejected(self):
        text = PROFILE + TABLE.replace("Total Incurred: $42.25", "Total Incurred: $43.25")
        with self.assertRaises(StructuredPDFError):
            parse_single_policy_layout(text)

    def test_incorrect_claim_count_rejected_even_for_zero_amounts(self):
        text = PROFILE + BLOCK.replace("Report Totals", "Report Totals | Claims: 2")
        with self.assertRaises(StructuredPDFError):
            parse_single_policy_layout(text)

    def test_unlabeled_status_after_labeled_claim_id(self):
        self.assertEqual(extract_claim_number("Claim Number: WC-82901 Open"), "WC-82901")
        self.assertEqual(extract_claim_number("Claim Number: WC-82901 Status: Open"), "WC-82901")


class PDFPolicyAssignmentUploadTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        self.addCleanup(engine.dispose)
        self.session = sessionmaker(bind=engine)
        Base.metadata.create_all(bind=engine)
        with self.session.begin() as db:
            db.add(Organization(id=1, name="Test Brokerage"))
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        upload_dir = patch.object(upload, "UPLOAD_DIR", folder.name)
        upload_dir.start()
        self.addCleanup(upload_dir.stop)
        app = FastAPI()
        app.include_router(upload.router)
        app.include_router(account_profile.router)
        app.include_router(loss_intelligence.router)

        def test_db():
            with self.session() as db:
                yield db

        app.dependency_overrides[upload.get_db] = test_db
        app.dependency_overrides[loss_intelligence.get_db] = test_db
        self.organization_id = 1
        app.dependency_overrides[get_current_user] = lambda: {
            "user_id": 1, "organization_id": self.organization_id, "role": "owner", "email": "owner@example.com",
        }
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_two_explicit_policies_are_persisted_on_their_claims(self):
        response = self.client.post("/upload/loss-run", files={
            "file": ("two-policies.pdf", make_pdf(PROFILE + TWO_POLICY_ROWS), "application/pdf"),
        })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["profile"]["policy_numbers"], ["POLICY-5550", "POLICY-7770"])
        with self.session() as db:
            saved = {row.claim_number: row.policy_number for row in db.query(Claim).all()}
        self.assertEqual(saved, {"ZY-76543": "POLICY-5550", "ZY-76544": "POLICY-7770"})

    def test_verified_upload_refreshes_exposures_without_replacing_manual_values(self):
        def upload_with_exposures(vehicle_count):
            exposures = f"Vehicle Count: {vehicle_count}\nDriver Count: 9\nCurrent Premium: $12,500\n"
            response = self.client.post("/upload/loss-run", files={
                "file": ("exposures.pdf", make_pdf(PROFILE + exposures + TABLE), "application/pdf"),
            })
            self.assertEqual(response.status_code, 200, response.text)
            self.assertTrue(response.json()["validation"]["structured_reconciled"])
            return response.json()["profile"]

        profile = upload_with_exposures(8)
        self.assertEqual((profile["vehicle_count"], profile["driver_count"], profile["current_premium"]), ("8", "9", "12500"))
        self.assertEqual(profile["payroll"], "")
        with patch.object(account_profile, "SessionLocal", self.session):
            response = self.client.put("/account-profile/", json={
                **profile, "exposure_override_updates": {"vehicle_count": "10"},
            })
            self.assertEqual(response.status_code, 200, response.text)
            updated = upload_with_exposures(11)
            self.assertEqual(updated["id"], profile["id"])
            self.assertEqual(updated["vehicle_count"], "10")
            self.assertEqual(updated["validation"]["extracted_exposure_values"]["vehicle_count"], "11")
            reload = self.client.get("/account-profile/policy/POLICY-5550")
            self.assertEqual(reload.status_code, 200, reload.text)
            self.assertEqual(reload.json()["vehicle_count"], "10")

    def test_revised_upload_can_be_compared_to_original_within_its_organization(self):
        for filename, table in [
            ("prior.pdf", TABLE),
            ("current.pdf", TABLE.replace("$42.25", "$52.25")),
        ]:
            response = self.client.post("/upload/loss-run", files={
                "file": (filename, make_pdf(PROFILE + table), "application/pdf"),
            })
            self.assertEqual(response.status_code, 200, response.text)

        profile_id = response.json()["account_profile_id"]
        base = f"/loss-intelligence/accounts/{profile_id}"
        response = self.client.get(f"{base}/loss-run-versions")
        self.assertEqual(response.status_code, 200, response.text)
        current, prior = response.json()
        self.assertEqual((current["label"], prior["label"]), ("current.pdf", "prior.pdf"))
        params = {"current_id": current["id"], "prior_id": prior["id"]}
        response = self.client.get(f"{base}/loss-run-comparison", params=params)
        self.assertEqual(response.status_code, 200, response.text)
        comparison = response.json()
        self.assertEqual(comparison["currency"], "CAD")
        self.assertEqual(comparison["deltas"]["total_incurred"], 10)
        self.assertEqual(comparison["changed_claims"][0]["changes"]["paid_amount"], {
            "before": 42.25, "after": 52.25,
        })

        self.organization_id = 2
        self.assertEqual(self.client.get(f"{base}/loss-run-versions").status_code, 404)
        self.assertEqual(self.client.get(f"{base}/loss-run-comparison", params=params).status_code, 404)

    def test_same_pdf_filename_flags_coverage_changes_and_keeps_omitted_claims(self):
        revised_profile = PROFILE.replace("Property", "General Liability")
        revised_rows = TWO_POLICY_ROWS.replace("ZY-76543", "ZY-76549")
        for content in (PROFILE + TABLE, revised_profile + revised_rows):
            response = self.client.post("/upload/loss-run", files={
                "file": ("warehouse-loss-run.pdf", make_pdf(content), "application/pdf"),
            })
            self.assertEqual(response.status_code, 200, response.text)

        base = f"/loss-intelligence/accounts/{response.json()['account_profile_id']}"
        versions = self.client.get(f"{base}/loss-run-versions").json()
        current, prior = versions
        response = self.client.get(f"{base}/loss-run-comparison", params={
            "current_id": current["id"], "prior_id": prior["id"],
        })
        self.assertEqual(response.status_code, 200, response.text)
        comparison = response.json()
        self.assertTrue(comparison["policy_scope_changed"])
        self.assertIsNone(comparison["deltas"])
        self.assertEqual(comparison["current_only_policies"], ["POLICY-7770"])
        self.assertEqual(comparison["policy_changes"][0]["before"][0]["coverage"], "Property")
        self.assertEqual(comparison["policy_changes"][0]["after"][0]["coverage"], "General Liability")
        self.assertEqual([row["claim_number"] for row in comparison["removed_claims"]], ["ZY-76543"])
        self.assertEqual({row["claim_number"] for row in comparison["new_claims"]}, {"ZY-76549", "ZY-76544"})
        with self.session() as db:
            original = db.query(Claim).filter_by(claim_number="ZY-76543").one()
            self.assertFalse(original.is_deleted)

    def test_ambiguous_policy_change_does_not_save_claims(self):
        text = TWO_POLICY_ROWS.replace(
            "Claim Number: ZY-76544 | Policy Number: POLICY-7770 | Status: Open",
            "Policy Number: POLICY-7770\nClaim Number: ZY-76544 | Status: Open",
        )
        response = self.client.post("/upload/loss-run", files={
            "file": ("ambiguous-policies.pdf", make_pdf(PROFILE + text), "application/pdf"),
        })
        self.assertEqual(response.status_code, 422, response.text)
        self.assertIn("ambiguous policy", response.json()["detail"])
        with self.session() as db:
            self.assertEqual(db.query(Claim).count(), 0)
