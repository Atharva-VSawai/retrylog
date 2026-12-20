import mongoose from "mongoose";

export const outcomes = ["passed", "retried", "failed"];
export const states = ["Watching", "Investigating", "Resolved"];
const run = new mongoose.Schema(
  {
    id: { type: String, required: true, maxlength: 48 },
    outcome: { type: String, required: true, enum: outcomes },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);
const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 100 },
    suite: { type: String, required: true, maxlength: 48 },
    key: { type: String, required: true, unique: true },
    status: { type: String, enum: states, default: "Watching" },
    owner: { type: String, default: "", maxlength: 40 },
    note: { type: String, default: "", maxlength: 500 },
    runs: [run],
  },
  { timestamps: true, optimisticConcurrency: true },
);

export const Check = mongoose.model("Check", schema);
export function text(value, max, optional = false) {
  if (
    typeof value !== "string" ||
    (!optional && !value.trim()) ||
    value.trim().length > max
  ) {
    throw Object.assign(new Error("Check required fields and length limits."), {
      status: 400,
    });
  }
  return value.trim();
}
export function record(check, body) {
  const id = text(body.id, 48);
  if (!outcomes.includes(body.outcome))
    throw Object.assign(new Error("Choose a valid result."), { status: 400 });
  if (check.runs.some((r) => r.id === id))
    throw Object.assign(
      new Error("This run is already logged for that test."),
      { status: 409 },
    );
  if (check.runs.length >= 500)
    throw Object.assign(new Error("This test has reached the 500 run limit."), {
      status: 409,
    });
  check.runs.push({ id, outcome: body.outcome });
  if (check.status === "Resolved" && body.outcome !== "passed")
    check.status = "Investigating";
}
