import "dotenv/config";
import { createApp } from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST;

async function main() {
  await connectDB();
  const app = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`[server] FlowState API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
