import os, secrets
from datetime import datetime, timedelta, timezone

import bcrypt, jwt
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy import Boolean, DateTime, String, create_engine, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column

# Set JWT_SECRET in production; the random fallback logs everyone out on restart.
SECRET = os.getenv("JWT_SECRET") or secrets.token_hex(32)
DB_URL = os.getenv("DATABASE_URL", "sqlite:///./researchlens.db")
engine = create_engine(DB_URL)

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(String(100))
    role: Mapped[str] = mapped_column(String(20), default="researcher")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

Base.metadata.create_all(engine)
app = FastAPI(title="ResearchLens API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])

def get_db():
    with Session(engine) as db:
        yield db

class Login(BaseModel):
    email: EmailStr
    password: str

class Register(Login):
    name: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=8)

    @field_validator("password")
    @classmethod
    def fits_bcrypt(cls, v):
        if len(v.encode()) > 72:
            raise ValueError("Password is too long")
        return v

@app.post("/api/auth/register", status_code=201)
def register(body: Register, db: Session = Depends(get_db)):
    hashed = bcrypt.hashpw(body.password.encode(), bcrypt.gensalt()).decode()
    db.add(User(name=body.name.strip(), email=body.email.lower(), password_hash=hashed))
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "An account with this email already exists")
    return {"ok": True}

@app.post("/api/auth/login")
def login(body: Login, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    pw = body.password.encode()
    if not user or not user.is_active or len(pw) > 72 or not bcrypt.checkpw(pw, user.password_hash.encode()):
        raise HTTPException(401, "Wrong email or password")
    exp = datetime.now(timezone.utc) + timedelta(hours=1)
    return {"access_token": jwt.encode({"sub": str(user.id), "exp": exp}, SECRET, "HS256")}

def current_user(cred: HTTPAuthorizationCredentials = Depends(HTTPBearer()),
                 db: Session = Depends(get_db)) -> User:
    try:
        uid = int(jwt.decode(cred.credentials, SECRET, algorithms=["HS256"])["sub"])
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Please log in again")
    user = db.get(User, uid)
    if not user or not user.is_active:
        raise HTTPException(401, "Please log in again")
    return user

@app.get("/api/users/me")
def me(user: User = Depends(current_user)):
    return {"name": user.name, "email": user.email, "role": user.role}
