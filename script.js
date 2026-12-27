/* =========================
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
