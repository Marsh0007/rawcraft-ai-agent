import csv
import re
from io import BytesIO, StringIO
from pathlib import Path
from typing import Any

from openpyxl import load_workbook
from sqlalchemy.orm import Session
from backend.models.lead import Lead
from backend.schemas.lead import (
    LeadImportIssue,
    LeadImportPreview,
    LeadImportRow,
)


SUPPORTED_EXTENSIONS = {".csv", ".xlsx"}

VALID_LEAD_STATUSES = {
    "New",
    "Contacted",
    "Replied",
    "Interested",
}

EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+"
    r"@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$"
)

HEADER_ALIASES = {
    "business name": "business_name",
    "business_name": "business_name",
    "business": "business_name",
    "company": "business_name",
    "company name": "business_name",
    "name": "business_name",
    "category": "category",
    "business category": "category",
    "phone": "phone",
    "phone number": "phone",
    "telephone": "phone",
    "mobile": "phone",
    "whatsapp": "phone",
    "email": "email",
    "email address": "email",
    "website": "website",
    "website url": "website",
    "location": "location",
    "address": "location",
    "city": "location",
    "notes": "notes",
    "note": "notes",
    "status": "status",
}


def normalize_header(value: Any) -> str:
    if value is None:
        return ""

    header = str(value).strip().lower()
    header = " ".join(header.replace("-", " ").split())

    return HEADER_ALIASES.get(header, header.replace(" ", "_"))


def clean_value(value: Any) -> str | None:
    if value is None:
        return None

    cleaned = str(value).strip()

    return cleaned or None


def normalize_row(row: dict[str, Any]) -> dict[str, Any]:
    normalized = {
        "business_name": None,
        "category": None,
        "phone": None,
        "email": None,
        "website": None,
        "location": None,
        "notes": None,
        "status": "New",
    }

    for header, value in row.items():
        field = normalize_header(header)

        if field in normalized:
            cleaned_value = clean_value(value)

            if cleaned_value is not None:
                normalized[field] = cleaned_value

    return normalized


def read_csv_file(file_content: bytes) -> list[dict[str, Any]]:
    try:
        decoded_content = file_content.decode("utf-8-sig")
    except UnicodeDecodeError:
        decoded_content = file_content.decode("latin-1")

    reader = csv.DictReader(StringIO(decoded_content))

    if not reader.fieldnames:
        raise ValueError("The CSV file does not contain column headers.")

    return [normalize_row(row) for row in reader]


def read_excel_file(file_content: bytes) -> list[dict[str, Any]]:
    workbook = load_workbook(
        filename=BytesIO(file_content),
        read_only=True,
        data_only=True,
    )

    worksheet = workbook.active
    rows = worksheet.iter_rows(values_only=True)

    try:
        headers = next(rows)
    except StopIteration as error:
        workbook.close()
        raise ValueError("The Excel file is empty.") from error

    normalized_headers = [normalize_header(header) for header in headers]
    parsed_rows = []

    for values in rows:
        raw_row = {
            header: value
            for header, value in zip(normalized_headers, values)
            if header
        }

        if any(clean_value(value) for value in raw_row.values()):
            parsed_rows.append(normalize_row(raw_row))

    workbook.close()

    return parsed_rows


def read_lead_file(
    filename: str,
    file_content: bytes,
) -> list[dict[str, Any]]:
    extension = Path(filename).suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            "Unsupported file type. Please upload a CSV or XLSX file."
        )

    if extension == ".csv":
        rows = read_csv_file(file_content)
    else:
        rows = read_excel_file(file_content)

    if not rows:
        raise ValueError("The uploaded file does not contain any lead rows.")

    if not any(row.get("business_name") for row in rows):
        raise ValueError(
            "A Business Name or Company column is required."
        )

    return rows

def normalize_email(value: str | None) -> str | None:
    if not value:
        return None

    return value.strip().lower()


def normalize_phone(value: str | None) -> str | None:
    if not value:
        return None

    normalized = re.sub(r"\D", "", value)

    return normalized or None


def normalize_business_name(value: str | None) -> str:
    return " ".join((value or "").strip().lower().split())


def validate_import_row(
    row: dict[str, Any],
    row_number: int,
) -> str | None:
    business_name = clean_value(row.get("business_name"))
    email = normalize_email(row.get("email"))
    status = clean_value(row.get("status")) or "New"

    if not business_name:
        return "Business name is required."

    if len(business_name) > 150:
        return "Business name cannot exceed 150 characters."

    if email and not EMAIL_PATTERN.fullmatch(email):
        return "The email address is invalid."

    if status not in VALID_LEAD_STATUSES:
        return (
            "Invalid status. Use New, Contacted, "
            "Replied, or Interested."
        )

    return None


def lead_identity_keys(
    business_name: str | None,
    phone: str | None,
    email: str | None,
) -> set[tuple[str, str]]:
    keys: set[tuple[str, str]] = set()

    normalized_name = normalize_business_name(business_name)
    normalized_phone = normalize_phone(phone)
    normalized_email = normalize_email(email)

    if normalized_phone:
        keys.add(("phone", normalized_phone))

    if normalized_email:
        keys.add(("email", normalized_email))

    if not normalized_phone and not normalized_email and normalized_name:
        keys.add(("name", normalized_name))

    return keys


def create_import_preview(
    rows: list[dict[str, Any]],
    database: Session,
) -> LeadImportPreview:
    valid_rows: list[LeadImportRow] = []
    invalid_rows: list[LeadImportIssue] = []
    duplicate_rows: list[LeadImportIssue] = []

    known_keys: set[tuple[str, str]] = set()

    existing_leads = database.query(Lead).all()

    for lead in existing_leads:
        known_keys.update(
            lead_identity_keys(
                lead.business_name,
                lead.phone,
                lead.email,
            )
        )

    for row_number, row in enumerate(rows, start=2):
        business_name = clean_value(row.get("business_name"))
        validation_error = validate_import_row(row, row_number)

        if validation_error:
            invalid_rows.append(
                LeadImportIssue(
                    row_number=row_number,
                    business_name=business_name,
                    reason=validation_error,
                )
            )
            continue

        row_keys = lead_identity_keys(
            business_name,
            row.get("phone"),
            row.get("email"),
        )

        if row_keys and row_keys.intersection(known_keys):
            duplicate_rows.append(
                LeadImportIssue(
                    row_number=row_number,
                    business_name=business_name,
                    reason=(
                        "A lead with the same phone, email, "
                        "or business name already exists."
                    ),
                )
            )
            continue

        normalized_row = {
            **row,
            "business_name": business_name,
            "email": normalize_email(row.get("email")),
            "status": clean_value(row.get("status")) or "New",
            "row_number": row_number,
        }

        valid_rows.append(LeadImportRow(**normalized_row))
        known_keys.update(row_keys)

    return LeadImportPreview(
        total_rows=len(rows),
        valid_rows=valid_rows,
        invalid_rows=invalid_rows,
        duplicate_rows=duplicate_rows,
    )