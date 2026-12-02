const mongoose = require("mongoose");
const env = require("./env");

mongoose.connection.on("error", (err) => {
  console.error("⚠️ MongoDB connection error:", err.message);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️ MongoDB disconnected. Attempting automatic reconnect...");
});

mongoose.connection.on("reconnected", () => {
  console.log("✅ MongoDB reconnected");
});

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!global.__mongooseConnPromise) {
    global.__mongooseConnPromise = mongoose
      .connect(env.mongoUri, {
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        heartbeatFrequencyMS: 10000,
      })
      .then((conn) => {
        console.log("✅ MongoDB Connected");
        return conn;
      })
      .catch((error) => {
        global.__mongooseConnPromise = null;
        console.error("❌ MongoDB Connection Failed:", error.message);
        throw error;
      });
  }

  return global.__mongooseConnPromise;
};

module.exports = connectDB;
