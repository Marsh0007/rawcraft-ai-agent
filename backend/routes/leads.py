from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from backend.database.database import get_database
from backend.models.lead import Lead
from backend.schemas.lead import LeadCreate, LeadResponse, LeadUpdate
from backend.schemas.lead import (
    LeadBulkImportRequest,
    LeadBulkImportResponse,
    LeadCreate,
    LeadImportPreview,
    LeadResponse,
    LeadUpdate,
)
from backend.services.lead_import import (
    create_import_preview,
    read_lead_file,
)

router = APIRouter(
    prefix="/api/leads",
    tags=["Leads"],
)


@router.post(
    "",
    response_model=LeadResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_lead(
    lead_data: LeadCreate,
    database: Session = Depends(get_database),
):
    lead = Lead(**lead_data.model_dump())

    database.add(lead)
    database.commit()
    database.refresh(lead)

    return lead


@router.post(
    "/import/preview",
    response_model=LeadImportPreview,
)
async def preview_lead_import(
    file: UploadFile = File(...),
    database: Session = Depends(get_database),
):
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file must have a filename.",
        )

    file_content = await file.read()

    if not file_content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded file is empty.",
        )

    try:
        rows = read_lead_file(file.filename, file_content)
        return create_import_preview(rows, database)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error

    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The uploaded spreadsheet could not be processed.",
        ) from error

    finally:
        await file.close()


@router.post(
    "/import/confirm",
    response_model=LeadBulkImportResponse,
    status_code=status.HTTP_201_CREATED,
)
def confirm_lead_import(
    import_data: LeadBulkImportRequest,
    database: Session = Depends(get_database),
):
    if not import_data.leads:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="There are no leads to import.",
        )

    rows = [
        lead.model_dump()
        for lead in import_data.leads
    ]

    preview = create_import_preview(rows, database)
    imported_leads = []

    for valid_row in preview.valid_rows:
        lead_data = valid_row.model_dump(exclude={"row_number"})
        lead = Lead(**lead_data)

        database.add(lead)
        imported_leads.append(lead)

    skipped_count = (
        len(preview.invalid_rows)
        + len(preview.duplicate_rows)
    )

    try:
        database.commit()

        for lead in imported_leads:
            database.refresh(lead)

    except Exception as error:
        database.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The leads could not be imported.",
        ) from error

    return LeadBulkImportResponse(
        imported_count=len(imported_leads),
        skipped_count=skipped_count,
        leads=imported_leads,
    )


@router.get("", response_model=list[LeadResponse])
def get_leads(database: Session = Depends(get_database)):
    return database.query(Lead).order_by(Lead.created_at.desc()).all()


@router.get("/{lead_id}", response_model=LeadResponse)
def get_lead(
    lead_id: int,
    database: Session = Depends(get_database),
):
    lead = database.get(Lead, lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found",
        )

    return lead


@router.patch("/{lead_id}", response_model=LeadResponse)
def update_lead(
    lead_id: int,
    lead_data: LeadUpdate,
    database: Session = Depends(get_database),
):
    lead = database.get(Lead, lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found",
        )

    updates = lead_data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        setattr(lead, field, value)

    database.commit()
    database.refresh(lead)

    return lead


@router.delete(
    "/{lead_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_lead(
    lead_id: int,
    database: Session = Depends(get_database),
):
    lead = database.get(Lead, lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found",
        )

    database.delete(lead)
    database.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)