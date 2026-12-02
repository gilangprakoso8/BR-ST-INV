import { readCsv } from "../utils/csv-reader.js";

const stockList = readCsv("data/imports/Daftar_Saham_20261130.csv");

const stockScreener = readCsv("data/imports/IDX_Stock_Screener_30Nov2026.csv");

// Normalisasi ticker
function normalizeTicker(value) {
  return value?.trim().toUpperCase();
}

// Mengambil ticker dari kedua file
const stockTickers = stockList.map((row) => normalizeTicker(row["Kode"]));

const screenerTickers = stockScreener.map((row) => normalizeTicker(row["Kode Saham"]));

// Menggunakan Set untuk pencocokan
const stockSet = new Set(stockTickers);
const screenerSet = new Set(screenerTickers);

// Mencari ticker yang cocok
const matched = [...stockSet].filter((ticker) => screenerSet.has(ticker));

// Ticker hanya di daftar saham
const onlyInStockList = [...stockSet].filter((ticker) => !screenerSet.has(ticker));

// Ticker hanya di screener
const onlyInScreener = [...screenerSet].filter((ticker) => !stockSet.has(ticker));

// Mendeteksi duplikasi
function findDuplicates(tickers) {
  const seen = new Set();
  const duplicates = new Set();

  for (const ticker of tickers) {
    if (seen.has(ticker)) {
      duplicates.add(ticker);
    }

    seen.add(ticker);
  }

  return [...duplicates];
}

const duplicateStock = findDuplicates(stockTickers);
const duplicateScreener = findDuplicates(screenerTickers);

// Menampilkan hasil
console.log("\n========== STOCK MATCHING ==========");

console.log("Total Daftar Saham:", stockList.length);
console.log("Total IDX Screener:", stockScreener.length);
console.log("Matched unique ticker:", matched.length);

console.log("\n========== UNMATCHED ==========");

console.log("Only in Daftar Saham:", onlyInStockList.length, onlyInStockList.slice(0, 30));

console.log("Only in IDX Screener:", onlyInScreener.length, onlyInScreener.slice(0, 30));

console.log("\n========== DUPLICATES ==========");

console.log("Duplicate Daftar Saham:", duplicateStock);
console.log("Duplicate IDX Screener:", duplicateScreener);
