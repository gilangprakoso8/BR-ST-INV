import path from "node:path";
import pool from "../config/database.js";
import { readCsv } from "../utils/csv-reader.js";

import { normalizeTicker, normalizeText, normalizeNumber } from "../utils/stock-normalizer.js";

const CSV_PATH = path.resolve(process.cwd(), "data/imports/IDX_Stock_Screener_30Nov2026.csv");

const SNAPSHOT_DATE = "2026-11-30";

function normalizeScreenerRow(row, index) {
  try {
    const ticker = normalizeTicker(row["Kode Saham"]);
    const companyName = normalizeText(row["Nama Perusahaan"]);

    if (!ticker) {
      throw new Error("Ticker is empty");
    }

    if (!companyName) {
      throw new Error("Company name is empty");
    }

    const indexCodes = [
      ...new Set(
        (row["Index"] || "")
          .split(",")
          .map((item) => normalizeText(item))
          .filter(Boolean),
      ),
    ];

    return {
      ticker,
      companyName,
      subindustryCode: normalizeText(row["Kode Subindustri"]),
      sector: normalizeText(row["Sektor"]),
      subsector: normalizeText(row["Subsektor"]),
      industry: normalizeText(row["Industri"]),
      subindustry: normalizeText(row["Subindustri"]),
      indexCodes,

      per: normalizeNumber(row["PER"]),
      pbv: normalizeNumber(row["PBV"]),
      roe: normalizeNumber(row["ROE %"]),
      roa: normalizeNumber(row["ROA %"]),
      der: normalizeNumber(row["DER"]),
      npm: normalizeNumber(row["NPM %"]),
      marketCap: normalizeNumber(row["Mkt Cap"]),
      totalRevenue: normalizeNumber(row["Total Rev"]),
      change4w: normalizeNumber(row["4-wk %Pr. Chg."]),
      change13w: normalizeNumber(row["13-wk %Pr. Chg."]),
      change26w: normalizeNumber(row["26-wk %Pr. Chg."]),
      change52w: normalizeNumber(row["52-wk %Pr. Chg."]),
      mtd: normalizeNumber(row["MTD"]),
      ytd: normalizeNumber(row["YTD"]),
    };
  } catch (error) {
    throw new Error(`Failed to normalize screener row ${index + 2}: ${error.message}`);
  }
}

