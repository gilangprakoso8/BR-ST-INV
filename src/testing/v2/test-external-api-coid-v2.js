import dotenv from "dotenv";
import { getDailyHistory } from "../../services/external-api-coid.service.js";

dotenv.config();

async function main() {
  try {
    const symbol = "BMRI";
    const result = await getDailyHistory(symbol);

    console.log("API Connection Successful!");
    console.log("Symbol:", result.symbol);
    console.log("Message:", result.message);
    console.log("Total Records:", result.records.length);
    console.log("Metadata:", result.meta);

    console.log("Latest Record:");
    console.log(result.records[0]);

    console.log("Oldest Record:");
    console.log(result.records[result.records.length - 1]);
  } catch (error) {
    console.error("Api Testing failed", error);
  }
}

main();
