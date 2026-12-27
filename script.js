/* Modifie ces pages pour écrire ta lettre. */
const pages = [
  { title: "Eline", text: "je t'aime" },
  { title: "", text: "4" },
  { title: "", text: "4" },
  { title: "", text: "2" },
  { title: "", text: "7" }
];

/* Ajoute les trois autres fichiers dans audio/ et complète cette liste. */
const tracks = [
  { title: "I Thought I Saw Your Face Today — She & Him", src: "audio/face-today.mp3" },
  { title: "Loving Machine", src: "audio/loving-machine.mp3" }
];

const byId = id => document.getElementById(id);
const cover = byId("cover"), paper = byId("paper"), book = byId("book");
let page = 0, opened = false, turning = false;
function renderPage() {
  byId("heading").textContent = pages[page].title;
  byId("content").textContent = pages[page].text;
  byId("counter").textContent = (page + 1) + " / " + pages.length;
  byId("backPage").disabled = page === 0;
  byId("nextPage").disabled = page === pages.length - 1;
}
cover.addEventListener("click", () => {
  if (opened) return;
  opened = true;
  paper.hidden = false;
  renderPage();
  cover.classList.add("opening");
  setTimeout(() => { cover.hidden = true; cover.style.display = "none"; }, 950);
  tryPlay();
});
function turn(direction) {
  const target = page + direction;
  if (!opened || turning || target < 0 || target >= pages.length) return;
  turning = true;
  const leaf = document.createElement("div");
  leaf.className = "turn " + (direction > 0 ? "forward" : "reverse");
  leaf.setAttribute("aria-hidden", "true");
  book.appendChild(leaf);
  if (direction > 0) setTimeout(() => { page = target; renderPage(); }, 350);
  else { page = target; renderPage(); }
  setTimeout(() => { leaf.remove(); turning = false; }, 800);
}
byId("backPage").onclick = () => turn(-1);
byId("nextPage").onclick = () => turn(1);
document.addEventListener("keydown", e => {
  if (e.key === "ArrowRight") turn(1);
  if (e.key === "ArrowLeft") turn(-1);
});

const audio = byId("audio"), toggle = byId("toggle");
let track = 0;
function loadTrack() {
  audio.src = tracks[track].src;
  byId("track").textContent = tracks[track].title;
}
function tryPlay() { audio.play().catch(() => {}); }
function changeTrack(delta) {
  track = (track + delta + tracks.length) % tracks.length;
  loadTrack();
  tryPlay();
}
toggle.onclick = () => { if (audio.paused) tryPlay(); else audio.pause(); };
byId("prev").onclick = () => changeTrack(-1);
byId("next").onclick = () => changeTrack(1);
audio.addEventListener("ended", () => changeTrack(1));
function updatePlayer() {
  toggle.textContent = audio.paused ? "▶" : "Ⅱ";
  toggle.setAttribute("aria-label", audio.paused ? "Lire la musique" : "Mettre en pause");
  document.querySelector(".record").classList.toggle("playing", !audio.paused);
}
audio.addEventListener("play", updatePlayer);
audio.addEventListener("pause", updatePlayer);
loadTrack();
tryPlay();
