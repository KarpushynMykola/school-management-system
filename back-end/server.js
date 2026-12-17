import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";

// ---ROUTES---
import authRoutes from "./routes/AuthRoutes.js";
import teacherRoutes from "./routes/TeacherRoutes.js";
import classRouter from "./routes/ClassRoutes.js";
import studentRouter from "./routes/StudentRouter.js";
import adminRouter from "./routes/adminRoutes.js";

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/user", teacherRoutes);
app.use("/api/class", classRouter);
app.use("/api/student", studentRouter);
app.use("/api/admin", adminRouter);

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Сервер працює на http://localhost:${PORT}`);
  });
};

startServer();
