const { io } = require("socket.io-client");
const axios = require("axios");

async function runTest() {
  try {
    const emailA = `userA_${Date.now()}@test.com`;
    const emailB = `userB_${Date.now()}@test.com`;
    
    // Register User A
    await axios.post("http://localhost:8000/auth/register", {
      email: emailA, full_name: "User A", password: "password123"
    });
    // Register User B
    const resB = await axios.post("http://localhost:8000/auth/register", {
      email: emailB, full_name: "User B", password: "password123"
    });
    const userB_id = resB.data.id;

    // Login A
    const loginA = await axios.post("http://localhost:8000/auth/login", new URLSearchParams({
      username: emailA, password: "password123"
    }));
    const cookieA = loginA.headers["set-cookie"].join(";");

    // Login B
    const loginB = await axios.post("http://localhost:8000/auth/login", new URLSearchParams({
      username: emailB, password: "password123"
    }));
    const cookieB = loginB.headers["set-cookie"].join(";");

    console.log("Users registered and logged in.");

    const socketA = io("http://localhost:8000", {
      extraHeaders: {
        Cookie: cookieA,
        Origin: "http://localhost:5173"
      }
    });

    const socketB = io("http://localhost:8000", {
      extraHeaders: {
        Cookie: cookieB,
        Origin: "http://localhost:5173"
      }
    });

    let bReceived = false;

    socketB.on("connect", () => {
      console.log("Socket B connected!");
      socketB.on("message:new", (data) => {
        console.log("Socket B received message:", data.content);
        bReceived = true;
      });
    });

    socketA.on("connect", () => {
      console.log("Socket A connected!");
      // Send message to B
      setTimeout(() => {
        socketA.emit("message:send", {
          receiver_id: userB_id,
          content: "Hello from User A!"
        });
        console.log("Socket A sent message.");
      }, 1000);
    });

    socketA.on("connect_error", (err) => console.error("A error:", err));
    socketB.on("connect_error", (err) => console.error("B error:", err));

    // Wait for message
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    socketA.disconnect();
    socketB.disconnect();

    if (bReceived) {
      console.log("TEST PASSED: Real-time messaging works!");
      process.exit(0);
    } else {
      console.error("TEST FAILED: Socket B did not receive the message.");
      process.exit(1);
    }

  } catch (err) {
    console.error("Test error:", err.response ? err.response.data : err.message);
    process.exit(1);
  }
}

runTest();
