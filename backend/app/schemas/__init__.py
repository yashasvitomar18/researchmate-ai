import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, computed_field, field_validator


class Out(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)

    @field_validator("email")
    @classmethod
    def lower(cls, v: str) -> str:
        return v.lower()

    @field_validator("password")
    @classmethod
    def bcrypt_limit(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v


class UserOut(Out):
    id: uuid.UUID
    email: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class PaperOut(Out):
    id: uuid.UUID
    title: str
    authors: str
    year: int | None
    pages: int
    filename: str
    size_bytes: int
    processing_status: str
    created_at: datetime
    summary: str | None = Field(default=None, exclude=True)

    @computed_field
    def status(self) -> str:
        return "Summarised" if self.summary else "Unread"


class SessionIn(BaseModel):
    paper_id: uuid.UUID
    title: str = Field(default="New chat", min_length=1, max_length=200)


class SessionOut(Out):
    id: uuid.UUID
    paper_id: uuid.UUID
    title: str
    created_at: datetime


class CitationOut(Out):
    page_number: int
    excerpt: str


class MessageOut(Out):
    id: uuid.UUID
    role: str
    content: str
    created_at: datetime
    citations: list[CitationOut]


class SummaryOut(BaseModel):
    paper_id: uuid.UUID
    summary: str
