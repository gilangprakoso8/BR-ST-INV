import pool from "./config/database.js";

async function main() {
  try {
    const connection = await pool.getConnection();

    console.log("MySQL connection successful!");

    connection.release();
  } catch (error) {
    console.error("Database connection failed:", error.message);
  } finally {
    await pool.end();
  }
}

main();
