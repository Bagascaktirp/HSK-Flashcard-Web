// Guard storage access so sandboxed iframes or strict privacy modes do not crash the UI.
function loadMastered() {
  try {
    const raw = window.localStorage.getItem("hsk_mastered_v1");
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveMastered(set) {
  try {
    window.localStorage.setItem("hsk_mastered_v1", JSON.stringify([...set]));
  } catch {
    // Ignore write failures in restricted offline contexts to keep study flow uninterrupted.
  }
}

const sourceData = Array.isArray(window.HSK_VOCAB) ? window.HSK_VOCAB : [];
const mastered = loadMastered();

let deck = [...sourceData];
let index = 0;
let showBack = false;

const levelFilter = document.getElementById("levelFilter");
const shuffleBtn = document.getElementById("shuffleBtn");
const cardBtn = document.getElementById("cardBtn");
const cardMetaFront = document.getElementById("cardMetaFront");
const cardHanziFront = document.getElementById("cardHanziFront");
const cardMetaBack = document.getElementById("cardMetaBack");
const cardHanziBack = document.getElementById("cardHanziBack");
const cardPinyinBack = document.getElementById("cardPinyinBack");
const cardMeaningBack = document.getElementById("cardMeaningBack");
const prevBtn = document.getElementById("prevBtn");
const masterBtn = document.getElementById("masterBtn");
const nextBtn = document.getElementById("nextBtn");
const progressText = document.getElementById("progressText");

function render() {
  if (deck.length === 0) {
    cardMetaFront.textContent = "Empty";
    cardHanziFront.textContent = "No cards";
    cardMetaBack.textContent = "";
    cardHanziBack.textContent = "";
    cardPinyinBack.textContent = "";
    cardMeaningBack.textContent = "";
    cardBtn.classList.remove("is-flipped", "is-mastered");
    progressText.textContent = "0 / 0";
    return;
  }

  const item = deck[index];
  const isMastered = mastered.has(item.id);
  const tag = `HSK ${item.level}${isMastered ? " · Mastered" : ""}`;

  cardMetaFront.textContent = tag;
  cardHanziFront.textContent = item.hanzi;

  cardMetaBack.textContent = tag;
  cardHanziBack.textContent = item.hanzi;
  cardPinyinBack.textContent = item.pinyin;
  cardMeaningBack.textContent = item.meaning;

  // Drive flip and mastered visuals via classes so CSS 3D transitions stay smooth without hiding faces.
  cardBtn.classList.toggle("is-flipped", showBack);
  cardBtn.classList.toggle("is-mastered", isMastered);
  cardBtn.setAttribute("aria-pressed", String(showBack));
  masterBtn.textContent = isMastered ? "Unmark Mastered" : "Mark Mastered";
  progressText.textContent = `${index + 1} / ${deck.length} (Mastered: ${mastered.size})`;
}

levelFilter.addEventListener("change", () => {
  const value = levelFilter.value;
  deck = value === "all" ? [...sourceData] : sourceData.filter((d) => String(d.level) === value);
  // Reset index and flip state on filter change so the user never lands out of bounds or leaks the answer.
  index = 0;
  showBack = false;
  render();
});

shuffleBtn.addEventListener("click", () => {
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  index = 0;
  showBack = false;
  render();
});

cardBtn.addEventListener("click", () => {
  showBack = !showBack;
  render();
});

prevBtn.addEventListener("click", () => {
  if (deck.length === 0) return;
  index = (index - 1 + deck.length) % deck.length;
  showBack = false;
  render();
});

nextBtn.addEventListener("click", () => {
  if (deck.length === 0) return;
  index = (index + 1) % deck.length;
  showBack = false;
  render();
});

masterBtn.addEventListener("click", () => {
  if (deck.length === 0) return;
  const id = deck[index].id;
  if (mastered.has(id)) {
    mastered.delete(id);
  } else {
    mastered.add(id);
  }
  saveMastered(mastered);
  render();
});

render();