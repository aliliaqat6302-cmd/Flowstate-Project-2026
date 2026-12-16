// Creates (or updates) a pre-verified user, bypassing the OTP email step.
// Handy for local testing: node src/scripts/createAdmin.js you@example.com yourpassword
import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB, disconnectDB } from "../config/db.js";
import User from "../models/User.js";

async function main() {
  const [, , email, password] = process.argv;
  if (!email || !password) {
    console.error("Usage: node src/scripts/createAdmin.js <email> <password>");
    process.exit(1);
  }

  await connectDB();

  const passwordHash = await bcrypt.hash(password, 10);
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.upsertAdmin(normalizedEmail, passwordHash);

  console.log(`User ready: ${user.email} (id: ${user.id})`);
  await disconnectDB();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
