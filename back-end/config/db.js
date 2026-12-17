import mongoose from "mongoose";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("База даних успішно підключена!");
  } catch (err) {
    console.error("Помилка підключення до БД:", err.message);
    process.exit(1);
  }
};

export default connectDB;
