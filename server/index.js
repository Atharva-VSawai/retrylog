import mongoose from "mongoose";
import { app } from "./app.js";
import { Check } from "./model.js";
await mongoose.connect(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/retrylog",
  { serverSelectionTimeoutMS: 5000 },
);
await Check.init();
app.listen(Number(process.env.PORT || 4178), "127.0.0.1", () =>
  console.log("Retrylog at http://127.0.0.1:" + (process.env.PORT || 4178)),
);
