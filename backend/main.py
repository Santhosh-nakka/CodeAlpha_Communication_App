from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import engine
from backend import models
from backend.routers import auth
from backend.routers import chat

# Create database tables
models.Base.metadata.create_all(bind=engine)

fastapi_app = FastAPI(title="NexusConnect API")

# Setup CORS
fastapi_app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # Required for allow_credentials=True
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
fastapi_app.include_router(auth.router)
fastapi_app.include_router(chat.router)

@fastapi_app.get("/")
def read_root():
    return {"message": "Welcome to NexusConnect API"}

# Mount Socket.IO
from backend.sockets import sio
import socketio
app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)
