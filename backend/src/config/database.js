import mongoose from "mongoose";
import config from "./config.js";

export const isDatabaseReady = () =>
  mongoose.connection.readyState === 1;

export const connectDatabase = async () => {
  if (!config.mongoUri) {
    console.warn(
      "[database] MONGODB_URI is empty — API key management is disabled until it is configured."
    );

    return false;
  }

  try {
    await mongoose.connect(config.mongoUri, {
      dbName: config.mongoDbName,
      serverSelectionTimeoutMS: 8000
    });

    console.log(
      `[database] Connected to MongoDB (database: ${config.mongoDbName}).`
    );

    return true;
  } catch (error) {
    console.error(
      `[database] MongoDB connection failed: ${error.message}`
    );

    return false;
  }
};
