/* =========================
   RÉGLAGES
   Les textes des pages se trouvent dans index.html.
   ========================= */

const tracks = [
  {
    title: "I Thought I Saw Your Face Today — She & Him",
    src: "audio/face-today.mp3"
  },

  {
    title: "Loving Machine",
    src: "audio/loving-machine.mp3"
  }
];

// Le cri (durées en millisecondes)
const SCREAM_PAGES = 30;   // nombre de pages remplies de E
const SCREAM_HOLD = 1700;  // temps de lecture de « JE T'AIME »
const FASTEST = 65;        // délai entre deux pages au plus rapide
const SLOWEST = 850;       // délai entre deux pages à la fin

const NORMAL_TURN = 1000;  // durée normale d'une page qui tourne


/* =========================
   ÉLÉMENTS DU SITE
   ========================= */

const byId = id => document.getElementById(id);

const stage = byId("stage");
const book = byId("book");
const cover = byId("cover");
const openButton = byId("openBook");
const backButton = byId("backPage");
const nextButton = byId("nextPage");
const counter = byId("counter");

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");


/* =========================
   CRÉATION DES PAGES
   ========================= */

function createSheet(frontContent, backContent, className = "") {
  const sheet = document.createElement("div");
  sheet.className = `leaf sheet ${className}`;

  const front = document.createElement("div");
  front.className = "face sheet-front";
  if (frontContent) front.append(frontContent);

  const back = document.createElement("div");
  back.className = "face face-back sheet-back";
  if (backContent) back.append(backContent);

  sheet.append(front, back);
  book.insertBefore(sheet, cover);

  return sheet;
}

// Récupère les textes écrits dans index.html
function readPages(id) {
  return [...byId(id).querySelectorAll("article")].map(article => {
    article.className = "content";

    article.querySelectorAll("p").forEach(p => {
      p.innerHTML = p.innerHTML.trim();
    });

    return article;
  });
}

const mix = (from, to, amount) => from + (to - from) * amount;

// Remplit une page de E. Le cri enfle, puis s'essouffle.
// progress va de 0 (début du cri) à 1 (fin du cri).
function createScream(progress) {
  const fading = Math.max(0, (progress - .55) / .45);

  const size = progress < .4
    ? mix(.13, .34, progress / .4)
    : mix(.34, .08, Math.min(1, (progress - .4) / .5));

  const fullPage = Math.ceil(2.6 / (size * size));
  const amount = Math.max(1, Math.round(fullPage * (1 - fading) ** 2.2));

  const scream = document.createElement("div");
  scream.className = "scream";
  scream.setAttribute("aria-hidden", "true");
  scream.style.setProperty("--size", size.toFixed(3));
  scream.style.setProperty("--tilt", `${(Math.random() * 8 - 4).toFixed(1)}deg`);
  scream.style.opacity = mix(1, .45, fading);
  // Fin du cri : les E deviennent un murmure
  const whisper = fading > .6;
  scream.classList.toggle("is-whisper", whisper);
  scream.textContent = (whisper ? "e" : "E").repeat(amount);

  return scream;
}

const before = readPages("pagesBefore").map(text => createSheet(text));

const shout = readPages("pageShout").map(text =>
  createSheet(text, createScream(0), "shout")
);

const screams = Array.from({ length: SCREAM_PAGES }, (_, i) => {
  const progress = i / (SCREAM_PAGES - 1);
  const isLast = i === SCREAM_PAGES - 1;

  return createSheet(
    createScream(progress),
    isLast ? null : createScream(progress),
    "scream-sheet"
  );
});

const after = readPages("pagesAfter").map(text => createSheet(text));

const sheets = [...before, ...shout, ...screams, ...after];

// La couverture se comporte comme la toute première feuille
const leaves = [cover, ...sheets];

const shoutPage = before.length;
const lastPage = sheets.length - 1;
const afterPage = Math.min(shoutPage + 1 + SCREAM_PAGES, lastPage);


/* =========================
   AFFICHAGE DU LIVRE
   ========================= */

let page = 0;
let opened = false;
let screaming = false;

