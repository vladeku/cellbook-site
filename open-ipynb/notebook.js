// A notebook as DOM nodes. Nothing in a notebook runs here: HTML goes through
// a list of allowed tags and attributes, node by node, and the page's
// Content-Security-Policy forbids scripts of others and any request.

import { toMathML, escapeHTML } from "./math.js";
import { words } from "./words.js";

/** What stops a file from opening, in words for the person. */
export class NotebookError extends Error {}

// Reading

const joined = (text) => (Array.isArray(text) ? text.join("") : typeof text === "string" ? text : "");

export function readNotebook(text) {
  const start = text.slice(0, 300).trimStart();
  if (!start) throw new NotebookError(words.empty);
  if (/^<(!doctype|html|\?xml)/i.test(start)) throw new NotebookError(words.webPage);
  if (start.startsWith("version https://git-lfs")) throw new NotebookError(words.pointer);
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    try {
      // Python writes NaN and Infinity, which JSON doesn't have.
      json = JSON.parse(text.replace(/"[^"\\]*(?:\\.[^"\\]*)*"|-?\bInfinity\b|\bNaN\b/g, (match) => (match[0] === '"' ? match : "null")));
    } catch {
      throw new NotebookError(start[0] === "{" ? words.damaged : words.notNotebook);
    }
  }
  const cells = Array.isArray(json?.cells) ? json.cells : Array.isArray(json?.worksheets) ? json.worksheets.flatMap((sheet) => sheet?.cells ?? []).map(fromVersion3) : null;
  if (!cells) throw new NotebookError(words.otherJSON);
  const metadata = json.metadata ?? {};
  const language = metadata.kernelspec?.language ?? metadata.language_info?.name ?? "python";
  return { cells: cells.filter((cell) => cell && typeof cell === "object"), isPython: /python|sage/i.test(String(language)) };
}

const VERSION_3_TYPES = { text: "text/plain", html: "text/html", svg: "image/svg+xml", png: "image/png", jpeg: "image/jpeg", latex: "text/latex", javascript: "application/javascript" };

/** Notebooks from before 2015 keep code, prompts and outputs under other names. */
function fromVersion3(cell) {
  if (cell?.cell_type === "heading") return { cell_type: "markdown", source: `${"#".repeat(cell.level || 1)} ${joined(cell.source)}` };
  if (cell?.cell_type !== "code") return cell;
  const outputs = (cell.outputs ?? []).map((output) => {
    if (output.output_type === "stream") return { output_type: "stream", name: output.stream, text: output.text };
    if (output.output_type === "pyerr") return { ...output, output_type: "error" };
    const data = {};
    for (const [key, type] of Object.entries(VERSION_3_TYPES)) if (output[key] != null) data[type] = output[key];
    return { output_type: "display_data", data };
  });
  return { cell_type: "code", source: cell.input, execution_count: cell.prompt_number, outputs };
}

// Building

const make = (tag, className, ...children) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
};

/** The notebook's nodes, a few cells at a time, so that a long one doesn't hold the page. */
export async function* renderNotebook({ cells, isPython }) {
  const context = { macros: new Map(), outputs: 0, isPython };
  let batch = document.createDocumentFragment();
  let started = performance.now();
  for (const cell of cells) {
    batch.append(renderCell(cell, context));
    if (performance.now() - started > 40) {
      yield batch;
      batch = document.createDocumentFragment();
      await new Promise((resolve) => setTimeout(resolve));
      started = performance.now();
    }
  }
  yield batch;
}

function renderCell(cell, context) {
  const source = joined(cell.source);
  if (cell.cell_type === "markdown") return make("section", "nb-cell nb-text", markdown(source, context, cell.attachments));
  if (cell.cell_type !== "code") return make("section", "nb-cell", make("pre", "nb-raw", source));
  const count = Number.isInteger(cell.execution_count) ? cell.execution_count : " ";
  const code = make("code");
  if (context.isPython) code.innerHTML = highlight(source);
  else code.textContent = source;
  const section = make("section", "nb-cell", make("div", "nb-prompt", `[${count}]`), make("pre", "nb-code", code));
  const outputs = mergeStreams(Array.isArray(cell.outputs) ? cell.outputs : []).map((output) => renderOutput(output, context)).filter(Boolean);
  if (outputs.length) section.append(make("div", "nb-outputs", ...outputs));
  return section;
}

