from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from backend.database import get_db
from backend.routers.auth import get_current_user
from backend.models import User, Message, ReadReceipt
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/chat", tags=["chat"])

class UserBase(BaseModel):
    id: int
    full_name: str
    avatar_url: Optional[str] = None
    is_online: bool = False

    class Config:
        from_attributes = True

class MessageResponse(BaseModel):
    id: int
    content: str
    sender_id: int
    channel_id: Optional[int] = None
    receiver_id: Optional[int] = None
    created_at: datetime
    sender: UserBase

    class Config:
        from_attributes = True

@router.get("/channels/{channel_id}/messages", response_model=List[MessageResponse])
def get_channel_messages(channel_id: int, skip: int = 0, limit: int = 50, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    messages = db.query(Message).filter(Message.channel_id == channel_id).order_by(Message.created_at.asc()).offset(skip).limit(limit).all()
    return messages

@router.get("/dms/{receiver_id}/messages", response_model=List[MessageResponse])
def get_dm_messages(receiver_id: int, skip: int = 0, limit: int = 50, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    messages = db.query(Message).filter(
        or_(
            (Message.sender_id == current_user.id) & (Message.receiver_id == receiver_id),
            (Message.sender_id == receiver_id) & (Message.receiver_id == current_user.id)
        )
    ).order_by(Message.created_at.asc()).offset(skip).limit(limit).all()
    return messages

@router.get("/channels", response_model=List[dict])
def get_channels(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from backend.models import Channel
    channels = db.query(Channel).all()
    if not channels:
        # Seed default channels if none exist
        c1 = Channel(name="general", channel_type="text")
        c2 = Channel(name="engineering", channel_type="text")
        db.add_all([c1, c2])
        db.commit()
        channels = [c1, c2]
    
    return [{"id": c.id, "name": c.name, "type": c.channel_type} for c in channels]

@router.get("/users", response_model=List[UserBase])
def get_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    users = db.query(User).filter(User.id != current_user.id).all()
    return users

@router.get("/search", response_model=List[MessageResponse])
def search_messages(q: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    messages = db.query(Message).filter(
        Message.content.ilike(f"%{q}%")
    ).order_by(Message.created_at.desc()).limit(20).all()
    return messages