// Heure à laquelle chaque feuille aura fini de tourner
const movingUntil = leaves.map(() => 0);
let cleanupTimer;

const turnedLeaves = () => opened ? page + 1 : 0;

// Seules les feuilles utiles restent affichées : le livre reste fluide
function showUsefulLeaves() {
  const now = performance.now();
  const turned = turnedLeaves();
  const still = i => movingUntil[i] <= now;

  let left = turned - 1;
  while (left > 0 && !still(left)) left--;

  let right = turned;
  while (right < leaves.length && !still(right)) right++;

  leaves.forEach((leaf, i) => {
    const useful =
      i === 0 || i === left || i === right || i === turned + 1 || !still(i);

    leaf.hidden = !useful;

    if (!useful) leaf.classList.remove("flip-forward", "flip-back");
  });
}

function render(duration = NORMAL_TURN) {
  const turned = turnedLeaves();
  const now = performance.now();

  leaves.forEach((leaf, i) => {
    const isTurned = i < turned;
    const changed = leaf.classList.contains("is-turned") !== isTurned;

    if (changed && !leaf.hidden) {
      movingUntil[i] = now + duration + 60;
      leaf.style.setProperty("--time", `${duration}ms`);
      leaf.classList.toggle("flip-forward", isTurned);
      leaf.classList.toggle("flip-back", !isTurned);
    }

    leaf.classList.toggle("is-turned", isTurned);

    // Ordre d'empilement : inversé une fois la feuille tournée
    leaf.style.setProperty("--depth", isTurned ? i + 1 : leaves.length - i);

    // Seule la feuille visible à droite est lue et cliquable
    leaf.inert = i !== turned;
  });

  showUsefulLeaves();
  clearTimeout(cleanupTimer);
  cleanupTimer = setTimeout(showUsefulLeaves, duration + 100);

  shout.forEach(sheet => {
    sheet.classList.toggle("is-shouting", opened && page === shoutPage);
  });

  book.classList.toggle("is-open", opened);

  byId("hint").hidden = opened;
  byId("pageNav").hidden = !opened;

  // Après la page 5, le compteur déborde : 6 / 5, 7 / 5...
  counter.setAttribute("aria-live", screaming ? "off" : "polite");
  counter.textContent = `${page + 1} / ${before.length}`;

  backButton.setAttribute(
    "aria-label",
    page === 0 ? "Fermer le livre" : "Page précédente"
  );

  nextButton.disabled = page === lastPage;
}

function goTo(target, duration) {
  page = target;
  render(duration);
}


/* =========================
   LE CRI
   ========================= */

// Change à chaque nouveau défilement : l'ancien s'arrête tout seul
let currentRun = 0;

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function scream() {
  const run = ++currentRun;
  screaming = true;

  goTo(shoutPage);
  await wait(NORMAL_TURN + SCREAM_HOLD);
  if (run !== currentRun) return;

  // Animations réduites : on passe directement à la suite
  if (reducedMotion.matches) {
    screaming = false;
    goTo(afterPage);
    return;
  }

  const firstPage = page;
  const distance = afterPage - firstPage;

  while (page < afterPage) {
    const progress = (page - firstPage) / distance;

    // Accélère au début, puis ralentit de plus en plus
    const speedUp = Math.max(0, 1 - progress / .15);
    const slowDown = Math.max(0, (progress - .55) / .45) ** 2;

    const pause =
      mix(FASTEST, 260, speedUp) + mix(0, SLOWEST - FASTEST, slowDown);
    const duration = mix(380, NORMAL_TURN, Math.max(speedUp * .5, slowDown));

    if (page + 1 === afterPage) screaming = false;

    goTo(page + 1, duration);
    await wait(pause);
    if (run !== currentRun) return;
  }
}

// Retour en arrière : les E se rembobinent jusqu'à la page 5
async function rewind() {
  const run = ++currentRun;
  const target = Math.max(0, shoutPage - 1);

  if (reducedMotion.matches) {
    goTo(target);
    return;
  }

  screaming = true;

  while (page > target) {
    if (page - 1 === target) screaming = false;

    goTo(page - 1, page - 1 === target ? 700 : 340);
    await wait(45);
    if (run !== currentRun) return;
  }
}


