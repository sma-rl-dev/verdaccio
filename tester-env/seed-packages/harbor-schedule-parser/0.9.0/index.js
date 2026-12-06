'use strict';

function parseScheduleCsv(text) {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  const columns = header.split(',').map((column) => column.trim());
  return rows
    .filter((row) => row.trim().length > 0)
    .map((row) => {
      const cells = row.split(',').map((cell) => cell.trim());
      return Object.fromEntries(columns.map((column, i) => [column, cells[i] ?? '']));
    });
}

function parseEdiInterchange(text) {
  // Minimal SMDG-style segment reader for berthing schedules.
  return text
    .split(/'/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)
    .map((segment) => {
      const [tag, ...elements] = segment.split('+');
      return { tag, elements };
    });
}

module.exports = { parseScheduleCsv, parseEdiInterchange };
