import requests
import socketio
import time
import sys

sio = socketio.Client()
session = requests.Session()

# Create unique user
ts = int(time.time())
email = f"test_{ts}@test.com"

print(f"Registering {email}...")
res = session.post("http://localhost:8000/auth/register", json={
    "email": email,
    "full_name": f"Test User {ts}",
    "password": "password123"
})
if res.status_code not in (200, 201):
    print("Register failed:", res.status_code, res.text)

print("Logging in...")
res = session.post("http://localhost:8000/auth/login", data={
    "username": email,
    "password": "password123"
})
if res.status_code != 200:
    print("Login failed:", res.status_code, res.text)
    sys.exit(1)

cookies = session.cookies.get_dict()
cookie_str = "; ".join([f"{k}={v}" for k, v in cookies.items()])

@sio.event
def connect():
    print("Socket connected!")
    sio.emit('channel:join', {'channel_id': 1})
    sio.emit('message:send', {'channel_id': 1, 'content': 'Hello from automated test!'})

@sio.event
def connect_error(data):
    print("Connection failed:", data)

@sio.event
def disconnect():
    print("Socket disconnected!")

@sio.on('message:new')
def on_message(data):
    print("Received message back:", data['content'])

print("Connecting socket...")
sio.connect("http://localhost:8000", headers={"Cookie": cookie_str, "Origin": "http://localhost:5173"})
time.sleep(2)
sio.disconnect()

# Verify message was saved via API
print("Verifying message via API...")
res = session.get("http://localhost:8000/chat/channels/1/messages")
messages = res.json()
found = any(m['content'] == 'Hello from automated test!' for m in messages)
print("Message found in API:", found)
