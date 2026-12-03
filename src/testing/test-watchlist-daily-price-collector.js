import dotenv from "dotenv";
import { collectDailyPrices } from "../collectors/daily-price.collector.js";

dotenv.config();

async function main() {
  try {
    await collectDailyPrices({
      excludeToday: true,
    });
  } catch (error) {
    console.error("Watchlist collector test failed:", error);
    process.exitCode = 1;
  }
}

main();
