// Guard localStorage so restricted offline contexts or privacy modes never throw.
function loadMastered() {
  try {
    const raw = window.localStorage.getItem("hsk_mastered_v1");
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveMastered(set) {
  try {
    window.localStorage.setItem("hsk_mastered_v1", JSON.stringify([...set]));
  } catch {
    // Ignore storage write errors so study flow stays uninterrupted.
  }
}

function initApp() {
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

  const offlineModal = document.getElementById("offlineModal");
  const closeModalBtn = document.getElementById("closeModalBtn");

  function openOfflineNotice() {
    if (!offlineModal) return;
    offlineModal.classList.remove("is-hidden");
    if (closeModalBtn) closeModalBtn.focus();
  }

  function closeOfflineNotice() {
    if (!offlineModal) return;
    offlineModal.classList.add("is-hidden");
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      closeOfflineNotice();
    });
  }

  if (offlineModal) {
    offlineModal.addEventListener("click", (event) => {
      if (event.target === offlineModal) {
        closeOfflineNotice();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && offlineModal && !offlineModal.classList.contains("is-hidden")) {
      closeOfflineNotice();
    }
  });

  if (!cardBtn || !prevBtn || !nextBtn || !shuffleBtn || !masterBtn || !levelFilter) {
    openOfflineNotice();
    return;
  }

  function render() {
    const hasCards = deck.length > 0;
    prevBtn.disabled = deck.length <= 1;
    nextBtn.disabled = deck.length <= 1;
    shuffleBtn.disabled = deck.length <= 1;
    masterBtn.disabled = !hasCards;

    if (!hasCards) {
      delete cardBtn.dataset.level;
      cardMetaFront.textContent = "Empty";
      cardHanziFront.textContent = "No cards";
      cardMetaBack.textContent = "";
      cardHanziBack.textContent = "";
      cardPinyinBack.textContent = "";
      cardMeaningBack.textContent = "";
      cardBtn.classList.remove("is-flipped", "is-mastered");
      cardBtn.setAttribute("aria-pressed", "false");
      masterBtn.textContent = "Mark Mastered";
      progressText.textContent = "0 / 0 (Mastered: 0)";
      return;
    }

    const item = deck[index];
    const isMastered = mastered.has(item.id);
    const tag = `HSK ${item.level}${isMastered ? " · Mastered" : ""}`;

    cardBtn.dataset.level = String(item.level);
    cardMetaFront.textContent = tag;
    cardHanziFront.textContent = item.hanzi;

    cardMetaBack.textContent = tag;
    cardHanziBack.textContent = item.hanzi;
    cardPinyinBack.textContent = item.pinyin;
    cardMeaningBack.textContent = item.meaning;

    cardBtn.classList.toggle("is-flipped", showBack);
    cardBtn.classList.toggle("is-mastered", isMastered);
    cardBtn.setAttribute("aria-pressed", String(showBack));
    masterBtn.textContent = isMastered ? "Unmark Mastered" : "Mark Mastered";
    progressText.textContent = `${index + 1} / ${deck.length} (Mastered: ${mastered.size})`;
  }

  levelFilter.addEventListener("change", () => {
    const value = levelFilter.value;
    deck = value === "all" ? [...sourceData] : sourceData.filter((d) => String(d.level) === value);
    // Reset index and flip state on filter change so out-of-bounds indices and leaked answers cannot happen.
    index = 0;
    showBack = false;
    render();
  });

  shuffleBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (deck.length <= 1) return;
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    index = 0;
    showBack = false;
    render();
  });

  cardBtn.addEventListener("click", () => {
    if (deck.length === 0) return;
    showBack = !showBack;
    render();
  });

  prevBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (deck.length <= 1) return;
    index = (index - 1 + deck.length) % deck.length;
    showBack = false;
    render();
  });

  nextBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (deck.length <= 1) return;
    index = (index + 1) % deck.length;
    showBack = false;
    render();
  });

  masterBtn.addEventListener("click", (event) => {
    event.stopPropagation();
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
  // Open on every visit so users are reminded that localStorage is device-specific and erasable.
  openOfflineNotice();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}