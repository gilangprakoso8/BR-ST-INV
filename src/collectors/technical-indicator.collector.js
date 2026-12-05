import pool from "../config/database.js";
import { calculateTechnicalIndicators } from "../indicators/technical-indicators.js";

const DATA_SOURCE = "EXTERNAL_API_CO_ID";

async function getTargetStocks(tickers = null) {
  let sql = `SELECT s.stock_id, s.ticker FROM  stocks s`;

  const params = [];

  if (tickers?.length) {
    sql += ` WHERE s.ticker IN (${tickers.map(() => "?").join(", ")})`;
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

async function getPriceHistory(stockId) {
  const sql = `
        SELECT
             DATE_FORMAT(trade_date, '%Y-%m-%d') AS trade_date,
             open_price,
             high_price,
             low_price,
             close_price
         FROM stock_daily_prices
        WHERE stock_id = ?
          AND data_source = ?
        ORDER BY trade_date ASC
    `;

  const [rows] = await pool.query(sql, [stockId, DATA_SOURCE]);

  return rows.map((row) => ({
    trade_date: row.trade_date,
    open: Number(row.open_price),
    high: Number(row.high_price),
    low: Number(row.low_price),
    close: Number(row.close_price),
  }));
}

async function saveIndicators(stock, indicators) {
  if (indicators.length === 0) {
    return 0;
  }

  const sql = `
        INSERT INTO stock_technical_indicators (
            stock_id,
            ticker,
            indicator_date,
            sma_20,
            sma_50,
            ema_12,
            ema_26,
            rsi_14,
            macd_line,
            macd_signal,
            macd_histogram,
            atr_14
        )
        VALUES ?
        ON DUPLICATE KEY UPDATE
            stock_id = VALUES(stock_id),
            sma_20 = VALUES(sma_20),
            sma_50 = VALUES(sma_50),
            ema_12 = VALUES(ema_12),
            ema_26 = VALUES(ema_26),
            rsi_14 = VALUES(rsi_14),
            macd_line = VALUES(macd_line),
            macd_signal = VALUES(macd_signal),
            macd_histogram = VALUES(macd_histogram),
            atr_14 = VALUES(atr_14)
    `;

  const values = indicators.map((item) => [stock.stock_id, stock.ticker, item.indicatorDate, item.sma20, item.sma50, item.ema12, item.ema26, item.rsi14, item.macdLine, item.macdSignal, item.macdHistogram, item.atr14]);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    await connection.query(sql, [values]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return indicators.length;
}

export async function collectTechnicalIndicators({ tickers = null } = {}) {
  const stocks = await getTargetStocks(tickers);

  const summary = {
    totalStocks: stocks.length,
    success: 0,
    failed: 0,
    savedRecords: 0,
  };

  if (stocks.length === 0) {
    console.log("No stocks found for technical indicator calculation.");
    return summary;
  }

  console.log(`Starting technical indicator calculation for ${stocks.length} stock(s)...`);

  for (const stock of stocks) {
    try {
      console.log(`\nCalculating ${stock.ticker}...`);

      const candles = await getPriceHistory(stock.stock_id);

      if (candles.length === 0) {
        console.log(`${stock.ticker}: No price history found.`);
        summary.failed++;
        continue;
      }

      const invalidCandle = candles.find((candle) => !Number.isFinite(candle.close) || !Number.isFinite(candle.high) || !Number.isFinite(candle.low) || candle.close <= 0 || candle.high < candle.low);

      if (invalidCandle) {
        throw new Error(`Invalid OHLC data on ${invalidCandle.trade_date}`);
      }

      const indicators = calculateTechnicalIndicators(candles);

      const savedRecords = await saveIndicators(stock, indicators);

      summary.success++;
      summary.savedRecords += savedRecords;

      console.log(`${stock.ticker}: ${savedRecords} indicator record(s) saved.`);
    } catch (error) {
      summary.failed++;

      console.error(`${stock.ticker}: calculation failed - ${error.message}`);
    }
  }

  console.log("\n===== TECHNICAL INDICATOR SUMMARY =====");
  console.log(`Total Stocks : ${summary.totalStocks}`);
  console.log(`Success      : ${summary.success}`);
  console.log(`Failed       : ${summary.failed}`);
  console.log(`Saved Records: ${summary.savedRecords}`);

  return summary;
}
