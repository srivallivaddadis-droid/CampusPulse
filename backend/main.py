
import os
import json
import base64
import hashlib
import secrets
import hmac
import time

from datetime import date, timedelta
from typing import Optional

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import inspect, text
from pydantic import BaseModel, EmailStr

from database import engine, Base, get_db
import models


Base.metadata.create_all(bind=engine)

app = FastAPI(title="CampusPulse API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SECRET_KEY = os.getenv(
    "CAMPUSPULSE_SECRET",
    "campuspulse-development-secret-change-before-deployment"
)

security = HTTPBearer(auto_error=False)


# PASSWORD SECURITY
def hash_password(password: str):
    salt = secrets.token_hex(16)

    hashed = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        600000
    ).hex()

    return f"pbkdf2_sha256${salt}${hashed}"


def verify_password(password: str, stored_password: str):
    try:
        algorithm, salt, stored_hash = stored_password.split("$")

        if algorithm != "pbkdf2_sha256":
            return False

        new_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt.encode("utf-8"),
            600000
        ).hex()

        return hmac.compare_digest(new_hash, stored_hash)

    except (ValueError, TypeError):
        return False


# TOKEN SECURITY
def create_token(student_id: int):
    payload = {
        "student_id": student_id,
        "expires": int(time.time()) + 86400
    }

    encoded = base64.urlsafe_b64encode(
        json.dumps(payload).encode()
    ).decode().rstrip("=")

    signature = hmac.new(
        SECRET_KEY.encode(),
        encoded.encode(),
        hashlib.sha256
    ).hexdigest()

    return f"{encoded}.{signature}"


def get_current_student(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Please login first"
        )

    token = credentials.credentials

    try:
        encoded, received_signature = token.split(".")

        expected_signature = hmac.new(
            SECRET_KEY.encode(),
            encoded.encode(),
            hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(
            received_signature,
            expected_signature
        ):
            raise ValueError("Invalid signature")

        padded = encoded + "=" * (-len(encoded) % 4)

        payload = json.loads(
            base64.urlsafe_b64decode(padded.encode())
        )

        if payload["expires"] < int(time.time()):
            raise ValueError("Token expired")

        student_id = int(payload["student_id"])

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session. Please login again."
        )

    student = db.query(models.Student).filter(
        models.Student.id == student_id
    ).first()

    if not student:
        raise HTTPException(
            status_code=401,
            detail="Student account not found"
        )

    return student


def student_response(student):
    return {
        "id": student.id,
        "name": student.name,
        "email": student.email,
        "college": student.college,
        "branch": student.branch,
        "graduation_year": student.graduation_year,
        "skills": student.skills
    }


# NOTIFICATION HELPER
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


# DATABASE SETUP
def setup_database():
    inspector = inspect(engine)

    for table_name in [
        "saved_opportunities",
        "applications",
        "calendar_events"
    ]:
        if table_name in inspector.get_table_names():
            columns = [
                column["name"]
                for column in inspector.get_columns(table_name)
            ]

            if "student_id" not in columns:
                with engine.begin() as connection:
                    connection.execute(text(
                        f"ALTER TABLE {table_name} "
                        "ADD COLUMN student_id INTEGER"
                    ))

    if "applications" in inspect(engine).get_table_names():
        columns = [
            column["name"]
            for column in inspect(engine).get_columns("applications")
        ]

        if "opportunity_id" not in columns:
            with engine.begin() as connection:
                connection.execute(text(
                    "ALTER TABLE applications "
                    "ADD COLUMN opportunity_id INTEGER"
                ))

    # CREATE NOTIFICATIONS TABLE
    with engine.begin() as connection:
        connection.execute(text("""
            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_id INTEGER NOT NULL,
                title TEXT NOT NULL,
                message TEXT NOT NULL,
                notification_type TEXT DEFAULT 'General',
                reference_id INTEGER,
                is_read INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """))


@app.on_event("startup")
def startup():
    setup_database()


# REQUEST MODELS
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    college: str = ""
    branch: str = ""
    graduation_year: str = ""
    skills: str = ""


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class OpportunityCreate(BaseModel):
    title: str
    company: str
    category: str = "Internship"
    skills: str = ""
    deadline: Optional[date] = None
    description: str = ""
    application_link: str = ""


class ApplicationCreate(BaseModel):
    title: str
    company: str
    status: str = "Applied"
    opportunity_id: Optional[int] = None


