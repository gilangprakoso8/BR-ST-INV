import path from "node:path";
import pool from "../config/database.js";
import { readCsv } from "../utils/csv-reader.js";

import { normalizeTicker, normalizeText, normalizeListingDate, normalizeListedShares } from "../utils/stock-normalizer.js";

const CSV_PATH = path.resolve(process.cwd(), "data/imports/Daftar_Saham_20261130.csv");

export async function collectStocks() {
  console.log("Starting stock collector...");

  // 1. Read CSV
  const rows = readCsv(CSV_PATH);

  console.log(`CSV records found: ${rows.length}`);

  // 2. Normalize and validate data
  const stocks = rows.map((row, index) => {
    try {
      const ticker = normalizeTicker(row["Kode"]);
      const companyName = normalizeText(row["Nama Perusahaan"]);

      if (!ticker) {
        throw new Error("Ticker is empty");
      }

      if (!companyName) {
        throw new Error("Company name is empty");
      }

      return {
        ticker,
        companyName,
        listingDate: normalizeListingDate(row["Tanggal Pencatatan"]),
        listedShares: normalizeListedShares(row["Saham"]),
        listingBoard: normalizeText(row["Papan Pencatatan"]),
      };
    } catch (error) {
      throw new Error(`Failed to normalize CSV row ${index + 2}: ${error.message}`);
    }
  });

  // 3. Insert/update database
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const sql = `
            INSERT INTO stocks (
                ticker,
                company_name,
                listing_date,
                listed_shares,
                listing_board
            )
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                company_name = VALUES(company_name),
                listing_date = VALUES(listing_date),
                listed_shares = VALUES(listed_shares),
                listing_board = VALUES(listing_board)
        `;

    for (const stock of stocks) {
      await connection.execute(sql, [stock.ticker, stock.companyName, stock.listingDate, stock.listedShares, stock.listingBoard]);
    }

    await connection.commit();

    console.log("Stock collector completed successfully.");
    console.log(`Total processed: ${stocks.length}`);

    return {
      totalRows: rows.length,
      processedRows: stocks.length,
    };
  } catch (error) {
    await connection.rollback();

    console.error("Stock collector failed:", error.message);
    throw error;
  } finally {
    connection.release();
  }
}
