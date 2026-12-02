import { collectScreener } from "../collectors/screener.collector.js";
import pool from "../config/database.js";

async function main() {
  try {
    const result = await collectScreener();
    console.log("\nImport Summary:");
    console.log(result);
  } catch (error) {
    console.error("Error collecting screener data:", error);
  } finally {
    await pool.end();
  }
}

main();