class ApplicationStatusUpdate(BaseModel):
    status: str


class ProfileUpdate(BaseModel):
    name: str
    email: EmailStr
    college: str = ""
    branch: str = ""
    graduation_year: str = ""
    skills: str = ""


class CalendarEventCreate(BaseModel):
    title: str
    event_type: str = "Other"
    event_date: date


class CalendarEventUpdate(BaseModel):
    title: str
    event_type: str = "Other"
    event_date: date


# AUTHENTICATION
@app.post("/signup")
def signup(data: SignupRequest, db: Session = Depends(get_db)):
    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters"
        )

    email = data.email.lower()

    existing = db.query(models.Student).filter(
        models.Student.email == email
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Email already registered"
        )

    student = models.Student(
        name=data.name,
        email=email,
        password=hash_password(data.password),
        college=data.college,
        branch=data.branch,
        graduation_year=data.graduation_year,
        skills=data.skills
    )

    db.add(student)
    db.commit()
    db.refresh(student)

    return {
        "message": "Registration successful",
        "student": student_response(student),
        "token": create_token(student.id)
    }


@app.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter(
        models.Student.email == data.email.lower()
    ).first()

    if not student or not verify_password(
        data.password,
        student.password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    return {
        "message": "Login successful",
        "student": student_response(student),
        "token": create_token(student.id)
    }


@app.get("/me")
def get_me(student=Depends(get_current_student)):
    return student_response(student)


# HOME
@app.get("/")
def home():
    return {"message": "CampusPulse API is running"}


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.get("/database")
def database_status():
    return {"database": "connected"}


# OPPORTUNITIES
@app.get("/opportunities")
def get_opportunities(db: Session = Depends(get_db)):
    return db.query(models.Opportunity).order_by(
        models.Opportunity.id.desc()
    ).all()


@app.post("/opportunities")
def create_opportunity(
    data: OpportunityCreate,
    db: Session = Depends(get_db)
):
    opportunity = models.Opportunity(**data.model_dump())

    db.add(opportunity)
    db.commit()
    db.refresh(opportunity)

    return opportunity


@app.post("/seed-opportunities")
def seed_opportunities(db: Session = Depends(get_db)):
    samples = [
        {
            "title": "Python Developer Intern",
            "company": "Tech Solutions",
            "category": "Internship",
            "skills": "Python, SQL",
            "description": "Python development internship"
        },
        {
            "title": "AI/ML Intern",
            "company": "AI Innovations",
            "category": "Internship",
            "skills": "Python, Machine Learning",
            "description": "AI and ML internship"
        },
        {
            "title": "Frontend Developer",
            "company": "WebWorks",
            "category": "Job",
            "skills": "HTML, CSS, JavaScript, React",
            "description": "Frontend development opportunity"
        }
    ]

    added = 0

    for item in samples:
        exists = db.query(models.Opportunity).filter(
            models.Opportunity.title == item["title"],
            models.Opportunity.company == item["company"]
        ).first()

        if not exists:
            db.add(models.Opportunity(**item))
            added += 1

    db.commit()

    return {
        "message": "Sample opportunities added",
        "added": added
    }


# SAVED OPPORTUNITIES
@app.get("/saved-opportunities")
def get_saved_opportunities(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    return db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.student_id == student.id
    ).all()


@app.post("/saved-opportunities/{opportunity_id}")
def save_opportunity(
    opportunity_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    opportunity = db.query(models.Opportunity).filter(
        models.Opportunity.id == opportunity_id
    ).first()

    if not opportunity:
        raise HTTPException(
            status_code=404,
            detail="Opportunity not found"
        )

    existing = db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.student_id == student.id,
        models.SavedOpportunity.opportunity_id == opportunity_id
    ).first()

    if existing:
        return {"message": "Already saved"}

    saved = models.SavedOpportunity(
        student_id=student.id,
        opportunity_id=opportunity_id
    )

    db.add(saved)
    db.commit()
    db.refresh(saved)

    return saved


@app.delete("/saved-opportunities/{opportunity_id}")
def remove_saved_opportunity(
    opportunity_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    saved = db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.student_id == student.id,
        models.SavedOpportunity.opportunity_id == opportunity_id
    ).first()

    if not saved:
        raise HTTPException(
            status_code=404,
            detail="Saved item not found"
        )

    db.delete(saved)
    db.commit()

    return {"message": "Removed successfully"}


# APPLICATIONS
@app.get("/applications")
def get_applications(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    return db.query(models.Application).filter(
        models.Application.student_id == student.id
    ).order_by(models.Application.id.desc()).all()


@app.post("/applications")
def create_application(
    data: ApplicationCreate,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    application = models.Application(
        student_id=student.id,
        opportunity_id=data.opportunity_id,
        title=data.title,
        company=data.company,
        status=data.status,
        applied_date=date.today()
    )

    db.add(application)
    db.commit()
    db.refresh(application)

    create_notification(
        db,
        student.id,
        "Application Submitted",
        f"You applied for {application.title} at {application.company}.",
        "application_submitted",
        application.id
    )

    return application


@app.put("/applications/{application_id}")
def update_application(
    application_id: int,
    data: ApplicationStatusUpdate,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    application = db.query(models.Application).filter(
        models.Application.id == application_id,
        models.Application.student_id == student.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    old_status = application.status
    application.status = data.status

    db.commit()
    db.refresh(application)

    if old_status != data.status:
        create_notification(
            db,
            student.id,
            "Application Status Updated",
            f"{application.title} status changed to {data.status}.",
            "application_status",
            application.id
        )

    return application


@app.delete("/applications/{application_id}")
def delete_application(
    application_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    application = db.query(models.Application).filter(
        models.Application.id == application_id,
        models.Application.student_id == student.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Application not found"
        )

    db.delete(application)
    db.commit()

    return {"message": "Application deleted"}


# PROFILE
@app.get("/profile")
def get_profile(
    student=Depends(get_current_student)
):
    return student_response(student)


@app.put("/profile")
def update_profile(
    data: ProfileUpdate,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    email = data.email.lower()

    existing = db.query(models.Student).filter(
        models.Student.email == email,
        models.Student.id != student.id
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Email already used by another account"
        )

    student.name = data.name
    student.email = email
    student.college = data.college
    student.branch = data.branch
    student.graduation_year = data.graduation_year
    student.skills = data.skills

    db.commit()
    db.refresh(student)

    return student_response(student)


# CALENDAR
@app.get("/calendar")
def get_calendar(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    return db.query(models.CalendarEvent).filter(
        models.CalendarEvent.student_id == student.id
    ).order_by(models.CalendarEvent.event_date).all()


@app.post("/calendar")
def create_calendar_event(
    data: CalendarEventCreate,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    event = models.CalendarEvent(
        student_id=student.id,
        title=data.title,
        event_type=data.event_type,
        event_date=data.event_date
    )

    db.add(event)
    db.commit()
    db.refresh(event)

    return event


@app.put("/calendar/{event_id}")
def update_calendar_event(
    event_id: int,
    data: CalendarEventUpdate,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    event = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.id == event_id,
        models.CalendarEvent.student_id == student.id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    event.title = data.title
    event.event_type = data.event_type
    event.event_date = data.event_date

    db.commit()
    db.refresh(event)

    return event


@app.delete("/calendar/{event_id}")
def delete_calendar_event(
    event_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    event = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.id == event_id,
        models.CalendarEvent.student_id == student.id
    ).first()

    if not event:
        raise HTTPException(
            status_code=404,
            detail="Event not found"
        )

    db.delete(event)
    db.commit()

    return {"message": "Event deleted"}


# NOTIFICATIONS
@app.get("/notifications")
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


@app.post("/notifications/{notification_id}/read")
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


@app.delete("/notifications/{notification_id}")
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


# DASHBOARD STATS
@app.get("/stats")
def get_stats(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    opportunities = db.query(models.Opportunity).count()

    saved = db.query(models.SavedOpportunity).filter(
        models.SavedOpportunity.student_id == student.id
    ).count()

    applications = db.query(models.Application).filter(
        models.Application.student_id == student.id
    ).count()

    events = db.query(models.CalendarEvent).filter(
        models.CalendarEvent.student_id == student.id
    ).count()

    unread_notifications = db.execute(
        text("""
            SELECT COUNT(*) FROM notifications
            WHERE student_id = :student_id AND is_read = 0
        """),
        {"student_id": student.id}
    ).scalar()

    return {
        "opportunities": opportunities,
        "saved": saved,
        "applications": applications,
        "events": events,
        "unread_notifications": unread_notifications
    }
