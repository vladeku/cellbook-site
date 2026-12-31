// The viewer's controls on this page: a file comes from the button or a drop,
// stays in the browser, and shows in a shadow tree with styles of its own.

import { readNotebook, renderNotebook, NotebookError } from "./notebook.js";
import { words } from "./words.js";

const viewer = document.getElementById("viewer");
// The input accepts application/octet-stream, which to iOS means any file: Safari opens Files at once, without
// offering the photos, and an iPhone without a notebook app does not know the type of .ipynb.
const input = document.getElementById("viewer-file");
const message = document.getElementById("viewer-message");
const sheet = document.getElementById("viewer-sheet");
const name = document.getElementById("viewer-name");
const root = sheet.attachShadow({ mode: "open" });
let opening = 0;

const styles = document.createElement("link");
styles.rel = "stylesheet";
styles.href = "/open-ipynb/notebook.css";

async function open(file) {
  const turn = ++opening;
  message.textContent = "";
  try {
    const notebook = readNotebook(await file.text());
    if (turn !== opening) return;
    const page = document.createElement("div");
    page.className = "nb-page";
    if (!notebook.cells.length) page.textContent = words.noCells;
    root.replaceChildren(styles, page);
    name.textContent = file.name;
    viewer.dataset.state = "open";
    name.focus({ preventScroll: true });
    viewer.scrollIntoView({ block: "start" });
    for await (const part of renderNotebook(notebook)) {
      if (turn !== opening) return;
      page.append(part);
    }
  } catch (error) {
    if (turn !== opening) return;
    if (!(error instanceof NotebookError)) console.error(error);
    close();
    message.textContent = error instanceof NotebookError ? error.message : words.unreadable;
  }
}

function close() {
  opening++;
  delete viewer.dataset.state;
  root.replaceChildren();
}

input.addEventListener("change", () => {
  const [file] = input.files;
  if (file) open(file);
  // The same file again is a change too.
  input.value = "";
});

document.getElementById("viewer-close").addEventListener("click", () => {
  close();
  input.focus();
});

// A file dropped anywhere on the page opens here: the browser would download it.
let depth = 0;
const carriesFile = (event) => event.dataTransfer?.types.includes("Files");
const drag = (inside) => viewer.toggleAttribute("data-drop", inside);
addEventListener("dragenter", (event) => { if (carriesFile(event)) { depth++; drag(true); } });
addEventListener("dragleave", (event) => { if (carriesFile(event) && --depth <= 0) { depth = 0; drag(false); } });
addEventListener("dragover", (event) => { if (carriesFile(event)) event.preventDefault(); });
addEventListener("drop", (event) => {
  if (!carriesFile(event)) return;
  event.preventDefault();
  depth = 0;
  drag(false);
  const [file] = event.dataTransfer.files;
  if (file) open(file);
});

// Links to a heading: the browser doesn't look for one in a shadow tree.
root.addEventListener("click", (event) => {
  const anchor = event.target.closest?.('a[href^="#"]');
  if (!anchor) return;
  event.preventDefault();
  let id = anchor.getAttribute("href").slice(1);
  try { id = decodeURIComponent(id); } catch {}
  if (id) root.getElementById(id)?.scrollIntoView();
});

viewer.hidden = false;
// The browser looked for #viewer while it was still hidden.
if (location.hash === "#viewer") viewer.scrollIntoView();
