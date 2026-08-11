from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database.database import get_database
from backend.models.lead import Lead
from backend.models.outreach import Outreach
from backend.schemas.ai import (
    OutreachHistoryItem,
    OutreachRequest,
    OutreachResponse,
    OutreachStatusUpdate,
)

from backend.services.ollama_service import (
    OllamaServiceError,
    generate_outreach_message,
)


router = APIRouter(
    prefix="/api/ai",
    tags=["AI Agent"],
)


@router.post(
    "/leads/{lead_id}/outreach",
    response_model=OutreachResponse,
)
def generate_lead_outreach(
    lead_id: int,
    request_data: OutreachRequest,
    database: Session = Depends(get_database),
):
    lead = database.get(Lead, lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found",
        )

    previous_outreach = None

    if request_data.message_type == "Follow-up":
        previous_outreach = (
            database.query(Outreach)
            .filter(Outreach.lead_id == lead_id)
            .order_by(Outreach.created_at.desc())
            .first()
        )

        if previous_outreach is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "Generate an initial outreach message "
                    "before creating a follow-up."
                ),
            )

    try:
        message = generate_outreach_message(
            business_name=lead.business_name,
            category=lead.category,
            location=lead.location,
            website=lead.website,
            notes=lead.notes,
            language=request_data.language,
            message_type=request_data.message_type,
            previous_message=(
                previous_outreach.message
                if previous_outreach
                else None
            ),
        )
    except OllamaServiceError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error

    outreach = Outreach(
        lead_id=lead.id,
        message=message,
        language=request_data.language,
        message_type=request_data.message_type,
        status="Generated",
    )

    database.add(outreach)

    try:
        database.commit()
        database.refresh(outreach)
    except Exception as error:
        database.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The message was generated but could not be saved.",
        ) from error

    return OutreachResponse(
        id=outreach.id,
        lead_id=lead.id,
        business_name=lead.business_name,
        language=outreach.language,
        message_type=outreach.message_type,
        status=outreach.status,
        message=outreach.message,
        channel=outreach.channel,
        sent_at=outreach.sent_at,
        created_at=outreach.created_at,
    )


@router.get(
    "/leads/{lead_id}/history",
    response_model=list[OutreachHistoryItem],
)
def get_lead_outreach_history(
    lead_id: int,
    database: Session = Depends(get_database),
):
    lead = database.get(Lead, lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lead not found",
        )

    return (
        database.query(Outreach)
        .filter(Outreach.lead_id == lead_id)
        .order_by(Outreach.created_at.desc())
        .all()
    )


@router.patch(
    "/outreach/{outreach_id}/status",
    response_model=OutreachHistoryItem,
)
def update_outreach_status(
    outreach_id: int,
    request_data: OutreachStatusUpdate,
    database: Session = Depends(get_database),
):
    outreach = database.get(Outreach, outreach_id)

    if outreach is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Outreach message not found",
        )

    lead = database.get(Lead, outreach.lead_id)

    if lead is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Associated lead not found",
        )

    lead_status_by_outreach_status = {
        "Generated": "New",
        "Sent": "Contacted",
        "Replied": "Replied",
    }

    if request_data.status == "Sent" and request_data.channel is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Channel is required when marking a message as sent.",
        )

    outreach.status = request_data.status
    lead.status = lead_status_by_outreach_status[request_data.status]

    if request_data.status == "Sent":
        outreach.channel = request_data.channel
        outreach.sent_at = datetime.now(timezone.utc)
    elif request_data.status == "Generated":
        outreach.channel = None
        outreach.sent_at = None

    try:
        database.commit()
        database.refresh(outreach)
    except Exception as error:
        database.rollback()

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The outreach status could not be updated.",
        ) from error

    return outreach