const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const cookieParser = require("cookie-parser");
const http = require("http");
const socket = require("./socket");

dotenv.config();

const authRoutes = require("./modules/auth/routes");
const userRoutes = require("./modules/user/routes");
const courseRoutes = require("./modules/course/routes");
const lectureRoutes = require("./modules/lecture/routes");
const enrollmentRoutes = require("./modules/enrollment/routes");
const attendanceRoutes = require("./modules/attendance/routes");
const paymentRoutes = require("./modules/payment/routes");
const liveClassRoutes = require("./modules/liveClass/routes");
const teacherRoutes = require("./modules/teacher/routes");
const assignmentRoutes = require("./modules/assignment/routes");
const quizRoutes = require("./modules/quiz/routes");
const chatRoutes = require("./modules/chat/routes");
const notificationRoutes = require("./modules/notification/routes");
const reportRoutes = require("./modules/report/routes");
const categoryRoutes = require("./modules/category/routes");
const videoRoutes = require("./modules/video/routes");



const app = express();
// Improved CORS to dynamically allow all local network addresses & localhost
app.use(cors({ 
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    // allow all common local dev addresses
    const isLocal = origin.startsWith('http://localhost') || 
                   origin.startsWith('http://127.0.0.1') || 
                   origin.match(/^http:\/\/192\.168\.\d+\.\d+/) ||
                   origin.match(/^http:\/\/10\.\d+\.\d+\.\d+/);
                   
    if (isLocal) {
        callback(null, true);
    } else {
        callback(new Error('CORS blocked: Forbidden origin'));
    }
  }, 
  credentials: true 
}));
app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

if (require.main === module) {
  // MongoDB Connection
  console.log("Attempting to connect to MongoDB Atlas...");
  mongoose.connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 5000, 
  })
    .then(() => console.log("✅ MongoDB Atlas Connected Successfully"))
    .catch(err => {
      console.log("❌ MongoDB Connection Error:", err.message);
    });
}

app.use("/", authRoutes);
app.use("/user", userRoutes);
app.use("/course", courseRoutes);
app.use("/lecture", lectureRoutes);
app.use("/enrollment", enrollmentRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/payment", paymentRoutes);
app.use("/live-class", liveClassRoutes);
app.use("/teacher", teacherRoutes);
app.use("/assignment", assignmentRoutes);
app.use("/quiz", quizRoutes);
app.use("/chat", chatRoutes);
app.use("/notification", notificationRoutes);
app.use("/report", reportRoutes);
app.use("/category", categoryRoutes);
app.use("/video", videoRoutes);



if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  const server = http.createServer(app);
  
  // Initialize Socket.io
  const io = socket.init(server);
  io.on("connection", (socket) => {
    console.log("Client connected via WebSockets:", socket.id);
    
    // Allow clients to join their own personal ID room to receive specific notifications
    socket.on("join_room", (userId) => {
      if (userId) {
        socket.join(userId);
        console.log(`Socket ${socket.id} joined personal room: ${userId}`);
      }
    });

    socket.on("join_course_room", (courseId) => {
      if (courseId) {
        socket.join(`course_${courseId}`);
        console.log(`Socket ${socket.id} joined course room: course_${courseId}`);
      }
    });

    socket.on("leave_course_room", (courseId) => {
      if (courseId) {
         socket.leave(`course_${courseId}`);
         console.log(`Socket ${socket.id} left course room: course_${courseId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });

  server.listen(PORT, () => console.log(`Server running on port ${PORT} with WebSockets enabled`));
}

module.exports = app;
