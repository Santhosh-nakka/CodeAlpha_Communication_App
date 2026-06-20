import urllib.request
import urllib.parse
import json
import time

base_url = "http://localhost:8000"
email = f"test_{int(time.time())}@example.com"
password = "supersecretpassword123"

print("1. Testing Registration...")
req = urllib.request.Request(
    f"{base_url}/auth/register",
    data=json.dumps({"email": email, "full_name": "Test User", "password": password}).encode('utf-8'),
    headers={"Content-Type": "application/json"}
)
try:
    with urllib.request.urlopen(req) as response:
        res_data = json.loads(response.read().decode())
        print("Registration Success:", res_data)
except urllib.error.HTTPError as e:
    res = e.read().decode()
    if "Email already registered" in res:
        print("User already registered, continuing to login...")
    else:
        print("Registration Failed:", res)
        exit(1)

print("\n2. Testing Login...")
data = urllib.parse.urlencode({"username": email, "password": password}).encode('utf-8')
req = urllib.request.Request(
    f"{base_url}/auth/login",
    data=data,
    headers={"Content-Type": "application/x-www-form-urlencoded"}
)
try:
    with urllib.request.urlopen(req) as response:
        res_data = json.loads(response.read().decode())
        token = res_data["access_token"]
        print("Login Success, acquired JWT token.")
except urllib.error.HTTPError as e:
    print("Login Failed:", e.read().decode())
    exit(1)

print("\n3. Testing Protected Route (/auth/me)...")
req = urllib.request.Request(
    f"{base_url}/auth/me",
    headers={"Authorization": f"Bearer {token}"}
)
try:
    with urllib.request.urlopen(req) as response:
        res_data = json.loads(response.read().decode())
        print("Protected Route Success! User details:", res_data)
except urllib.error.HTTPError as e:
    print("Protected Route Failed:", e.read().decode())
    exit(1)

print("\nAll End-to-End backend tests passed successfully!")
