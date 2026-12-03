const BASE_URL = "https://use.api.co.id";

export const getDailyHistory = async (symbol, cursor = "") => {
  if (!process.env.EXTERNAL_API_CO_ID) {
    throw new Error("Environment variable 'EXTERNAL_API_CO_ID' is not set");
  }

  const url = new URL(`/idx/v2/chart/daily/${encodeURIComponent(symbol)}`, BASE_URL);

  if (cursor) {
    url.searchParams.append("cursor", cursor);
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-api-co-id": process.env.EXTERNAL_API_CO_ID,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();

  if (result.is_success !== true) {
    throw new Error(result.message || "API returned unsuccessful response");
  }

  const records = result.data?.data;
  const meta = result.data?.meta;

  if (!Array.isArray(records)) {
    throw new Error("Invalid API response: data.data is not an array");
  }

  if (!meta || !("cursor" in meta)) {
    throw new Error("Invalid API response: pagination metadata missing");
  }

  return {
    symbol,
    message: result.data.message,
    records,
    meta: {
      count: meta.count,
      cursor: meta.cursor,
      asOf: meta.as_of,
    },
  };
};
