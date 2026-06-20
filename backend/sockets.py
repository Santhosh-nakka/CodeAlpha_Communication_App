import socketio
from jose import jwt, JWTError
from backend.database import SessionLocal
from backend.models import User, Message, ReadReceipt, Channel
from datetime import datetime

from backend.core.auth import SECRET_KEY, ALGORITHM

sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins=['http://localhost:5173'])

connected_users = {} # user_id -> list of sids
sid_to_user = {} # sid -> user_id

async def get_user_from_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email: return None
        db = SessionLocal()
        user = db.query(User).filter(User.email == email).first()
        db.close()
        return user.id if user else None
    except JWTError:
        return None

import http.cookies

@sio.on('connect')
async def connect(sid, environ, auth):
    try:
        print("DEBUG ENVIRON:", environ.keys())
        cookie_header = environ.get('HTTP_COOKIE', '')
        print("DEBUG COOKIE HEADER:", cookie_header)
        cookies = http.cookies.SimpleCookie()
        cookies.load(cookie_header)
        token = cookies.get('access_token').value if 'access_token' in cookies else None
        print("DEBUG token:", token)
        
        if not token:
            print("DEBUG Connect: No token")
            return False

        user_id = await get_user_from_token(token)
        print("DEBUG user_id:", user_id)
        if not user_id:
            print("DEBUG Connect: Invalid user_id")
            return False

        sid_to_user[sid] = user_id
        if user_id not in connected_users:
            connected_users[user_id] = []
        connected_users[user_id].append(sid)

        await sio.enter_room(sid, f"user_{user_id}")

        db = SessionLocal()
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            user.is_online = True
            db.commit()
            # Broadcast presence (commented out to avoid crashing connect)
            # await sio.emit('presence:update', {'user_id': user_id, 'is_online': True})
        db.close()
    except Exception as e:
        import traceback
        traceback.print_exc()
        print("DEBUG Connect EXCEPTION:", e)
        return False
    # No return value means connection is accepted in socketio

@sio.on('disconnect')
async def disconnect(sid):
    user_id = sid_to_user.pop(sid, None)
    if user_id:
        if sid in connected_users.get(user_id, []):
            connected_users[user_id].remove(sid)
        
        if not connected_users.get(user_id):
            connected_users.pop(user_id, None)
            
            db = SessionLocal()
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user.is_online = False
                db.commit()
                # Broadcast presence
                await sio.emit('presence:update', {'user_id': user_id, 'is_online': False})
            db.close()

@sio.on('channel:join')
async def join_channel(sid, data):
    channel_id = data.get('channel_id')
    if channel_id:
        await sio.enter_room(sid, f"channel_{channel_id}")

@sio.on('channel:leave')
async def leave_channel(sid, data):
    channel_id = data.get('channel_id')
    if channel_id:
        await sio.leave_room(sid, f"channel_{channel_id}")

@sio.on('message:send')
async def handle_message(sid, data):
    print("DEBUG handle_message received:", data, "from sid:", sid)
    user_id = sid_to_user.get(sid)
    if not user_id: 
        print("DEBUG handle_message: no user_id for sid", sid)
        return

    content = data.get('content')
    channel_id = data.get('channel_id')
    receiver_id = data.get('receiver_id')

    if not content: return

    db = SessionLocal()
    new_message = Message(
        content=content,
        sender_id=user_id,
        channel_id=channel_id,
        receiver_id=receiver_id
    )
    db.add(new_message)
    db.commit()
    db.refresh(new_message)

    # Get sender info
    sender = db.query(User).filter(User.id == user_id).first()
    
    msg_data = {
        'id': new_message.id,
        'content': new_message.content,
        'sender_id': new_message.sender_id,
        'channel_id': new_message.channel_id,
        'receiver_id': new_message.receiver_id,
        'created_at': new_message.created_at.isoformat(),
        'sender': {
            'id': sender.id,
            'full_name': sender.full_name,
            'avatar_url': sender.avatar_url
        } if sender else None
    }
    db.close()

    if channel_id:
        await sio.emit('message:new', msg_data, room=f"channel_{channel_id}")
    elif receiver_id:
        await sio.emit('message:new', msg_data, room=f"user_{receiver_id}")
        await sio.emit('message:new', msg_data, room=f"user_{user_id}")

