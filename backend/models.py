from sqlalchemy import (
    Column, Integer, String, Date, DateTime,
    ForeignKey, UniqueConstraint
)
from sqlalchemy.orm import relationship
from datetime import datetime

from database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    password = Column(String, nullable=False)
    college = Column(String, default="")
    branch = Column(String, default="")
    graduation_year = Column(String, default="")
    skills = Column(String, default="")

    applications = relationship("Application", back_populates="student")
    saved_opportunities = relationship(
        "SavedOpportunity", back_populates="student"
    )
    events = relationship("CalendarEvent", back_populates="student")


class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    category = Column(String, nullable=False)
    skills = Column(String, default="")
    deadline = Column(Date, nullable=True)
    description = Column(String, default="")
    application_link = Column(String, default="")


class SavedOpportunity(Base):
    __tablename__ = "saved_opportunities"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    opportunity_id = Column(
        Integer, ForeignKey("opportunities.id"), nullable=False
    )

    student = relationship(
        "Student", back_populates="saved_opportunities"
    )

    __table_args__ = (
        UniqueConstraint(
            "student_id", "opportunity_id",
            name="unique_student_saved_opportunity"
        ),
    )


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    opportunity_id = Column(
        Integer, ForeignKey("opportunities.id"), nullable=True
    )
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    status = Column(String, default="Applied")
    applied_date = Column(Date, default=datetime.utcnow)

    student = relationship("Student", back_populates="applications")


class CalendarEvent(Base):
    __tablename__ = "calendar_events"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"), nullable=False)
    title = Column(String, nullable=False)
    event_type = Column(String, default="Other")
    event_date = Column(Date, nullable=False)

    student = relationship("Student", back_populates="events")