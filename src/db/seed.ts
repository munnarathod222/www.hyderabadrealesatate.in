import { ensureDbInitialized } from "./index";

async function main() {
  await ensureDbInitialized();
  console.log("PropMart database initialized and seeded with 10 Hyderabad properties.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