@sio.on('typing:start')
async def typing_start(sid, data):
    user_id = sid_to_user.get(sid)
    channel_id = data.get('channel_id')
    receiver_id = data.get('receiver_id')
    
    payload = {'user_id': user_id, 'is_typing': True}
    if channel_id:
        payload['channel_id'] = channel_id
        await sio.emit('typing:status', payload, room=f"channel_{channel_id}", skip_sid=sid)
    elif receiver_id:
        payload['receiver_id'] = user_id
        await sio.emit('typing:status', payload, room=f"user_{receiver_id}")

@sio.on('typing:stop')
async def typing_stop(sid, data):
    user_id = sid_to_user.get(sid)
    channel_id = data.get('channel_id')
    receiver_id = data.get('receiver_id')
    
    payload = {'user_id': user_id, 'is_typing': False}
    if channel_id:
        payload['channel_id'] = channel_id
        await sio.emit('typing:status', payload, room=f"channel_{channel_id}", skip_sid=sid)
    elif receiver_id:
        payload['receiver_id'] = user_id
        await sio.emit('typing:status', payload, room=f"user_{receiver_id}")

@sio.on('message:read')
async def message_read(sid, data):
    user_id = sid_to_user.get(sid)
    if not user_id: return

    message_id = data.get('message_id')
    channel_id = data.get('channel_id')
    other_user_id = data.get('other_user_id')

    if not message_id: return

    db = SessionLocal()
    receipt = db.query(ReadReceipt).filter(
        ReadReceipt.user_id == user_id,
        ReadReceipt.channel_id == channel_id,
        ReadReceipt.other_user_id == other_user_id
    ).first()

    if not receipt:
        receipt = ReadReceipt(
            user_id=user_id,
            channel_id=channel_id,
            other_user_id=other_user_id,
            last_read_message_id=message_id
        )
        db.add(receipt)
    else:
        receipt.last_read_message_id = message_id

    db.commit()
    db.close()
    
    await sio.emit('message:read_receipt', {
        'user_id': user_id,
        'message_id': message_id,
        'channel_id': channel_id,
        'other_user_id': other_user_id
    })

# --- WebRTC Signaling ---

@sio.on('webrtc:join_call')
async def webrtc_join_call(sid, data):
    user_id = sid_to_user.get(sid)
    call_id = data.get('call_id') # Can be channel_id or dm_id string
    if not user_id or not call_id: return

    room = f"call_{call_id}"
    await sio.enter_room(sid, room)
    
    # Notify others in the call room that a user joined
    await sio.emit('webrtc:user_joined', {'user_id': user_id, 'sid': sid}, room=room, skip_sid=sid)

@sio.on('webrtc:leave_call')
async def webrtc_leave_call(sid, data):
    user_id = sid_to_user.get(sid)
    call_id = data.get('call_id')
    if not user_id or not call_id: return

    room = f"call_{call_id}"
    await sio.leave_room(sid, room)
    
    # Notify others in the call room that a user left
    await sio.emit('webrtc:user_left', {'user_id': user_id, 'sid': sid}, room=room, skip_sid=sid)

@sio.on('webrtc:offer')
async def webrtc_offer(sid, data):
    user_id = sid_to_user.get(sid)
    target_sid = data.get('target_sid')
    if not user_id or not target_sid: return
    await sio.emit('webrtc:offer', {
        'sender_sid': sid,
        'sender_user_id': user_id,
        'offer': data.get('offer')
    }, room=target_sid)

@sio.on('webrtc:answer')
async def webrtc_answer(sid, data):
    user_id = sid_to_user.get(sid)
    target_sid = data.get('target_sid')
    if not user_id or not target_sid: return
    await sio.emit('webrtc:answer', {
        'sender_sid': sid,
        'sender_user_id': user_id,
        'answer': data.get('answer')
    }, room=target_sid)

@sio.on('webrtc:ice_candidate')
async def webrtc_ice_candidate(sid, data):
    user_id = sid_to_user.get(sid)
    target_sid = data.get('target_sid')
    if not user_id or not target_sid: return
    await sio.emit('webrtc:ice_candidate', {
        'sender_sid': sid,
        'sender_user_id': user_id,
        'candidate': data.get('candidate')
    }, room=target_sid)

app_socketio = socketio.ASGIApp(sio)
