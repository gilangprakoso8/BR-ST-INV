import dotenv from "dotenv";
import { collectDailyPrices } from "../collectors/daily-price.collector.js";

dotenv.config();

async function main() {
  try {
    // Testing satu saham terlebih dahulu.
    await collectDailyPrices({
      tickers: ["BMRI"],
      excludeToday: true,
    });
  } catch (error) {
    console.error("Daily price collector test failed:", error);
    process.exitCode = 1;
  }
}

main();
