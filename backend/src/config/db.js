const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is not set");

  mongoose.set("strictQuery", true);

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    tls: true,
    tlsAllowInvalidCertificates: process.env.NODE_ENV !== "production",
  });

  mongoose.connection.on("error", (err) => console.error("MongoDB connection error:", err));
  mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));

  console.log("MongoDB connected:", mongoose.connection.name);
}

module.exports = { connectDB };
