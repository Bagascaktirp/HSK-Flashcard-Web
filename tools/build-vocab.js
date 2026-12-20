// Read tools/shk-1-4.csv and generate js/vocab-data.js so the offline app gets a clean window.HSK_VOCAB array.
const fs = require("node:fs");
const path = require("node:path");

const inputPath = path.resolve("tools/hsk-1-4.csv");
const outputPath = path.resolve("js/vocab-data.js");

const raw = fs.readFileSync(inputPath, "utf8").trim();
const lines = raw.split(/\r?\n/).slice(1); // Skip header row: level,hanzi,pinyin,meaning

const seen = new Set();
const counters = { 1: 0, 2: 0, 3: 0, 4: 0 };
const items = [];

for (const line of lines) {
  if (!line.trim()) continue;
  const parts = line.split(",").map((s) => s.trim());
  if (parts.length !== 4) {
    throw new Error(`Invalid column count (expected 4): ${line}`);
  }

  const [levelRaw, hanzi, pinyin, meaning] = parts;
  const level = Number(levelRaw);

  if (![1, 2, 3, 4].includes(level) || !hanzi || !pinyin || !meaning) {
    throw new Error(`Invalid row values: ${line}`);
  }

  // Deduplicate within the same HSK level while keeping words that intentionally reappear across levels.
  const dedupeKey = `${level}:${hanzi}`;
  if (seen.has(dedupeKey)) continue;
  seen.add(dedupeKey);

  counters[level] += 1;
  const id = `hsk${level}-${String(counters[level]).padStart(4, "0")}`;
  items.push({ id, level, hanzi, pinyin, meaning });
}

const jsContent =
  "// Auto-generated offline vocabulary dataset. Edit tools/hsk-1-4.csv and re-run node tools/build-vocab.js.\n" +
  `window.HSK_VOCAB = ${JSON.stringify(items, null, 2)};\n`;

fs.writeFileSync(outputPath, jsContent, "utf8");
console.log(`Success! Generated ${items.length} entries into js/vocab-data.js`, counters);