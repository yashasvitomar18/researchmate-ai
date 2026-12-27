
import uuid
from datetime import datetime

from sqlalchemy import ForeignKey, LargeBinary, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base


class Entity:
    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


def fk(target: str):
    return mapped_column(ForeignKey(target, ondelete="CASCADE"), index=True)


class User(Entity, Base):
    __tablename__ = "users"

    email: Mapped[str] = mapped_column(String(320), unique=True)
    password_hash: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )


class Paper(Entity, Base):
    __tablename__ = "research_papers"

    user_id: Mapped[uuid.UUID] = fk("users.id")
    title: Mapped[str] = mapped_column(String(500))
    authors: Mapped[str] = mapped_column(String(500))
    year: Mapped[int | None]
    pages: Mapped[int]
    filename: Mapped[str] = mapped_column(String(255))
    stored_name: Mapped[str] = mapped_column(String(64), unique=True)
    size_bytes: Mapped[int]
    processing_status: Mapped[str] = mapped_column(String(20))
    summary: Mapped[str | None] = mapped_column(Text)
    index_signature: Mapped[str | None] = mapped_column(String(200))

    file: Mapped["PaperFile | None"] = relationship(cascade="all, delete-orphan", passive_deletes=True)
    chunks: Mapped[list["Chunk"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True
    )


class PaperFile(Base):
    """The PDF itself, so it survives hosts that wipe their disk. Kept apart so listing stays light."""
    __tablename__ = "paper_files"
    paper_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("research_papers.id", ondelete="CASCADE"), primary_key=True)
    data: Mapped[bytes] = mapped_column(LargeBinary)


class Chunk(Entity, Base):
    __tablename__ = "document_chunks"
    __table_args__ = (UniqueConstraint("paper_id", "chunk_index"),)

    paper_id: Mapped[uuid.UUID] = fk("research_papers.id")
    page_number: Mapped[int]
    chunk_index: Mapped[int]
    content: Mapped[str] = mapped_column(Text)
    embedding: Mapped[bytes | None] = mapped_column(
        LargeBinary,
        deferred=True
    )


class ChatSession(Entity, Base):
    __tablename__ = "chat_sessions"

    user_id: Mapped[uuid.UUID] = fk("users.id")
    paper_id: Mapped[uuid.UUID] = fk("research_papers.id")
    title: Mapped[str] = mapped_column(String(200))


class ChatMessage(Entity, Base):
    __tablename__ = "chat_messages"

    session_id: Mapped[uuid.UUID] = fk("chat_sessions.id")
    role: Mapped[str] = mapped_column(String(10))
    content: Mapped[str] = mapped_column(Text)

    citations: Mapped[list["Citation"]] = relationship(
        cascade="all, delete-orphan",
        passive_deletes=True
    )


class Citation(Entity, Base):
    __tablename__ = "citations"

    message_id: Mapped[uuid.UUID] = fk("chat_messages.id")
    chunk_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("document_chunks.id", ondelete="SET NULL"),
        index=True
    )
    page_number: Mapped[int]
    excerpt: Mapped[str] = mapped_column(Text)