// Outputs

function mergeStreams(outputs) {
  const merged = [];
  for (const output of outputs) {
    if (!output || typeof output !== "object") continue;
    const last = merged.at(-1);
    if (output.output_type === "stream" && last?.output_type === "stream" && last.name === output.name) last.text += joined(output.text);
    else merged.push(output.output_type === "stream" ? { ...output, text: joined(output.text) } : output);
  }
  return merged;
}

const withoutANSI = (text) => text.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]|\u001b\][^\u0007]*\u0007/g, "");

/** What a terminal would show: a line that a progress bar rewrote keeps its last state. */
function finalText(text) {
  text = withoutANSI(text);
  if (text.includes("\b")) for (let before; before !== text; ) { before = text; text = text.replace(/[^\n\b]\b/g, ""); }
  if (!text.includes("\r")) return text;
  return text.replace(/\r+\n/g, "\n").split("\n").map((line) => line.split("\r").filter(Boolean).at(-1) ?? "").join("\n");
}

const LONG = 60, SHOWN = 40;

/** Printed text. A long one shows its start and a button for the rest. */
function printed(text, className) {
  const pre = make("pre", className);
  const lines = text.replace(/\n$/, "").split("\n");
  if (lines.length <= LONG) {
    pre.textContent = lines.join("\n");
    return pre;
  }
  pre.textContent = lines.slice(0, SHOWN).join("\n");
  const button = make("button", "nb-more", words.showAll(lines.length.toLocaleString("en-US")));
  button.type = "button";
  button.addEventListener("click", () => {
    pre.textContent = lines.join("\n");
    pre.tabIndex = -1;
    pre.focus({ preventScroll: true });
    button.remove();
  });
  return make("div", "", pre, button);
}

function renderOutput(output, context) {
  switch (output.output_type) {
    case "stream": {
      const text = finalText(output.text);
      return text.trim() ? printed(text, output.name === "stderr" ? "nb-printed nb-stderr" : "nb-printed") : null;
    }
    case "error": {
      const title = [output.ename, output.evalue].map((part) => withoutANSI(joined(part))).filter(Boolean).join(": ");
      const trace = withoutANSI((output.traceback ?? []).join("\n"));
      return make("div", "nb-error", make("pre", "nb-error-title", title), ...(trace ? [printed(trace, "")] : []));
    }
    case "display_data":
    case "execute_result":
    case "update_display_data":
      return renderData(output.data ?? {}, output.metadata ?? {}, context);
  }
  return null;
}

const IMAGES = ["image/svg+xml", "image/png", "image/jpeg", "image/gif", "image/webp"];

function renderData(data, metadata, context) {
  const types = Object.keys(data);
  const html = joined(data["text/html"]);
  if (html) {
    const box = make("div", "nb-html");
    box.id = `nb-output-${++context.outputs}`;
    box.append(sanitize(html, { scope: `#${box.id}` }));
    if (isVisible(box)) return box;
  }
  if (data["text/markdown"]) return make("div", "nb-text", markdown(joined(data["text/markdown"]), context));
  if (data["text/latex"]) return make("div", "nb-text", latex(joined(data["text/latex"]), context));
  const type = IMAGES.find((type) => data[type]);
  if (type) {
    const image = picture(type, joined(data[type]));
    const size = metadata[type] ?? {};
    if (size.width > 0) image.width = size.width;
    image.alt = words.figure;
    return make("div", "nb-figure", image);
  }
  const chart = types.some((type) => type.startsWith("application/vnd.plotly")) || /plotly/i.test(html.slice(0, 5e6)) ? "Plotly" : types.some((type) => /vega/.test(type)) ? "Vega" : /bokeh/i.test(html) ? "Bokeh" : "";
  if (chart === "Plotly") return note(words.plotly);
  if (chart || /<script/i.test(html)) return note(words.interactive(chart));
  const text = joined(data["text/plain"]);
  if (/^<IPython\.core\.display\.\w+ object>$/.test(text)) return null;
  return text ? printed(withoutANSI(text), "nb-printed") : null;
}

