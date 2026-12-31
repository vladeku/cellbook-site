// The cells of the page run as they come into view, and again on a tap at
// their brackets. Without this script everything is there from the start.
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const run = cell => {
  if (cell.dataset.state === "running") return;
  cell.dataset.state = "running";
  setTimeout(() => { cell.dataset.state = "done"; }, calm ? 0 : 850);
};

const cells = [...document.querySelectorAll(".cell")];
const seen = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    seen.unobserve(target);
    run(target.parentElement);
  }
}, { rootMargin: "0px 0px -22% 0px" });

// The scenes play in a loop while they are on the screen: the step, how long
// it lasts and, at some, which finger taps. With Reduce Motion each stands
// still at the step the page gives it.
const SCENES = [
  [[0, 1200], [1, 1000], [1, 800, 1], [2, 1600], [3, 4400]],
  [[0, 900], [0, 800, 1], [1, 1500], [2, 1000], [3, 4400]],
  [[0, 900], [0, 800, 1], [1, 2600], [1, 800, 2], [2, 3400]],
  [[0, 1500], [0, 800, 1], [1, 2100], [2, 1600], [2, 800, 2], [3, 3200]],
  [[0, 900], [0, 800, 1], [1, 1400], [2, 1200], [3, 4400]],
  [[0, 1700], [0, 800, 1], [1, 1700], [2, 4600]],
];
const replay = new Map();
if (!calm) cells.forEach((cell, index) => {
  const scene = cell.querySelector(".scene"), steps = SCENES[index];
  let showing = 0;
  const play = async () => {
    const mine = ++showing;
    for (let i = 0; mine === showing; i++) {
      const [step, length, tap = 0] = steps[i % steps.length];
      scene.dataset.step = step;
      scene.dataset.tap = tap;
      await new Promise(next => setTimeout(next, length));
    }
  };
  scene.dataset.step = 0;
  replay.set(cell, play);
  new IntersectionObserver(([entry]) => {
    scene.classList.toggle("live", entry.isIntersecting);
    if (entry.isIntersecting) play();
    else showing++;
  }, { threshold: .3 }).observe(scene);
});

const again = document.querySelector(".cells").dataset.again ?? "Run cell % again";
for (const cell of cells) {
  const mark = document.createElement("button");
  mark.type = "button";
  mark.className = "mark";
  mark.setAttribute("aria-label", again.replace("%", cell.dataset.cell));
  mark.innerHTML = `<svg><use href="#brackets"/></svg><svg class="turn"><use href="#star"/></svg>
    <svg class="play" viewBox="0 0 10 10"><path d="M2 .8v8.400l7-4.200z"/></svg><b>${cell.dataset.cell}</b>`;
  cell.prepend(mark);
  mark.addEventListener("click", () => {
    run(cell);
    replay.get(cell)?.();
  });
  cell.dataset.state = calm ? "done" : "idle";
  if (!calm) seen.observe(cell.querySelector(".scene"));
}

// The film plays only while the iPad is on the screen, and a phone, which
// shows no iPad, does not load it.
const video = document.querySelector("video");
if (!calm) new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) video.play().catch(() => {});
  else video.pause();
}).observe(video);
