import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const classHistorySchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    name: { type: String, required: true },
    academicYear: { type: String, required: true },
    leftAt: { type: Date, default: Date.now },
    reason: {
      type: String,
      enum: ["promoted", "graduated", "transferred", "removed", "left"],
      required: true,
    },
  },
  { _id: false },
);

const studentSchema = new mongoose.Schema(
  {
    firstname: { type: String, required: true, trim: true },
    surname: { type: String, required: true, trim: true },
    patronymic: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    birthDate: {
      type: Date,
      required: true,
      min: [new Date("2008-01-01"), "Занадто рання дата народження"],
      max: [new Date(), "Дата народження не може бути в майбутньому"],
    },
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      default: null,
    },
    classHistory: { type: [classHistorySchema], default: [] },
    role: {
      type: String,
      default: "student",
    },
    status: {
      type: String,
      enum: ["active", "graduated", "left"],
      default: "active",
    },
    createdAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  },
);

studentSchema.index({ "classHistory.classId": 1 });

studentSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

studentSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model("Student", studentSchema);
