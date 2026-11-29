
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from database import get_db
from main import get_current_student
import models

router = APIRouter(tags=["Notifications"])


def create_notification(
    db,
    student_id,
    title,
    message,
    notification_type="General",
    reference_id=None
):
    existing = db.execute(
        text("""
            SELECT id FROM notifications
            WHERE student_id = :student_id
            AND notification_type = :notification_type
            AND reference_id IS :reference_id
        """),
        {
            "student_id": student_id,
            "notification_type": notification_type,
            "reference_id": reference_id
        }
    ).first()

    if existing:
        return

    db.execute(
        text("""
            INSERT INTO notifications
            (student_id, title, message, notification_type, reference_id)
            VALUES
            (:student_id, :title, :message, :notification_type, :reference_id)
        """),
        {
            "student_id": student_id,
            "title": title,
            "message": message,
            "notification_type": notification_type,
            "reference_id": reference_id
        }
    )

    db.commit()


@router.get("/notifications")
def get_notifications(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    today = date.today()
    upcoming_date = today + timedelta(days=7)

    opportunities = db.query(models.Opportunity).all()

    for opportunity in opportunities:
        if opportunity.deadline:
            deadline = opportunity.deadline

            if isinstance(deadline, str):
                deadline = date.fromisoformat(deadline)

            if today <= deadline <= upcoming_date:
                create_notification(
                    db,
                    student.id,
                    "Upcoming Opportunity Deadline",
                    f"{opportunity.title} at {opportunity.company} has a deadline on {deadline}.",
                    "deadline",
                    opportunity.id
                )

    result = db.execute(
        text("""
            SELECT * FROM notifications
            WHERE student_id = :student_id
            ORDER BY created_at DESC, id DESC
        """),
        {"student_id": student.id}
    ).mappings().all()

    return [dict(item) for item in result]


@router.post("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    result = db.execute(
        text("""
            UPDATE notifications
            SET is_read = 1
            WHERE id = :notification_id
            AND student_id = :student_id
        """),
        {
            "notification_id": notification_id,
            "student_id": student.id
        }
    )

    if result.rowcount == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    db.commit()

    return {"message": "Notification marked as read"}


@router.delete("/notifications/{notification_id}")
def delete_notification(
    notification_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    result = db.execute(
        text("""
            DELETE FROM notifications
            WHERE id = :notification_id
            AND student_id = :student_id
        """),
        {
            "notification_id": notification_id,
            "student_id": student.id
        }
    )

    if result.rowcount == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    db.commit()

    return {"message": "Notification deleted"}
