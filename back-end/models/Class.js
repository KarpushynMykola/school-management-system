import mongoose from "mongoose";

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    academicYear: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{4}\/\d{4}$/, "Формат навчального року: 2025/2026"],
    },
    teacher_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active",
    },
    archivedAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

classSchema.index({ name: 1, academicYear: 1 }, { unique: true });

classSchema.index(
  { teacher_id: 1, academicYear: 1 },
  {
    unique: true,
    partialFilterExpression: { teacher_id: { $type: "objectId" } },
  },
);

classSchema.virtual("students", {
  ref: "Student",
  localField: "_id",
  foreignField: "classId",
});

classSchema.virtual("studentsCount", {
  ref: "Student",
  localField: "_id",
  foreignField: "classId",
  count: true,
});

export default mongoose.model("Class", classSchema);
