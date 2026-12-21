import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const teacherSchema = new mongoose.Schema(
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
    phone: { type: String, trim: true, default: "" },
    subjects: [
      {
        type: String,
        trim: true,
      },
    ],
    role: {
      type: String,
      enum: ["teacher", "admin"],
      default: "teacher",
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
  },
  {
    timestamps: true,
    id: false,
    toJSON: { virtuals: true },
  },
);

teacherSchema.virtual("classes", {
  ref: "Class",
  localField: "_id",
  foreignField: "teacher_id",
});

teacherSchema.pre("save", async function () {
  if (!this.password || !this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

teacherSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

export default mongoose.model("Teacher", teacherSchema);
