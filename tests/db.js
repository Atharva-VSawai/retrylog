import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { app } from "../server/app.js";
import { Check } from "../server/model.js";
export async function sandbox() {
  const dbName = "retrylog_test_" + randomUUID().replaceAll("-", "");
  await mongoose.connect(
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/retrylog",
    { dbName, serverSelectionTimeoutMS: 6000 },
  );
  await Check.init();
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  return {
    url: "http://127.0.0.1:" + server.address().port,
    async close() {
      server.close();
      if (mongoose.connection.name === dbName)
        await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    },
  };
}
