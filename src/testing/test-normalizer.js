import { readCsv } from "../utils/csv-reader.js";

import { normalizeListingDate, normalizeListedShares, normalizeNumber, normalizeText, normalizeTicker } from "../utils/stock-normalizer.js";

const stockList = readCsv("data/imports/Daftar_Saham_20261130.csv");

const stockScreener = readCsv("data/imports/IDX_Stock_Screener_30Nov2026.csv");

let dateErrors = [];
let shareErrors = [];
let screenerNumberErrors = [];

// Test Daftar Saham
for (const row of stockList) {
  try {
    normalizeListingDate(row["Tanggal Pencatatan"]);
    normalizeListedShares(row["Saham"]);
    normalizeTicker(row["Kode"]);
    normalizeText(row["Nama Perusahaan"]);
  } catch (error) {
    dateErrors.push({
      ticker: row["Kode"],
      date: row["Tanggal Pencatatan"],
      error: error.message,
    });
  }
}

// Test angka IDX Screener
const numericColumns = ["PER", "PBV", "ROE %", "ROA %", "DER", "Mkt Cap", "Total Rev", "4-wk %Pr. Chg.", "13-wk %Pr. Chg.", "26-wk %Pr. Chg.", "52-wk %Pr. Chg.", "NPM %", "MTD", "YTD"];

for (const row of stockScreener) {
  for (const column of numericColumns) {
    try {
      normalizeNumber(row[column]);
    } catch (error) {
      screenerNumberErrors.push({
        ticker: row["Kode Saham"],
        column,
        value: row[column],
        error: error.message,
      });
    }
  }
}

console.log("\n========== NORMALIZATION TEST ==========");

console.log("Stock records:", stockList.length);
console.log("Screener records:", stockScreener.length);

console.log("\nDate errors:", dateErrors.length);
console.log(dateErrors.slice(0, 20));

console.log("\nScreener number errors:", screenerNumberErrors.length);
console.log(screenerNumberErrors.slice(0, 20));

// Preview hasil normalisasi
const sampleStock = stockList[0];
const sampleScreener = stockScreener[0];

console.log("\n========== NORMALIZED PREVIEW ==========");

console.log({
  ticker: normalizeTicker(sampleStock["Kode"]),
  companyName: normalizeText(sampleStock["Nama Perusahaan"]),
  listingDate: normalizeListingDate(sampleStock["Tanggal Pencatatan"]),
  listedShares: normalizeListedShares(sampleStock["Saham"]),
});

console.log({
  ticker: normalizeTicker(sampleScreener["Kode Saham"]),
  PER: normalizeNumber(sampleScreener["PER"]),
  DER: normalizeNumber(sampleScreener["DER"]),
  marketCap: normalizeNumber(sampleScreener["Mkt Cap"]),
  totalRevenue: normalizeNumber(sampleScreener["Total Rev"]),
});
