import fs from "fs";
import { parse } from "csv-parse/sync";

export function readCsv(filePath) {
  try {
    const fileContent = fs.readFileSync(filePath, "utf-8");

    const records = parse(fileContent, {
      columns: true,
      delimiter: ",",
      bom: true,
      skip_empty_lines: true,
      trim: true,
      relax_column_count: false,
    });

    return records;
  } catch (error) {
    throw new Error(`Failed to read CSV file: ${filePath}. ${error.message}`);
  }
}
