export function normalizeDailyPrice(row) {
  if (!row.date) {
    throw new Error("Daily price date is required");
  }

  return {
    tradeDate: row.date,
    unixDate: row.unix_date ?? null,

    open: row.open ?? null,
    high: row.high ?? null,
    low: row.low ?? null,
    close: row.close ?? null,

    volume: row.volume ?? null,
    lot: row.lot ?? null,
    value: row.value ?? null,
    frequency: row.frequency ?? null,

    foreignBuy: row.foreign_buy ?? null,
    foreignSell: row.foreign_sell ?? null,
    foreignNet: row.foreign_net ?? null,
    foreignFlow: row.foreign_flow ?? null,

    sharesOutstanding: row.shares_outstanding ?? null,
    dividend: row.dividend ?? null,
    freqAnalyzer: row.freq_analyzer ?? null,
    soxclose: row.soxclose ?? null,

    rawData: JSON.stringify(row),
  };
}
