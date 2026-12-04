import cron from "node-cron";
import { collectDailyPrices } from "../collectors/daily-price.collector.js";

let isRunning = false;

export function startDailyPriceJob() {
  // Setiap hari minggu jam 18.00 atau 6 sore
  cron.schedule(
    "0 18 * * 0",
    async () => {
      if (isRunning) {
        console.log("[Daily Price Job] Previous collection is still running. Skipping.");
        return;
      }

      isRunning = true;

      console.log("\n==================================");
      console.log("[Daily Price Job] Started");
      console.log(`[Daily Price Job] ${new Date().toISOString()}`);
      console.log("==================================\n");

      try {
        const summary = await collectDailyPrices({
          excludeToday: true,
        });

        console.log("\n[Daily Price Job] Completed");
        console.log("Summary:", summary);
      } catch (error) {
        console.error("[Daily Price Job] Failed:", error.message);
      } finally {
        isRunning = false;
      }
    },
    {
      timezone: "Asia/Jakarta",
    },
  );

  console.log("[Daily Price Job] Scheduler registered: Every Sunday at 18:00 WIB");
}
