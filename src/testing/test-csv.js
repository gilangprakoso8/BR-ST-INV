import { readCsv } from "../utils/csv-reader.js";

const files = ["data/imports/Daftar_Saham_20261130.csv", "data/imports/IDX_Stock_Screener_30Nov2026.csv"];

for (const file of files) {
  console.log("\n================================");
  console.log(`Testing file: ${file}`);
  console.log("================================");

  try {
    const records = readCsv(file);

    console.log("Total records:", records.length);
    console.log("Columns:", Object.keys(records[0] ?? {}));
    console.log("First record:", records[0]);
  } catch (error) {
    console.error(error.message);
  }
}
