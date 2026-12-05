// indikator SMA 20 / 50 || Simple Mobving Average
function calculateSMA(values, period) {
  const result = Array(values.length).fill(null);
  let sum = 0;

  for (let i = 0; i < values.length; i++) {
    sum += values[i];

    if (i >= period) {
      sum -= values[i - period];
    }

    if (i >= period - 1) {
      result[i] = sum / period;
    }
  }
  return result;
}

// indikator EMA 20 / 50 || Exponential Moving Average
function calculateEMA(values, period) {
  const result = Array(values.length).fill(null);

  if (values.length < period) {
    return result;
  }

  const multiplier = 2 / (period + 1);

  //Inisiasi EMA menggunakan SMA pertama.
  let previousEMA = values.slice(0, period).reduce((a, b) => a + b, 0) / period;

  result[period - 1] = previousEMA;

  for (let i = period; i < values.length; i++) {
    previousEMA = (values[i] - previousEMA) * multiplier + previousEMA;
    result[i] = previousEMA;
  }
  return result;
}

// indikator RSI 14 || Relative Strength Index
function calculateRSI(values, period) {
  const result = Array(values.length).fill(null);

  if (values.length < period) {
    return result;
  }

  let totalGain = 0;
  let totalLoss = 0;

  for (let i = 1; i <= period; i++) {
    const change = values[i] - values[i - 1];
    if (change > 0) {
      totalGain += change;
    } else {
      totalLoss -= change; // Loss is negative, so subtract to get positive value
    }
  }

  let averageGain = totalGain / period;
  let averageLoss = totalLoss / period;

  function getRSI(gain, loss) {
    if (gain === 0 && loss === 0) return 50; // Neutral RSI when no gains or losses
    if (loss === 0) return 100;
    if (gain === 0) return 0;

    const relativeStrength = gain / loss;
    return 100 - 100 / (1 + relativeStrength);
  }

  result[period] = getRSI(averageGain, averageLoss);

  for (let i = period + 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];

    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    averageGain = (averageGain * (period - 1) + gain) / period;

    averageLoss = (averageLoss * (period - 1) + loss) / period;

    result[i] = getRSI(averageGain, averageLoss);
  }

  return result;
}

// indikator MACD 12, 26, 9 || Moving Average Convergence Divergence
function calculateMACD(values) {
  const ema12 = calculateEMA(values, 12);
  const ema26 = calculateEMA(values, 26);

  const macdLine = values.map((_, i) => {
    if (ema12[i] === null || ema26[i] === null) {
      return null;
    }
    return ema12[i] - ema26[i];
  });

  // Signal line adalah EMA 9 dari MACD line.
  const macdSignal = Array(values.length).fill(null);
  const validMacd = [];

  for (let i = 0; i < macdLine.length; i++) {
    if (macdLine[i] !== null) {
      validMacd.push({
        index: i,
        value: macdLine[i],
      });
    }
  }

  if (validMacd.length >= 9) {
    const signalValues = calculateEMA(
      validMacd.map((item) => item.value),
      9,
    );

    validMacd.forEach((item, index) => {
      macdSignal[item.index] = signalValues[index];
    });
  }

  const macdHistogram = macdLine.map((value, i) => {
    if (value === null || macdSignal[i] === null) {
      return null;
    }

    return value - macdSignal[i];
  });

  return {
    macdLine,
    macdSignal,
    macdHistogram,
  };
}

// indikator ATR 14 || Average True Range
function calculateATR(candles, period = 14) {
  const result = Array(candles.length).fill(null);
  const trueRanges = [];

  for (let i = 0; i < candles.length; i++) {
    const high = candles[i].high;
    const low = candles[i].low;
    const previousClose = i > 0 ? candles[i - 1].close : null;

    let trueRange;

    if (previousClose === null) {
      trueRange = high - low;
    } else {
      trueRange = Math.max(high - low, Math.abs(high - previousClose), Math.abs(low - previousClose));
    }

    trueRanges.push(trueRange);
  }

  if (trueRanges.length < period) {
    return result;
  }

  // ATR pertama menggunakan rata-rata True Range.
  let previousATR = trueRanges.slice(0, period).reduce((sum, value) => sum + value, 0) / period;

  result[period - 1] = previousATR;

  // ATR berikutnya menggunakan Wilder smoothing.
  for (let i = period; i < trueRanges.length; i++) {
    previousATR = (previousATR * (period - 1) + trueRanges[i]) / period;

    result[i] = previousATR;
  }

  return result;
}

/**
 * Menghitung seluruh indikator teknikal.
 *
 * Input candles harus berurutan dari tanggal terlama
 * ke tanggal terbaru.
 */

export function calculateTechnicalIndicators(candles) {
  if (!Array.isArray(candles) || candles.length === 0) {
    return [];
  }

  const closes = candles.map((candle) => Number(candle.close));
  const normalizedCandles = candles.map((candle) => ({
    high: Number(candle.high),
    low: Number(candle.low),
    close: Number(candle.close),
  }));

  const sma20 = calculateSMA(closes, 20);
  const sma50 = calculateSMA(closes, 50);

  const ema12 = calculateEMA(closes, 12);
  const ema26 = calculateEMA(closes, 26);

  const rsi14 = calculateRSI(closes, 14);

  const macd = calculateMACD(closes);
  const atr14 = calculateATR(normalizedCandles, 14);

  return candles.map((candle, index) => ({
    indicatorDate: candle.trade_date,
    sma20: sma20[index],
    sma50: sma50[index],
    ema12: ema12[index],
    ema26: ema26[index],
    rsi14: rsi14[index],
    macdLine: macd.macdLine[index],
    macdSignal: macd.macdSignal[index],
    macdHistogram: macd.macdHistogram[index],
    atr14: atr14[index],
  }));
}
