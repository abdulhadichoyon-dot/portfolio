from __future__ import annotations

import hashlib
import os
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, Float, Integer, String, create_engine, select, func
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DATA_DIR / 'portfolio.db'}")
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "")
FRONTEND_ORIGINS = [x.strip() for x in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",") if x.strip()]

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

class LocationShare(Base):
    __tablename__ = "location_shares"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    session_id: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    accuracy: Mapped[float] = mapped_column(Float, nullable=False)
    altitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    heading: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    speed: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    consented_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))
    user_agent: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)

Base.metadata.create_all(engine)

app = FastAPI(title=os.getenv("APP_NAME", "Choyon Portfolio API"))
app.add_middleware(
    CORSMiddleware,
    allow_origins=FRONTEND_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

_rate: dict[str, list[float]] = {}

def rate_limit(request: Request):
    key = hashlib.sha256((request.client.host if request.client else "unknown").encode()).hexdigest()
    now = time.time()
    recent = [ts for ts in _rate.get(key, []) if ts > now - 300]
    if len(recent) >= 10:
        raise HTTPException(status_code=429, detail="Too many location requests. Try again later.")
    recent.append(now)
    _rate[key] = recent

def db():
    with SessionLocal() as session:
        yield session

def require_admin(authorization: Optional[str] = Header(default=None)):
    if not ADMIN_TOKEN:
        raise HTTPException(status_code=503, detail="Admin token is not configured on the server.")
    expected = f"Bearer {ADMIN_TOKEN}"
    if authorization != expected:
        raise HTTPException(status_code=401, detail="Unauthorized.")

class LocationPayload(BaseModel):
    session_id: str = Field(min_length=8, max_length=128)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy: float = Field(gt=0, le=100000)
    altitude: Optional[float] = None
    heading: Optional[float] = Field(default=None, ge=0, le=360)
    speed: Optional[float] = Field(default=None, ge=0, le=10000)
    consented_at: datetime

@app.get("/api/health")
def health():
    return {"ok": True}

@app.post("/api/location")
def save_location(payload: LocationPayload, request: Request, session: Session = Depends(db)):
    rate_limit(request)
    user_agent = request.headers.get("user-agent", "")[:512] or None
    item = LocationShare(
        session_id=payload.session_id,
        latitude=payload.latitude,
        longitude=payload.longitude,
        accuracy=payload.accuracy,
        altitude=payload.altitude,
        heading=payload.heading,
        speed=payload.speed,
        consented_at=payload.consented_at,
        user_agent=user_agent,
    )
    session.add(item)
    session.commit()
    return {"success": True, "id": item.id}

@app.get("/api/admin/overview")
def admin_overview(_: None = Depends(require_admin), session: Session = Depends(db)):
    total = session.scalar(select(func.count(LocationShare.id))) or 0
    latest = session.scalar(select(func.max(LocationShare.created_at)))
    return {"total_location_shares": total, "latest_share": latest.isoformat() if latest else None}

@app.get("/api/admin/locations")
def admin_locations(_: None = Depends(require_admin), session: Session = Depends(db)):
    rows = session.scalars(select(LocationShare).order_by(LocationShare.created_at.desc()).limit(250)).all()
    return {
        "locations": [
            {
                "id": r.id,
                "session_id": r.session_id,
                "latitude": r.latitude,
                "longitude": r.longitude,
                "accuracy": r.accuracy,
                "consented_at": r.consented_at.isoformat(),
                "created_at": r.created_at.isoformat(),
                "user_agent": r.user_agent,
            }
            for r in rows
        ]
    }

@app.delete("/api/admin/locations/{location_id}")
def delete_location(location_id: int, _: None = Depends(require_admin), session: Session = Depends(db)):
    item = session.get(LocationShare, location_id)
    if not item:
        raise HTTPException(status_code=404, detail="Location not found.")
    session.delete(item)
    session.commit()
    return {"success": True}
