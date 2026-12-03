import dotenv from "dotenv";
import { getDailyHistory } from "../services/external-api-coid.service.js";
import fs from "node:fs/promises";

dotenv.config();

async function main() {
  try {
    const symbol = "BMRI";
    const result = await getDailyHistory(symbol);

    console.log("API Berhasil connect");

    await fs.writeFile(`data/imports/${symbol}-api-response.json`, JSON.stringify(result, null, 2), "utf8"); // ubah path destinasi sesuai kebutuhan

    console.log("Respons API berhasil disimpan!");
  } catch (error) {
    console.error("API Testing Failed:", error);
  }
}

main();
