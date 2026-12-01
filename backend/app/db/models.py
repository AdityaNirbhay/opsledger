from datetime import datetime, timezone
from sqlalchemy import Integer, String, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from app.db.database import Base


class User(Base):
    __tablename__ = "users"

    id:         Mapped[int]      = mapped_column(Integer, primary_key=True, index=True)
    email:      Mapped[str]      = mapped_column(String, unique=True, index=True, nullable=False)
    name:       Mapped[str]      = mapped_column(String, nullable=False)
    password:   Mapped[str]      = mapped_column(String, nullable=False)  # bcrypt hash
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
