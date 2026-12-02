const MONTHS = {
  jan: 1,
  januari: 1,
  feb: 2,
  februari: 2,
  mar: 3,
  maret: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  juni: 6,
  jul: 7,
  juli: 7,
  aug: 8,
  agt: 8,
  agu: 8,
  agustus: 8,
  sep: 9,
  september: 9,
  oct: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  dec: 12,
  des: 12,
  desember: 12,
};

function formatDate(year, month, day) {
  // Validasi tanggal agar tidak menerima tanggal yang tidak valid
  const date = new Date(Date.UTC(year, month - 1, day));

  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`Invalid date: ${day}/${month}/${year}`);
  }

  const yyyy = String(year).padStart(4, "0");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}`;
}

// Konversi tahun dua digit menjadi empat digit
function normalizeYear(year) {
  if (year < 100) {
    return year <= 49 ? 2000 + year : 1900 + year;
  }

  return year;
}

// Normalisasi tanggal pencatatan
export function normalizeListingDate(value) {
  if (!value || !value.trim()) {
    return null;
  }

  const dateValue = value.trim();

  // Format MM/DD/YYYY
  const numericDate = dateValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);

  if (numericDate) {
    const month = Number(numericDate[1]);
    const day = Number(numericDate[2]);
    const year = normalizeYear(Number(numericDate[3]));

    return formatDate(year, month, day);
  }

  // Format: 09 Des 1997 atau 3-Apr-02
  const namedDate = dateValue.match(/^(\d{1,2})[\s-]+([a-zA-Z]+)[\s-]+(\d{2}|\d{4})$/);

  if (namedDate) {
    const day = Number(namedDate[1]);
    const month = MONTHS[namedDate[2].toLowerCase()];

    if (!month) {
      throw new Error(`Unknown month: ${namedDate[2]}`);
    }

    const year = normalizeYear(Number(namedDate[3]));

    return formatDate(year, month, day);
  }

  throw new Error(`Unsupported date format: ${dateValue}`);
}

// Normalisasi jumlah saham
export function normalizeListedShares(value) {
  if (value === null || value === undefined || value.trim() === "") {
    return null;
  }

  // Titik pada file Daftar Saham merupakan pemisah ribuan
  const normalized = value.replace(/\./g, "").trim();
  const result = Number(normalized);

  if (!Number.isSafeInteger(result)) {
    throw new Error(`Invalid listed shares: ${value}`);
  }

  return result;
}

// Normalisasi angka, termasuk scientific notation
export function normalizeNumber(value) {
  if (value === null || value === undefined || value.trim() === "") {
    return null;
  }

  const result = Number(value.trim());

  if (!Number.isFinite(result)) {
    throw new Error(`Invalid numeric value: ${value}`);
  }

  return result;
}

// Normalisasi teks
export function normalizeText(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const normalized = value.trim();

  return normalized === "" ? null : normalized;
}

// Normalisasi ticker
export function normalizeTicker(value) {
  return normalizeText(value)?.toUpperCase() ?? null;
}
