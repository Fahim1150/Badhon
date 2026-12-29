require("dotenv").config();

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");

const createAdmin = async () => {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100
  ) {
    throw new Error("ADMIN_NAME must contain between 2 and 100 characters");
  }

  if (
    typeof email !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new Error("ADMIN_EMAIL must be a valid email address");
  }

  if (typeof password !== "string" || password.length < 8) {
    throw new Error("ADMIN_PASSWORD must contain at least 8 characters");
  }

  const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/badhon";

  await mongoose.connect(mongoUri);

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    existingUser.name = name.trim();
    existingUser.password = await bcrypt.hash(password, 10);
    existingUser.role = "ADMIN";
    await existingUser.save();
    console.log(`Admin user updated: ${normalizedEmail}`);
  } else {
    await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
      role: "ADMIN",
    });
    console.log(`Admin user created: ${normalizedEmail}`);
  }

  await mongoose.disconnect();
};

createAdmin().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
