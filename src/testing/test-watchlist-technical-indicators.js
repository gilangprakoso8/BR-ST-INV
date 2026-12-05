import dotenv from "dotenv";
import pool from "../config/database.js";
import { collectTechnicalIndicators } from "../collectors/technical-indicator.collector.js";

dotenv.config();

async function main() {
  try {
    await collectTechnicalIndicators();
  } catch (error) {
    console.error("Testing failed, internal server error 500 ||", error);
  } finally {
    await pool.end();
  }
}

main();
