import dotenv from "dotenv";
import pool from "../config/database.js";
import { collectTechnicalIndicators } from "../collectors/technical-indicator.collector.js";

dotenv.config();

async function main() {
  try {
    await collectTechnicalIndicators({
      tickers: ["BMRI"],
    });
  } catch (error) {
    console.error("Error during technical indicator collection:", error);
  } finally {
    await pool.end();
  }
}

main();
