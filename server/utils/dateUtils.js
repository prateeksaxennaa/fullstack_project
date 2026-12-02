// Consistent Asia/Kolkata YYYY-MM-DD date string regardless of server timezone
function getKolkataDateString(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() + 1 === m &&
    dt.getUTCDate() === d
  );
}

// Count calendar days inclusively using UTC midnight to prevent timezone shift bugs
function calculateInclusiveDays(startDateStr, endDateStr) {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ey, em, ed] = endDateStr.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
}

function getDaysInMonth(month, year) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Split a YYYY-MM-DD range across calendar years so year-boundary leaves check each year's balance
function splitDateRangeByYear(startDateStr, endDateStr) {
  const startYear = Number(startDateStr.slice(0, 4));
  const endYear = Number(endDateStr.slice(0, 4));
  const daysByYear = {};

  for (let year = startYear; year <= endYear; year += 1) {
    const yearStart = `${year}-01-01`;
    const yearEnd = `${year}-12-31`;
    const effectiveStart = startDateStr > yearStart ? startDateStr : yearStart;
    const effectiveEnd = endDateStr < yearEnd ? endDateStr : yearEnd;

    if (effectiveStart <= effectiveEnd) {
      daysByYear[year] = calculateInclusiveDays(effectiveStart, effectiveEnd);
    }
  }

  return daysByYear;
}

function getPaginationParams(query, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit };
}

module.exports = {
  getKolkataDateString,
  isValidDateString,
  calculateInclusiveDays,
  getDaysInMonth,
  splitDateRangeByYear,
  getPaginationParams,
};
