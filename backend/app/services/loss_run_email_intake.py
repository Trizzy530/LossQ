"""Receive carrier PDFs through signed Resend webhooks."""
import base64
import binascii
import hashlib
import hmac
import os
import re
import time
from email.utils import parseaddr
from urllib.parse import urlsplit
from uuid import UUID

import httpx

MAX_PDF_BYTES = 10 * 1024 * 1024
MAX_EMAIL_BYTES = 25 * 1024 * 1024
MAX_ATTACHMENTS = 5


def signature_valid(body, headers, secret):
    try:
        timestamp = headers["svix-timestamp"]
        if abs(time.time() - int(timestamp)) > 300:
            return False
        key = base64.b64decode(secret.removeprefix("whsec_"), validate=True)
        message = f'{headers["svix-id"]}.{timestamp}.'.encode() + body
        expected = base64.b64encode(hmac.digest(key, message, "sha256")).decode()
        return any(hmac.compare_digest(part, f"v1,{expected}")
                   for part in headers["svix-signature"].split())
    except (KeyError, ValueError, binascii.Error):
        return False


def reply_address(request_id):
    domain = os.getenv("LOSS_RUN_INBOUND_DOMAIN", "").strip().lower()
    secret = os.getenv("LOSS_RUN_REPLY_SECRET", "")
    if not all((domain, secret, os.getenv("LOSS_RUN_INBOUND_WEBHOOK_SECRET"), os.getenv("LOSS_RUN_INBOUND_API_KEY"))):
        return None
    token = hmac.new(secret.encode(), f"loss-run:{request_id}".encode(), hashlib.sha256).hexdigest()[:32]
    return f"request-{request_id}-{token}@{domain}"


def request_for_recipients(recipients):
    matches = set()
    for recipient in recipients:
        address = parseaddr(recipient)[1].lower()
        match = re.fullmatch(r"request-([1-9][0-9]{0,9})-[a-f0-9]{32}@[^@]+", address)
        if match:
            request_id = int(match[1])
            expected = reply_address(request_id)
            if request_id <= 2147483647 and expected and hmac.compare_digest(address, expected):
                matches.add(request_id)
    return matches.pop() if len(matches) == 1 else None


def fetch_pdfs(email_id):
    email_id = str(UUID(email_id))
    total = 0
    pdfs = []
    with httpx.Client(timeout=15, follow_redirects=False) as client:
        response = client.get(
            f"https://api.resend.com/emails/receiving/{email_id}/attachments",
            headers={"Authorization": f'Bearer {os.environ["LOSS_RUN_INBOUND_API_KEY"]}'},
        )
        response.raise_for_status()
        for attachment in response.json()["data"][:MAX_ATTACHMENTS]:
            name = re.split(r"[/\\]", attachment.get("filename") or "")[-1]
            if not name.lower().endswith(".pdf"):
                continue
            url = attachment["download_url"]
            if urlsplit(url).scheme != "https":
                raise ValueError("Invalid attachment URL")
            contents = bytearray()
            with client.stream("GET", url) as download:
                download.raise_for_status()
                for chunk in download.iter_bytes(chunk_size=65536):
                    contents.extend(chunk)
                    if len(contents) > MAX_PDF_BYTES or total + len(contents) > MAX_EMAIL_BYTES:
                        break
            if len(contents) > MAX_PDF_BYTES or total + len(contents) > MAX_EMAIL_BYTES:
                continue
            if not contents.startswith(b"%PDF-"):
                continue
            total += len(contents)
            pdfs.append((name[:200], bytes(contents)))
    return pdfs
