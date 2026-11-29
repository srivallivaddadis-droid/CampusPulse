from pydantic import BaseModel
from typing import Optional


# ---------------- SIGNUP ----------------

class SignupSchema(BaseModel):
    name: str
    email: str
    password: str
    college: str = ""
    branch: str = ""
    graduation_year: str = ""
    skills: str = ""


# ---------------- LOGIN ----------------

class LoginSchema(BaseModel):
    email: str
    password: str


# ---------------- PROFILE ----------------

class ProfileSchema(BaseModel):
    name: str
    email: str
    college: str = ""
    branch: str = ""
    graduation_year: str = ""
    skills: str = ""


# ---------------- OPPORTUNITIES ----------------

class OpportunitySchema(BaseModel):
    title: str
    company: str
    category: str
    skills: str = ""
    deadline: Optional[str] = None
    description: str = ""
    application_link: str = ""


# ---------------- APPLICATIONS ----------------

class ApplicationSchema(BaseModel):
    opportunity_id: int


class ApplicationStatusSchema(BaseModel):
    status: str


# ---------------- CALENDAR ----------------

class CalendarSchema(BaseModel):
    title: str
    event_type: str = "Other"
    event_date: str


# ---------------- SAVED OPPORTUNITIES ----------------

class SavedOpportunitySchema(BaseModel):
    opportunity_id: int