export async function collectScreener() {
  console.log("Starting screener collector...");

  // 1. Read and normalize CSV
  const rows = readCsv(CSV_PATH);

  console.log(`CSV records found: ${rows.length}`);

  const screenerRows = rows.map(normalizeScreenerRow);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // 2. Collect unique classifications
    const classifications = new Map();

    for (const row of screenerRows) {
      if (row.subindustryCode && row.sector) {
        classifications.set(row.subindustryCode, {
          code: row.subindustryCode,
          sector: row.sector,
          subsector: row.subsector,
          industry: row.industry,
          subindustry: row.subindustry,
        });
      }
    }

    // 3. Insert/update classifications
    const classificationSql = `
            INSERT INTO stock_classifications (
                subindustry_code,
                sector,
                subsector,
                industry,
                subindustry
            )
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                sector = VALUES(sector),
                subsector = VALUES(subsector),
                industry = VALUES(industry),
                subindustry = VALUES(subindustry)
        `;

    for (const item of classifications.values()) {
      await connection.execute(classificationSql, [item.code, item.sector, item.subsector, item.industry, item.subindustry]);
    }

    // Get classification IDs
    const [classificationResults] = await connection.query(`
            SELECT classification_id, subindustry_code
            FROM stock_classifications
        `);

    const classificationMap = new Map(classificationResults.map((item) => [item.subindustry_code, item.classification_id]));

    // 4. Get existing stock IDs
    const [stockResults] = await connection.query(`
            SELECT stock_id, ticker
            FROM stocks
        `);

    const stockMap = new Map(stockResults.map((item) => [item.ticker, item.stock_id]));

    // 5. Insert/update stock screener snapshots
    const snapshotSql = `
            INSERT INTO stock_screener_snapshots (
                stock_id,
                ticker,
                company_name,
                classification_id,
                snapshot_date,
                \`per\`,
                pbv,
                roe_percent,
                roa_percent,
                der,
                npm_percent,
                market_cap,
                total_revenue,
                change_4w_percent,
                change_13w_percent,
                change_26w_percent,
                change_52w_percent,
                mtd,
                ytd
            )
            VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
            )
            ON DUPLICATE KEY UPDATE
                stock_id = VALUES(stock_id),
                company_name = VALUES(company_name),
                classification_id = VALUES(classification_id),
                \`per\` = VALUES(\`per\`),
                pbv = VALUES(pbv),
                roe_percent = VALUES(roe_percent),
                roa_percent = VALUES(roa_percent),
                der = VALUES(der),
                npm_percent = VALUES(npm_percent),
                market_cap = VALUES(market_cap),
                total_revenue = VALUES(total_revenue),
                change_4w_percent = VALUES(change_4w_percent),
                change_13w_percent = VALUES(change_13w_percent),
                change_26w_percent = VALUES(change_26w_percent),
                change_52w_percent = VALUES(change_52w_percent),
                mtd = VALUES(mtd),
                ytd = VALUES(ytd)
        `;

    for (const row of screenerRows) {
      const stockId = stockMap.get(row.ticker) ?? null;

      const classificationId = row.subindustryCode ? (classificationMap.get(row.subindustryCode) ?? null) : null;

      await connection.execute(snapshotSql, [
        stockId,
        row.ticker,
        row.companyName,
        classificationId,
        SNAPSHOT_DATE,
        row.per,
        row.pbv,
        row.roe,
        row.roa,
        row.der,
        row.npm,
        row.marketCap,
        row.totalRevenue,
        row.change4w,
        row.change13w,
        row.change26w,
        row.change52w,
        row.mtd,
        row.ytd,
      ]);

      // Update classification in master stock when matched
      if (stockId && classificationId) {
        await connection.execute(
          `UPDATE stocks
                     SET classification_id = ?
                     WHERE stock_id = ?`,
          [classificationId, stockId],
        );
      }
    }

    // 6. Collect unique index codes
    const indexCodes = [...new Set(screenerRows.flatMap((row) => row.indexCodes))];

    // 7. Insert/update stock indices
    for (const indexCode of indexCodes) {
      await connection.execute(
        `
                INSERT INTO stock_indices (index_code)
                VALUES (?)
                ON DUPLICATE KEY UPDATE
                    index_code = VALUES(index_code)
                `,
        [indexCode],
      );
    }

    // Get index IDs
    const [indexResults] = await connection.query(`
            SELECT index_id, index_code
            FROM stock_indices
        `);

    const indexMap = new Map(indexResults.map((item) => [item.index_code, item.index_id]));

    // 8. Get snapshot IDs for this import date
    const [snapshotResults] = await connection.execute(
      `
            SELECT snapshot_id, ticker
            FROM stock_screener_snapshots
            WHERE snapshot_date = ?
            `,
      [SNAPSHOT_DATE],
    );

    const snapshotMap = new Map(snapshotResults.map((item) => [item.ticker, item.snapshot_id]));

    // 9. Rebuild index mappings for this snapshot date
    await connection.execute(
      `
            DELETE mapping
            FROM stock_screener_index_map mapping
            INNER JOIN stock_screener_snapshots snapshot
                ON snapshot.snapshot_id = mapping.snapshot_id
            WHERE snapshot.snapshot_date = ?
            `,
      [SNAPSHOT_DATE],
    );

    for (const row of screenerRows) {
      const snapshotId = snapshotMap.get(row.ticker);

      if (!snapshotId) continue;

      for (const indexCode of row.indexCodes) {
        const indexId = indexMap.get(indexCode);

        if (!indexId) continue;

        await connection.execute(
          `
                    INSERT IGNORE INTO stock_screener_index_map (
                        snapshot_id,
                        index_id
                    )
                    VALUES (?, ?)
                    `,
          [snapshotId, indexId],
        );
      }
    }

    await connection.commit();

    const matchedStocks = screenerRows.filter((row) => stockMap.has(row.ticker)).length;

    console.log("Screener collector completed successfully.");
    console.log(`Total snapshots: ${screenerRows.length}`);
    console.log(`Matched stocks: ${matchedStocks}`);
    console.log(`Unmatched stocks: ${screenerRows.length - matchedStocks}`);
    console.log(`Classifications: ${classifications.size}`);
    console.log(`Unique indices: ${indexCodes.length}`);

    return {
      totalSnapshots: screenerRows.length,
      matchedStocks,
      unmatchedStocks: screenerRows.length - matchedStocks,
      classifications: classifications.size,
      indices: indexCodes.length,
    };
  } catch (error) {
    await connection.rollback();

    console.error("Screener collector failed:", error.message);
    throw error;
  } finally {
    connection.release();
  }
}