/* =========================
   OUVRIR, FERMER, TOURNER
   ========================= */

let musicStarted = false;

function openBook() {
  opened = true;
  render();
  nextButton.focus({ preventScroll: true });

  // La musique démarre à la première ouverture seulement
  if (!musicStarted) {
    musicStarted = true;
    play();
  }
}

function closeBook() {
  currentRun++;
  screaming = false;
  opened = false;
  goTo(0);
  openButton.focus({ preventScroll: true });
}

function turn(direction) {
  if (!opened || screaming) return;

  const target = page + direction;

  if (target < 0) {
    closeBook();
  } else if (target > lastPage) {
    return;
  } else if (direction > 0 && target === shoutPage) {
    scream();
  } else if (direction < 0 && page >= shoutPage && target < afterPage) {
    rewind();
  } else {
    goTo(target);
  }
}

openButton.addEventListener("click", openBook);
backButton.addEventListener("click", () => turn(-1));
nextButton.addEventListener("click", () => turn(1));


/* Clic sur la page de droite ou de gauche */

stage.addEventListener("click", e => {
  if (!opened || e.target.closest("button, a")) return;

  // Ne tourne pas la page si du texte est sélectionné
  if (String(getSelection())) return;

  const box = book.getBoundingClientRect();
  const fromSpine = e.clientX - box.left;

  const outside =
    Math.abs(fromSpine) > box.width ||
    e.clientY < box.top ||
    e.clientY > box.bottom;

  if (!outside) turn(fromSpine > 0 ? 1 : -1);
});


/* Navigation au clavier */

document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") turn(1);
  if (e.key === "ArrowLeft") turn(-1);
  if (e.key === "Escape" && opened) closeBook();
});


/* Glissement du doigt sur mobile */

let touchStart = null;

stage.addEventListener("touchstart", e => {
  const { clientX, clientY } = e.changedTouches[0];
  touchStart = { x: clientX, y: clientY };
}, { passive: true });

stage.addEventListener("touchend", e => {
  if (!touchStart) return;

  const { clientX, clientY } = e.changedTouches[0];
  const dx = clientX - touchStart.x;
  const dy = clientY - touchStart.y;
  touchStart = null;

  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    turn(dx < 0 ? 1 : -1);
  }
}, { passive: true });


/* =========================
   LECTEUR MUSICAL
   ========================= */

const audio = byId("audio");
const toggle = byId("toggle");

let track = 0;

function loadTrack() {
  audio.src = tracks[track].src;
  byId("track").textContent = tracks[track].title;
}

function play() {
  audio.play().catch(() => {
    // Lecture refusée par le navigateur ou fichier absent :
    // le bouton lecture reste disponible.
  });
}

function changeTrack(delta) {
  track = (track + delta + tracks.length) % tracks.length;
  loadTrack();
  play();
}

function updatePlayer() {
  const playing = !audio.paused;

  toggle.classList.toggle("is-playing", playing);
  toggle.setAttribute(
    "aria-label",
    playing ? "Mettre en pause" : "Lire la musique"
  );
  byId("record").classList.toggle("is-playing", playing);
}

toggle.addEventListener("click", () => {
  musicStarted = true;

  if (audio.paused) play();
  else audio.pause();
});

byId("prev").addEventListener("click", () => changeTrack(-1));
byId("next").addEventListener("click", () => changeTrack(1));

audio.addEventListener("play", updatePlayer);
audio.addEventListener("pause", updatePlayer);
audio.addEventListener("ended", () => changeTrack(1));

audio.addEventListener("error", () => {
  byId("track").textContent = "Musique indisponible";
  console.warn("Fichier audio introuvable ou illisible :", tracks[track].src);
  audio.pause();
  updatePlayer();
});


/* =========================
   DÉMARRAGE DU SITE
   ========================= */

loadTrack();
render();/* =========================
   TEXTE DES PAGES
   ========================= */

const pages = [
  {
    title: "Ayline",
    text: "je t'aime"
  },

  {
    title: "",
    text: "4"
  },

  {
    title: "",
    text: "4"
  },

  {
    title: "",
    text: "2"
  },

  {
    title: "",
    text: "7"
  }
];


