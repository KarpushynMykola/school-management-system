import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Бекенд працює успішно!" });
});

app.listen(PORT, () => {
  console.log(`Сервер запущено на порту ${PORT}`);
});
