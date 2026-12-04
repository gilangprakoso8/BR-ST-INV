import dotenv from "dotenv";
import pool from "./config/database.js";
import { startDailyPriceJob } from "./jobs/daily-price.job.js";

dotenv.config();

async function main() {
  try {
    // Memastikan database dapat diakses.
    const connection = await pool.getConnection();
    console.log("Database connection successful!");
    connection.release();

    // Memulai scheduler.
    startDailyPriceJob();
  } catch (error) {
    console.error("Scheduler initialization failed:", error);
    await pool.end();
    process.exit(1);
  }
}

main();