/* =========================
   MUSIQUES
   ========================= */

const tracks = [
  {
    title: "I Thought I Saw Your Face Today — She & Him",
    src: "audio/face-today.mp3"
  },

  {
    title: "Loving Machine",
    src: "audio/loving-machine.mp3"
  }
];


/* =========================
   ÉLÉMENTS DU SITE
   ========================= */

const byId = id => document.getElementById(id);

const cover = byId("cover");
const paper = byId("paper");
const book = byId("book");

let page = 0;
let opened = false;
let turning = false;


/* =========================
   AFFICHAGE DES PAGES
   ========================= */

function renderPage() {
  byId("heading").textContent = pages[page].title;

  byId("content").textContent = pages[page].text;

  byId("counter").textContent =
    (page + 1) + " / " + pages.length;

  byId("backPage").disabled = page === 0;

  byId("nextPage").disabled =
    page === pages.length - 1;
}


/* =========================
   OUVERTURE DU LIVRE
   ========================= */

cover.addEventListener("click", () => {
  if (opened) return;

  opened = true;

  paper.hidden = false;

  renderPage();

  // Le livre ouvert se recentre
  book.classList.add("is-open");

  // La couverture tourne et reste à gauche
  cover.classList.add("opening");

  cover.tabIndex = -1;
  cover.setAttribute("aria-hidden", "true");

  // Démarrage de la musique
  tryPlay();
});


/* =========================
   TOURNER LES PAGES
   ========================= */

function turn(direction) {
  const target = page + direction;

  if (
    !opened ||
    turning ||
    target < 0 ||
    target >= pages.length
  ) {
    return;
  }

  turning = true;

  const leaf = document.createElement("div");

  leaf.className =
    "turn " +
    (direction > 0 ? "forward" : "reverse");

  leaf.setAttribute("aria-hidden", "true");

  book.appendChild(leaf);

  if (direction > 0) {
    setTimeout(() => {
      page = target;
      renderPage();
    }, 350);

  } else {
    page = target;
    renderPage();
  }

  setTimeout(() => {
    leaf.remove();
    turning = false;
  }, 800);
}


/* =========================
   FLÈCHES DES PAGES
   ========================= */

byId("backPage").onclick = () => {
  turn(-1);
};

byId("nextPage").onclick = () => {
  turn(1);
};


/* Navigation au clavier */

document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") {
    turn(1);
  }

  if (e.key === "ArrowLeft") {
    turn(-1);
  }
});


/* =========================
   LECTEUR MUSICAL
   ========================= */

const audio = byId("audio");
const toggle = byId("toggle");

let track = 0;


function loadTrack() {
  audio.src = tracks[track].src;

  byId("track").textContent =
    tracks[track].title;
}


function tryPlay() {
  audio.play().catch(() => {
    // Certains navigateurs exigent un clic.
    // Le bouton lecture reste disponible.
  });
}


function changeTrack(delta) {
  track =
    (track + delta + tracks.length) %
    tracks.length;

  loadTrack();

  tryPlay();
}


/* Lecture et pause */

toggle.onclick = () => {
  if (audio.paused) {
    tryPlay();

  } else {
    audio.pause();
  }
};


/* Musique précédente */

byId("prev").onclick = () => {
  changeTrack(-1);
};


/* Musique suivante */

byId("next").onclick = () => {
  changeTrack(1);
};


/* Lecture automatique du morceau suivant */

audio.addEventListener("ended", () => {
  changeTrack(1);
});


/* =========================
   ANIMATION DU VINYLE
   ========================= */

function updatePlayer() {
  toggle.textContent =
    audio.paused ? "▶" : "Ⅱ";

  toggle.setAttribute(
    "aria-label",
    audio.paused
      ? "Lire la musique"
      : "Mettre en pause"
  );

  document
    .querySelector(".record")
    .classList.toggle(
      "playing",
      !audio.paused
    );
}


audio.addEventListener("play", updatePlayer);

audio.addEventListener("pause", updatePlayer);


/* =========================
   DÉMARRAGE DU SITE
   ========================= */

loadTrack();

tryPlay();
