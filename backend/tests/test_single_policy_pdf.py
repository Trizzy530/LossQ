import unittest
from tempfile import TemporaryDirectory
from pathlib import Path

from reportlab.pdfgen import canvas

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


class SinglePolicyPDFTests(unittest.TestCase):
    def test_pdf_entry_point_and_reordered_columns(self):
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "property.pdf"
            pdf = canvas.Canvas(str(path))
            text = pdf.beginText(25, 750)
            text.setFont("Courier", 7)
            for line in (PROFILE + TABLE).splitlines():
                text.textLine(line)
            pdf.drawText(text)
            pdf.save()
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
