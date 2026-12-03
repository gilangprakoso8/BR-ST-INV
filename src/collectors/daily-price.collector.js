import pool from "../config/database.js";
import { getDailyHistory } from "../services/external-api-coid.service.js";
import { normalizeDailyPrice } from "../utils/stock-price-normalize.js";

const DATA_SOURCE = "EXTERNAL_API_CO_ID";

/**
 * Mendapatkan data harga tanggal hari ini berdasarkan zona waktu jakarta
 **/

function getJakartaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Mengambil daftar saham yang akan diproses.
 * Jika tickers diberikan, collector menggunakan ticker tersebut
 * untuk keperluan testing atau pengambilan data tertentu.
 */
async function getTargetStocks(tickers = null) {
  let sql = `
        SELECT
            s.stock_id,
            s.ticker
        FROM stocks s
    `;

  const params = [];

  if (tickers?.length) {
    sql += `
            WHERE s.ticker IN (${tickers.map(() => "?").join(",")})
        `;
    params.push(...tickers);
  } else {
    sql += `
            INNER JOIN stock_watchlist w
                ON w.stock_id = s.stock_id
            WHERE w.is_active = 1
        `;
  }

  sql += " ORDER BY s.ticker";

  const [rows] = await pool.query(sql, params);
  return rows;
}

/**
 * Menyimpan sekumpulan daily price ke MySQL.
 */
async function saveDailyPrices(stock, records, excludeToday = true) {
  const today = getJakartaDate();

  const normalizedRecords = records
    .filter((record) => {
      if (!record.date) return false;

      // Pastikan format tanggal YYYY-MM-DD.
      if (!/^\d{4}-\d{2}-\d{2}$/.test(record.date)) {
        return false;
      }

      // Hindari menyimpan candle hari ini yang mungkin belum final.
      if (excludeToday && record.date >= today) {
        return false;
      }

      return true;
    })
    .map((record) => normalizeDailyPrice(record));

  if (normalizedRecords.length === 0) {
    return 0;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const sql = `
            INSERT INTO stock_daily_prices (
                stock_id,
                ticker,
                trade_date,
                api_unix_date,
                open_price,
                high_price,
                low_price,
                close_price,
                adjusted_close,
                volume,
                lot,
                value,
                frequency,
                foreign_buy,
                foreign_sell,
                foreign_net,
                foreign_flow,
                shares_outstanding,
                dividend,
                freq_analyzer,
                soxclose,
                data_source,
                raw_data
            )
            VALUES ?
            ON DUPLICATE KEY UPDATE
                stock_id = VALUES(stock_id),
                api_unix_date = VALUES(api_unix_date),
                open_price = VALUES(open_price),
                high_price = VALUES(high_price),
                low_price = VALUES(low_price),
                close_price = VALUES(close_price),
                adjusted_close = VALUES(adjusted_close),
                volume = VALUES(volume),
                lot = VALUES(lot),
                value = VALUES(value),
                frequency = VALUES(frequency),
                foreign_buy = VALUES(foreign_buy),
                foreign_sell = VALUES(foreign_sell),
                foreign_net = VALUES(foreign_net),
                foreign_flow = VALUES(foreign_flow),
                shares_outstanding = VALUES(shares_outstanding),
                dividend = VALUES(dividend),
                freq_analyzer = VALUES(freq_analyzer),
                soxclose = VALUES(soxclose),
                raw_data = VALUES(raw_data)
        `;

    const values = normalizedRecords.map((record) => [
      stock.stock_id,
      stock.ticker,
      record.tradeDate,
      record.unixDate,
      record.open,
      record.high,
      record.low,
      record.close,
      null, // API response belum menyediakan adjusted_close.
      record.volume,
      record.lot,
      record.value,
      record.frequency,
      record.foreignBuy,
      record.foreignSell,
      record.foreignNet,
      record.foreignFlow,
      record.sharesOutstanding,
      record.dividend,
      record.freqAnalyzer,
      record.soxclose,
      DATA_SOURCE,
      record.rawData,
    ]);

    await connection.query(sql, [values]);
    await connection.commit();

    return normalizedRecords.length;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Main collector.
 */
export async function collectDailyPrices({ tickers = null, excludeToday = true } = {}) {
  const stocks = await getTargetStocks(tickers);

  if (stocks.length === 0) {
    console.log("No stocks found for daily price collection.");
    return;
  }

  console.log(`Starting daily price collection for ${stocks.length} stock(s)...`);

  const summary = {
    totalStocks: stocks.length,
    success: 0,
    failed: 0,
    savedRecords: 0,
  };

  // Request dilakukan berurutan agar tidak membebani API.
  for (const stock of stocks) {
    try {
      console.log(`\nCollecting ${stock.ticker}...`);

      const result = await getDailyHistory(stock.ticker);

      if (result.meta?.cursor) {
        throw new Error("API returned a pagination cursor. Pagination is not implemented yet.");
      }

      const savedRecords = await saveDailyPrices(stock, result.records, excludeToday);

      summary.success++;
      summary.savedRecords += savedRecords;

      console.log(`${stock.ticker}: ${savedRecords} record(s) saved.`);
    } catch (error) {
      summary.failed++;

      console.error(`${stock.ticker}: collection failed - ${error.message}`);
    }
  }

  console.log("\n===== DAILY PRICE COLLECTION SUMMARY =====");
  console.log(`Total Stocks : ${summary.totalStocks}`);
  console.log(`Success      : ${summary.success}`);
  console.log(`Failed       : ${summary.failed}`);
  console.log(`Saved Records: ${summary.savedRecords}`);

  return summary;
}