const note = (text) => make("p", "nb-note", text);

const isVisible = (box) => box.querySelector("img, table, audio, video, hr, .nb-elsewhere") !== null || Array.from(box.childNodes).some((node) => hasText(node));
const hasText = (node) => (node.nodeType === Node.TEXT_NODE ? node.data.trim() !== "" : node.localName !== "style" && Array.from(node.childNodes).some(hasText));

function picture(type, data) {
  const image = make("img");
  image.src = type === "image/svg+xml" ? svgURL(data) : `data:${type};base64,${data.replace(/\s/g, "")}`;
  image.decoding = "async";
  return image;
}

// An SVG goes in as a picture: a browser runs no scripts in one and loads nothing for it.
const svgURL = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(/<svg/.test(svg) ? svg : decodeBase64(svg))}`;

function decodeBase64(text) {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));
  } catch {
    return "";
  }
}

// Markdown

const FORMULA = /(^(?:```+|~~~+)[\s\S]*?(?:^(?:```+|~~~+)[ \t]*$|$(?![\s\S])))|((?<!`)(`+)(?!`)(?:(?!\n\s*\n)[\s\S])*?[^`]\3(?!`))|\\\$|\$\$([\s\S]+?)\$\$|(\\begin\{(\w+\*?)\}[\s\S]*?\\end\{\6\})|\\\\\[([\s\S]+?)\\\\\]|\\\\\(([\s\S]+?)\\\\\)|\$((?:\\[\s\S]|[^$\\\n`]|\n(?!\s*\n))+?)\$(?!\d)/gm;
const PLACE = /\uE000(\d+)\uE001/g;

/** Markdown as Jupyter reads it: formulas come out first, so that _ and * inside them stay theirs. */
function markdown(source, context, attachments) {
  const formulas = [];
  const text = source.replace(/[\uE000\uE001]/g, "").replace(FORMULA, (whole, fence, code, _ticks, dollars, environment, _name, brackets, parens, inline) => {
    if (fence !== undefined || code !== undefined || whole === "\\$") return whole;
    formulas.push({ whole, tex: dollars ?? environment ?? brackets ?? parens ?? inline, display: inline === undefined && parens === undefined });
    return `\uE000${formulas.length - 1}\uE001`;
  });
  const fragment = sanitize(globalThis.marked.parse(text, { gfm: true }), { attachments, restore: (value) => value.replace(PLACE, (_, index) => formulas[index]?.whole ?? "") });
  placeFormulas(fragment, formulas, context);
  for (const heading of fragment.querySelectorAll("h1, h2, h3, h4, h5, h6")) heading.id ||= heading.textContent.trim().replace(/\s/g, "-");
  return fragment;
}

function latex(source, context) {
  const fragment = document.createDocumentFragment();
  const bare = source.trim().replace(/^\$\$?|\$\$?$/g, "").replace(/^\\[[(]|\\[\])]$/g, "");
  fragment.append(formula({ whole: source, tex: bare, display: true }, context));
  return fragment;
}

function placeFormulas(fragment, formulas, context) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const found = [];
  while (walker.nextNode()) if (walker.currentNode.data.includes("\uE000")) found.push(walker.currentNode);
  for (const node of found) {
    if (node.parentElement?.closest("pre, code")) {
      node.data = node.data.replace(PLACE, (_, index) => formulas[index]?.whole ?? "");
      continue;
    }
    node.replaceWith(...node.data.split(PLACE).map((piece, index) => (index % 2 ? formula(formulas[piece], context) : piece)));
  }
}

function formula({ whole, tex, display }, { macros }) {
  try {
    const template = document.createElement("template");
    template.innerHTML = toMathML(tex, display, macros);
    if (!display) return template.content;
    return make("span", "nb-formula", template.content);
  } catch {
    return make("code", "nb-latex", whole);
  }
}

// HTML

const TAGS = new Set("a abbr address article aside b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hr i ins kbd label li main mark nav ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr".split(" "));
// Gone with what is inside them. Other unknown tags leave their content.
const DROPPED = new Set("script noscript template button select textarea object embed applet head title link meta base canvas dialog map frame frameset".split(" "));
const ATTRIBUTES = new Set("align bgcolor border cellpadding cellspacing color colspan datetime dir face for headers height id lang open reversed rowspan scope size span start style title type valign value width".split(" "));

function sanitize(html, { attachments, scope, restore = (value) => value } = {}) {
  // The parsed document is inert: no scripts, no loading.
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const styles = Array.from(parsed.head.querySelectorAll("style"));
  const fragment = document.createDocumentFragment();
  const add = (parent, nodes) => { for (const node of nodes) { const copy = clean(node); if (copy) parent.append(copy); } };

  function clean(node) {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const tag = node.localName;
    if (tag === "svg") {
      const image = picture("image/svg+xml", new XMLSerializer().serializeToString(node));
      const width = parseFloat(node.getAttribute("width"));
      if (width > 0 && !node.getAttribute("width").includes("%")) image.width = width;
      image.alt = node.querySelector("title")?.textContent ?? "";
      return image;
    }
    if (DROPPED.has(tag)) return null;
    if (tag === "style") {
      if (!scope) return null;
      const style = document.createElement("style");
      // Nested under its own output, so that it restyles nothing else.
      style.textContent = `${scope} {\n${node.textContent}\n}`;
      return style;
    }
    if (tag === "img") {
      const copy = image(node);
      if (copy.localName !== "a" || !node.closest("a")) return copy;
      // A badge that is a link itself: "Open in Colab".
      return make("span", "nb-elsewhere", node.alt || words.picture);
    }
    if (tag === "iframe") return elsewhere(node.getAttribute("src"), words.page);
    if (tag === "audio" || tag === "video") return media(node, tag);
    if (tag === "input") {
      if (node.getAttribute("type") !== "checkbox") return null;
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = node.hasAttribute("checked");
      // The diagrams of scikit-learn unfold with checkboxes and CSS alone.
      if (scope) { box.id = node.id; box.className = node.className; } else box.disabled = true;
      return box;
    }
    if (!TAGS.has(tag)) {
      const content = document.createDocumentFragment();
      add(content, node.childNodes);
      return content;
    }
    const copy = document.createElement(tag);
    for (const { name, value } of node.attributes) {
      if (ATTRIBUTES.has(name) || name.startsWith("aria-")) copy.setAttribute(name, restore(value));
      else if (name === "class") copy.className = value.split(/\s+/).filter((part) => !part.startsWith("nb-")).join(" ");
    }
    if (tag === "a") link(copy, restore(node.getAttribute("href") ?? ""));
    add(copy, node.childNodes);
    if (tag === "table") return make("div", "nb-table", copy);
    return copy;
  }

  function image(node) {
    const source = restore(node.getAttribute("src") ?? "");
    let copy;
    if (source.startsWith("attachment:")) {
      let name = source.slice("attachment:".length);
      try { name = decodeURIComponent(name); } catch {}
      const forms = attachments?.[name] ?? {};
      const type = IMAGES.find((type) => forms[type]);
      if (!type) return elsewhere("", node.alt || name);
      copy = picture(type, joined(forms[type]));
    } else if (/^data:image\/(png|jpe?g|gif|webp|svg\+xml|bmp|avif)[;,]/i.test(source)) {
      copy = make("img");
      copy.src = source;
    } else {
      return elsewhere(source, node.alt || words.picture);
    }
    for (const name of ["width", "height", "style", "title", "align"]) if (node.hasAttribute(name)) copy.setAttribute(name, node.getAttribute(name));
    copy.alt = restore(node.alt);
    return copy;
  }

  add(fragment, styles);
  add(fragment, parsed.body.childNodes);
  return fragment;
}

function link(anchor, address) {
  if (address.startsWith("#")) anchor.setAttribute("href", address);
  else if (/^(https?:|mailto:)/i.test(address)) {
    anchor.href = address;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer nofollow";
  }
}

/** Stands for a picture or a page that isn't in the file. The viewer loads nothing from the web. */
function elsewhere(address, label) {
  if (/^https?:/i.test(address ?? "")) {
    const anchor = make("a", "nb-elsewhere", words.onSite(label, URL.parse?.(address)?.hostname ?? address.split("/")[2]));
    link(anchor, address);
    return anchor;
  }
  return make("span", "nb-elsewhere", words.missing(label, address?.slice(0, 80)));
}

function media(node, tag) {
  const source = [node, ...node.querySelectorAll("source")].map((part) => part.getAttribute("src")).find(Boolean) ?? "";
  if (!/^data:(audio|video)\//i.test(source)) return elsewhere(source, tag === "audio" ? words.sound : words.video);
  const copy = document.createElement(tag);
  copy.src = source;
  copy.controls = true;
  copy.playsInline = true;
  for (const name of ["width", "height"]) if (node.hasAttribute(name)) copy.setAttribute(name, node.getAttribute(name));
  return copy;
}

// Code colours, by the rules of PythonHighlighter.swift in the app

const KEYWORDS = new Set("and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield True False None".split(" "));
const TOKEN = /(?<comment>#.*)|(?<string>\b(?<prefix>[rbuft]{1,2})?(?:"""(?:\\[\s\S]|[^\\])*?(?:"""|$(?![\s\S]))|'''(?:\\[\s\S]|[^\\])*?(?:'''|$(?![\s\S]))|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?)|(?:"""(?:\\[\s\S]|[^\\])*?(?:"""|$(?![\s\S]))|'''(?:\\[\s\S]|[^\\])*?(?:'''|$(?![\s\S]))|"(?:\\[\s\S]|[^"\\\n])*"?|'(?:\\[\s\S]|[^'\\\n])*'?))|(?<number>(?<![\p{L}\p{N}_])(?:\d|\.\d)(?:[eE][+-]|[\p{L}\p{N}_.])*)|(?<decorator>(?<=^[ \t]*)@)|(?<word>[\p{L}_][\p{L}\p{N}_]*)|(?<operator>:=|[+\-*/%@&|^~<>=!]+)|(?<bracket>[[\]{}])/gimu;

function highlight(source) {
  let html = "", at = 0, defines = false;
  const mark = (kind, text) => `<span class="nb-${kind}">${escapeHTML(text)}</span>`;
  for (const match of source.matchAll(TOKEN)) {
    const text = match[0];
    const { comment, string, prefix, number, decorator, word, operator, bracket } = match.groups;
    html += escapeHTML(source.slice(at, match.index));
    at = match.index + text.length;
    if (comment !== undefined) html += mark("comment", text);
    else if (string !== undefined) html += mark(/f/i.test(prefix ?? "") ? "format" : "string", text);
    else if (number !== undefined) html += mark("number", text);
    else if (decorator !== undefined) html += mark("decorator", text);
    else if (bracket !== undefined) html += mark("bracket", text);
    else if (operator !== undefined) {
      const unpacks = /^\*\*?$/.test(text) && /(^|[\n\r,([{])[ \t]*$/.test(source.slice(Math.max(0, match.index - 200), match.index));
      html += text === "->" || unpacks ? escapeHTML(text) : mark("operator", text);
    } else if (word !== undefined) {
      if (defines) html += mark("definition", text);
      else if (source[match.index - 1] === ".") html += mark("property", text);
      else if (KEYWORDS.has(text)) html += mark("keyword", text);
      else html += escapeHTML(text);
      defines = !defines && (text === "def" || text === "class");
    }
  }
  return html + escapeHTML(source.slice(at));
}
