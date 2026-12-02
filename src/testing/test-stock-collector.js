import { collectStocks } from "../collectors/stock.collector.js";
import pool from "../config/database.js";

async function main() {
  try {
    const result = await collectStocks();
    console.log("\nImport Summary:");
    console.log(result);
  } catch (error) {
    console.error("Error collecting stocks:", error);
  } finally {
    await pool.end();
  }
}

main();
