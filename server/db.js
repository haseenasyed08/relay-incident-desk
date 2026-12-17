import { MongoClient } from "mongodb";
export const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/relay",
  { serverSelectionTimeoutMS: 4000 },
);
export const records = client.db().collection("incidents");
