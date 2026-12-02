const BASE_URL = "https://use.api.co.id";

export const getDailyHistory = async (symbol, cursor = "") => {
  const url = new URL(`/idx/v2/chart/daily/${encodeURIComponent(symbol)}`, BASE_URL);

  url.searchParams.set("cursor", cursor);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "x-api-co-id": process.env.EXTERNAL_API_CO_ID,
      accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`API Request failed:${response.status} ${response.statusText} - Symbol: ${symbol}`);
  }

  const result = await response.json();

  if (!result.is_success) {
    throw new Error(`API Request failed: ${result.message} || API returned unsuccessful response - Symbol: ${symbol}`);
  }

  return result;
};
