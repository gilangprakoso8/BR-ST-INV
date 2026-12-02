import dotenv from "dotenv";
import { getDailyHistory } from "../services/external-api-coid.service.js";

dotenv.config();

async function main() {
  try {
    const symbol = "BMRI";
    const result = await getDailyHistory(symbol);

    console.log("API Berhasil connect");
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error("API Testing Failed:", error);
  }
}

main();
