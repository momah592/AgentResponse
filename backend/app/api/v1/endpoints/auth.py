from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from jose import JWTError, jwt
from datetime import datetime, timedelta
import hashlib

from app.core.database import get_db
from app.core.config import settings
from app.models.database_models import User

router = APIRouter()

# --- Pydantic schemas ---

class SignupRequest(BaseModel):
    username: str
    email: str
    password: str

class LoginRequest(BaseModel):
    username: str
    password: str

class UserOut(BaseModel):
    id: str
    username: str
    email: str
    created_at: str

class AuthResponse(BaseModel):
    success: bool
    user: Optional[UserOut] = None
    token: Optional[str] = None
    error: Optional[str] = None

# --- Helpers ---

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def create_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.utcnow() + timedelta(days=settings.JWT_EXPIRE_DAYS)
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

def decode_token(token: str) -> Optional[str]:
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
        return payload.get("sub")  # returns user_id
    except JWTError:
        return None

def user_to_out(user: User) -> UserOut:
    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        created_at=str(user.created_at),
    )

# --- Endpoints ---

@router.post("/signup", response_model=AuthResponse)
def signup(request: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(
        (User.username == request.username) | (User.email == request.email)
    ).first()

    if existing:
        if existing.username == request.username:
            return AuthResponse(success=False, error="Username already taken")
        return AuthResponse(success=False, error="Email already registered")

    user = User(
        username=request.username,
        email=request.email,
        hashed_password=hash_password(request.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return AuthResponse(
        success=True,
        token=create_token(user.id),
        user=user_to_out(user),
    )


@router.post("/login", response_model=AuthResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == request.username).first()

    if not user or user.hashed_password != hash_password(request.password):
        return AuthResponse(success=False, error="Invalid username or password")

    return AuthResponse(
        success=True,
        token=create_token(user.id),
        user=user_to_out(user),
    )


@router.get("/verify", response_model=AuthResponse)
def verify(authorization: Optional[str] = Header(default=None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        return AuthResponse(success=False, error="No token provided")

    token = authorization.replace("Bearer ", "")
    user_id = decode_token(token)

    if not user_id:
        return AuthResponse(success=False, error="Token invalid or expired")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return AuthResponse(success=False, error="User not found")

    return AuthResponse(
        success=True,
        user=user_to_out(user),
    )