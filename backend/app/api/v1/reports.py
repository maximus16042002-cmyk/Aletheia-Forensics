from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.v1.evidence import verify_case_access
from app.api.v1.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.reporting import report_generator
from app.services.chain_of_custody import chain_of_custody_service

router = APIRouter(tags=["reports"])


@router.get("/{case_id}/report", response_class=Response)
async def download_investigation_report(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    case = verify_case_access(db, case_id, current_user)
    report = await report_generator.collect_data(db, case)
    try:
        pdf_bytes = report_generator.generate(report)
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unable to generate the investigation report.") from exc

    safe_case_number = "".join(character if character.isalnum() or character in "-_" else "_" for character in case.case_number)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case_id,
        user=current_user,
        action="Report Generated",
        notes="Generated investigation PDF report"
    )
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="aletheia-investigation-{safe_case_number}.pdf"'},
    )
