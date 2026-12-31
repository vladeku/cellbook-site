// LaTeX of a notebook as MathML, which the browser draws itself. Covers what
// MathJax formulas in notebooks use; `toMathML` throws on anything else, and
// the viewer then shows the LaTeX as it is written.

const GREEK = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "ϑ", iota: "ι", kappa: "κ", varkappa: "ϰ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", omicron: "ο", pi: "π", varpi: "ϖ", rho: "ρ", varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω" };
const CAPITAL_GREEK = { Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω" };
const LETTERS = { ell: "ℓ", hbar: "ℏ", imath: "ı", jmath: "ȷ", Re: "ℜ", Im: "ℑ", wp: "℘", aleph: "ℵ", partial: "∂", nabla: "∇", infty: "∞", emptyset: "∅", varnothing: "∅", top: "⊤", bot: "⊥", angle: "∠", degree: "°", dagger: "†", ddagger: "‡", hslash: "ℏ", triangle: "△", square: "□", Box: "□", blacksquare: "■", checkmark: "✓", star: "⋆", bigstar: "★", clubsuit: "♣", diamondsuit: "♢", heartsuit: "♡", spadesuit: "♠", ldots: "…", dots: "…", cdots: "⋯", dotsb: "⋯", dotsc: "…", dotsm: "⋯", vdots: "⋮", ddots: "⋱", forall: "∀", exists: "∃", nexists: "∄", neg: "¬", lnot: "¬", prime: "′", backslash: "\\", "%": "%", "$": "$", "#": "#", "&": "&", _: "_", S: "§", P: "¶", pounds: "£", copyright: "©" };
const OPERATORS = { times: "×", cdot: "⋅", div: "÷", pm: "±", mp: "∓", ast: "∗", circ: "∘", bullet: "∙", oplus: "⊕", ominus: "⊖", otimes: "⊗", odot: "⊙", oslash: "⊘", wedge: "∧", land: "∧", vee: "∨", lor: "∨", cap: "∩", cup: "∪", setminus: "∖", smallsetminus: "∖", sqcup: "⊔", sqcap: "⊓", uplus: "⊎", rtimes: "⋊", ltimes: "⋉", le: "≤", leq: "≤", leqslant: "⩽", ge: "≥", geq: "≥", geqslant: "⩾", ll: "≪", gg: "≫", lt: "<", gt: ">", ne: "≠", neq: "≠", equiv: "≡", approx: "≈", approxeq: "≊", sim: "∼", simeq: "≃", cong: "≅", propto: "∝", asymp: "≍", doteq: "≐", triangleq: "≜", coloneqq: "≔", prec: "≺", succ: "≻", preceq: "⪯", succeq: "⪰", in: "∈", notin: "∉", ni: "∋", subset: "⊂", supset: "⊃", subseteq: "⊆", supseteq: "⊇", subsetneq: "⊊", nsubseteq: "⊈", mid: "∣", nmid: "∤", parallel: "∥", perp: "⊥", vdash: "⊢", models: "⊨", therefore: "∴", because: "∵", to: "→", rightarrow: "→", gets: "←", leftarrow: "←", leftrightarrow: "↔", Rightarrow: "⇒", Leftarrow: "⇐", Leftrightarrow: "⇔", longrightarrow: "⟶", longleftarrow: "⟵", longleftrightarrow: "⟷", Longrightarrow: "⟹", Longleftarrow: "⟸", Longleftrightarrow: "⟺", implies: "⟹", impliedby: "⟸", iff: "⟺", mapsto: "↦", longmapsto: "⟼", hookrightarrow: "↪", hookleftarrow: "↩", uparrow: "↑", downarrow: "↓", updownarrow: "↕", Uparrow: "⇑", Downarrow: "⇓", nearrow: "↗", searrow: "↘", swarrow: "↙", nwarrow: "↖", rightharpoonup: "⇀", rightleftharpoons: "⇌", leadsto: "⇝", rightsquigarrow: "⇝", colon: ":" };
const BIG = { sum: "∑", prod: "∏", coprod: "∐", bigcup: "⋃", bigcap: "⋂", bigoplus: "⨁", bigotimes: "⨂", bigodot: "⨀", bigvee: "⋁", bigwedge: "⋀", bigsqcup: "⨆" };
const INTEGRALS = { int: "∫", iint: "∬", iiint: "∭", oint: "∮" };
const DELIMITERS = { "(": "(", ")": ")", "[": "[", "]": "]", "|": "|", "/": "/", "<": "⟨", ">": "⟩", "\\{": "{", "\\}": "}", "\\lbrace": "{", "\\rbrace": "}", "\\lbrack": "[", "\\rbrack": "]", "\\|": "‖", "\\Vert": "‖", "\\lVert": "‖", "\\rVert": "‖", "\\vert": "|", "\\lvert": "|", "\\rvert": "|", "\\mid": "|", "\\langle": "⟨", "\\rangle": "⟩", "\\lfloor": "⌊", "\\rfloor": "⌋", "\\lceil": "⌈", "\\rceil": "⌉", "\\lgroup": "(", "\\rgroup": ")", "\\backslash": "\\", "\\uparrow": "↑", "\\downarrow": "↓", ".": "" };
const FUNCTIONS = new Set("sin cos tan cot sec csc sinh cosh tanh coth arcsin arccos arctan log ln lg exp ker dim deg hom arg".split(" "));
const LIMITS = new Set("lim max min sup inf det gcd Pr limsup liminf argmax argmin".split(" "));
const SPACES = { ",": 0.167, ":": 0.222, ">": 0.222, ";": 0.278, "!": -0.167, " ": 0.25, quad: 1, qquad: 2, thinspace: 0.167, medspace: 0.222, thickspace: 0.278, enspace: 0.5, negthinspace: -0.167, enskip: 0.5 };
const ACCENTS = { hat: "^", widehat: "^", bar: "¯", overline: "‾", tilde: "~", widetilde: "~", vec: "→", overrightarrow: "→", overleftarrow: "←", dot: "˙", ddot: "¨", dddot: "⃛", check: "ˇ", acute: "´", grave: "`", breve: "˘", mathring: "˚", overbrace: "⏞" };
const STRETCHED = new Set(["widehat", "overline", "widetilde", "overrightarrow", "overleftarrow", "overbrace"]);
const FONTS = { mathbf: "bold", boldsymbol: "bolditalic", bm: "bolditalic", pmb: "bolditalic", mathbb: "double", Bbb: "double", mathcal: "script", mathscr: "script", mathfrak: "fraktur", mathsf: "sans", mathtt: "mono", mathrm: "normal", mathit: "italic", mathnormal: "italic", rm: "normal", bf: "bold", it: "italic", cal: "script", sf: "sans", tt: "mono", up: "normal" };
const OLD_FONTS = new Set(["rm", "bf", "it", "cal", "sf", "tt"]);
const TEXT = { text: "", textrm: "", mbox: "", hbox: "", textnormal: "", textbf: "font-weight:bold", textit: "font-style:italic", emph: "font-style:italic", texttt: "font-family:ui-monospace,monospace", textsf: "font-family:system-ui,sans-serif", textsc: "font-variant:small-caps" };
const STYLES = { displaystyle: ["true", 0], textstyle: ["false", 0], scriptstyle: ["false", 1], scriptscriptstyle: ["false", 2] };
// Where each alphabet starts among the Mathematical Alphanumeric Symbols:
// capitals, small letters, digits. Unicode put some letters elsewhere before.
const ALPHABETS = { bold: [0x1d400, 0x1d41a, 0x1d7ce], bolditalic: [0x1d468, 0x1d482, 0x1d7ce], script: [0x1d49c, 0x1d4b6], fraktur: [0x1d504, 0x1d51e], double: [0x1d538, 0x1d552, 0x1d7d8], sans: [0x1d5a0, 0x1d5ba, 0x1d7e2], mono: [0x1d670, 0x1d68a, 0x1d7f6] };
const ELSEWHERE = { script: { B: "ℬ", E: "ℰ", F: "ℱ", H: "ℋ", I: "ℐ", L: "ℒ", M: "ℳ", R: "ℛ", e: "ℯ", g: "ℊ", o: "ℴ" }, fraktur: { C: "ℭ", H: "ℌ", I: "ℑ", R: "ℜ", Z: "ℨ" }, double: { C: "ℂ", H: "ℍ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ" } };

export const escapeHTML = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Takes \newcommand, \def and \DeclareMathOperator out of a formula and keeps them in `macros`. */
function collectMacros(tex, macros) {
  const group = (from) => {
    while (/\s/.test(tex[from] ?? "")) from++;
    if (tex[from] !== "{") {
      const one = /^(?:\\[a-zA-Z]+|\\?[\s\S])/.exec(tex.slice(from));
      if (!one) throw new Error("macro");
      return [one[0], from + one[0].length];
    }
    let depth = 0;
    for (let i = from; i < tex.length; i++) {
      if (tex[i] === "\\") i++;
      else if (tex[i] === "{") depth++;
      else if (tex[i] === "}" && --depth === 0) return [tex.slice(from + 1, i), i + 1];
    }
    throw new Error("macro");
  };
  const start = /\\(newcommand|renewcommand|providecommand|DeclareMathOperator|def)(\*?)(?![a-zA-Z])/;
  for (let found; (found = start.exec(tex)); ) {
    let [name, end] = group(found.index + found[0].length);
    let count = 0;
    const args = /^\s*\[(\d)\]/.exec(tex.slice(end)) ?? (found[1] === "def" ? /^(?:#(\d))+/.exec(tex.slice(end)) : null);
    if (args) { count = Number(args[1]); end += args[0].length; }
    const body = group(end);
    const operator = found[1] === "DeclareMathOperator";
    macros.set(name.trim().slice(1), { count, body: operator ? `\\operatorname${found[2]}{${body[0]}}` : body[0] });
    tex = tex.slice(0, found.index) + " " + tex.slice(body[1]);
  }
  return tex;
}

const tokenize = (tex) => tex.replace(/(^|[^\\])%.*$/gm, "$1").match(/\\[a-zA-Z]+\*?|\\[\s\S]|\s+|\d+(?:\.\d+)?|[\s\S]/gu) ?? [];

class Parser {
  constructor(tex, macros) {
    this.tokens = tokenize(tex);
    this.at = 0;
    this.macros = macros;
    this.expansions = 0;
    this.font = null;
  }

  // Tokens

  peek() {
    while (/^\s+$/.test(this.tokens[this.at] ?? "")) this.at++;
    return this.tokens[this.at];
  }

  next() {
    const token = this.peek();
    this.at++;
    return token;
  }

  take(token) {
    if (this.peek() !== token) return false;
    this.at++;
    return true;
  }

  /** The source of `{…}`, spaces kept, or of the one token there. */
  raw() {
    if (this.peek() !== "{") {
      if (this.at >= this.tokens.length) throw new Error("argument");
      return this.next();
    }
    let depth = 0, text = "";
    for (; this.at < this.tokens.length; this.at++) {
      const token = this.tokens[this.at];
      if (token === "{" && depth++ === 0) continue;
      if (token === "}" && --depth === 0) { this.at++; return text; }
      text += token;
    }
    throw new Error("brace");
  }

  /** The source of an optional `[…]`. */
  option() {
    if (this.peek() !== "[") return null;
    let text = "", depth = 0;
    for (this.at++; this.at < this.tokens.length; this.at++) {
      const token = this.tokens[this.at];
      if (token === "{") depth++;
      if (token === "}") depth--;
      if (token === "]" && depth === 0) { this.at++; return text; }
      text += token;
    }
    throw new Error("bracket");
  }

  // Rows

  /** Nodes up to one of the `ends`, which stays unread. */
  nodes(ends) {
    const nodes = [];
    const font = this.font;
    for (let token; (token = this.peek()) !== undefined && !ends.includes(token); ) {
      if (token === "}" || token === "&" || token === "\\\\" || token === "\\cr" || token === "\\right" || token === "\\end") throw new Error(token);
      if (token.slice(1) in STYLES && token[0] === "\\") {
        this.at++;
        const [display, level] = STYLES[token.slice(1)];
        nodes.push({ html: `<mstyle displaystyle="${display}" scriptlevel="${level}">${this.row(ends)}</mstyle>` });
        break;
      }
      const node = this.scripts(this.atom());
      if (node) nodes.push(node);
    }
    this.font = font;
    return nodes;
  }

  row(ends) {
    return join(this.nodes(ends));
  }

  group() {
    if (this.take("{")) {
      const html = this.row(["}"]);
      if (!this.take("}")) throw new Error("brace");
      return html;
    }
    // Without braces only the first digit belongs: x^23 is x² and 3.
    const token = this.peek() ?? "";
    if (/^\d./.test(token)) this.tokens.splice(this.at, 1, token[0], token.slice(1));
    return this.atom()?.html ?? "<mrow></mrow>";
  }

  part(tex) {
    const parser = new Parser(tex, this.macros);
    parser.font = this.font;
    return parser.all();
  }

  all() {
    const html = this.row([]);
    if (this.peek() !== undefined) throw new Error("rest");
    return html;
  }

  scripts(node) {
    let sub = null, sup = null, primes = "", limits = node?.limits;
    for (;;) {
      const token = this.peek();
      if (token === "_" && sub === null) { this.at++; sub = this.group(); }
      else if (token === "^" && sup === null) { this.at++; sup = this.group(); }
      else if (token === "'") { this.at++; primes += "′"; }
      else if (token === "\\limits") { this.at++; limits = "always"; }
      else if (token === "\\nolimits") { this.at++; limits = undefined; }
      else break;
    }
    if (primes) sup = `<mrow><mo lspace="0" rspace="0">${primes}</mo>${sup ?? ""}</mrow>`;
    if (sub === null && sup === null) return node;
    const base = node?.html ?? "<mrow></mrow>";
    const tag = limits ? ["munder", "mover", "munderover"] : ["msub", "msup", "msubsup"];
    const html = sup === null ? `<${tag[0]}>${base}${sub}</${tag[0]}>`
      : sub === null ? `<${tag[1]}>${base}${sup}</${tag[1]}>`
      : `<${tag[2]}>${base}${sub}${sup}</${tag[2]}>`;
    return { ...node, html, ordinary: node?.ordinary ?? true };
  }

  // Atoms

  letter(text) {
    const font = this.font;
    if (!font || font === "italic") return ordinary(`<mi>${escapeHTML(text)}</mi>`);
    if (font === "normal") return ordinary(`<mi mathvariant="normal">${escapeHTML(text)}</mi>`);
    return ordinary(`<mi mathvariant="normal">${styled(text, font)}</mi>`);
  }

  atom() {
    const token = this.next();
    if (token === undefined) throw new Error("end");
    if (token === "{") {
      const nodes = this.nodes(["}"]);
      if (!this.take("}")) throw new Error("brace");
      return ordinary(join(nodes));
    }
    if (token[0] === "\\" && token.length > 1) return this.command(token.slice(1));
    if (/^\d/.test(token)) return ordinary(`<mn>${this.font ? styled(token, this.font) : token}</mn>`);
    if (/^\p{L}$/u.test(token)) {
      // \mathrm{MSE} is one word, not three letters side by side.
      if (this.font === "normal" || this.font === "sans" || this.font === "mono") {
        let word = token;
        while (/^\p{L}$/u.test(this.tokens[this.at] ?? "")) word += this.tokens[this.at++];
        return word.length > 1 ? { html: `<mi>${styled(word, this.font)}</mi>`, ordinary: true } : this.letter(word);
      }
      return this.letter(token);
    }
    if (token === "~") return space(0.25);
    if (token === "^" || token === "_") { this.at--; return null; }
    if (token === "-") return operator("−");
    if (token === "*") return operator("∗");
    if (token === "'") { this.at--; return null; }
    if ("()[]".includes(token)) return { html: `<mo stretchy="false">${token}</mo>`, opens: "([".includes(token) };
    if (token === "|" || token === "/") return { html: `<mo stretchy="false" lspace="0" rspace="0">${token}</mo>` };
    if (token === "." ) return ordinary("<mi>.</mi>");
    return operator(token);
  }

  command(name) {
    const macro = this.macros.get(name);
    if (macro) {
      if (++this.expansions > 500) throw new Error("macro");
      const args = Array.from({ length: macro.count }, () => this.raw());
      const body = macro.body.replace(/#(\d)/g, (_, n) => args[n - 1] ?? "");
      this.tokens.splice(this.at, 0, ...tokenize(body));
      if (this.tokens.length > 50000) throw new Error("macro");
      return null;
    }
    if (name.endsWith("*") && name !== "operatorname*") { this.tokens.splice(this.at, 0, "*"); name = name.slice(0, -1); }
    if (own(GREEK, name)) return this.letter(GREEK[name]);
    if (own(CAPITAL_GREEK, name)) return this.font ? this.letter(CAPITAL_GREEK[name]) : ordinary(`<mi mathvariant="normal">${CAPITAL_GREEK[name]}</mi>`);
    if (own(LETTERS, name)) return ordinary(`<mi mathvariant="normal">${escapeHTML(LETTERS[name])}</mi>`);
    if (own(OPERATORS, name)) return operator(OPERATORS[name]);
    if (own(BIG, name)) return { html: `<mo movablelimits="true">${BIG[name]}</mo>`, limits: "movable" };
    if (own(INTEGRALS, name)) return { html: `<mo>${INTEGRALS[name]}</mo>` };
    if (own(SPACES, name)) return space(SPACES[name]);
    if (/^\s$/.test(name)) return space(0.25);
    if (FUNCTIONS.has(name)) return { html: `<mi>${name}</mi>`, named: true };
    if (LIMITS.has(name)) return { html: `<mo movablelimits="true" lspace="0" rspace="0">${{ limsup: "lim sup", liminf: "lim inf", argmax: "arg max", argmin: "arg min" }[name] ?? name}</mo>`, limits: "movable", named: true };
    if (own(TEXT, name)) return ordinary(this.text(this.raw(), TEXT[name]));
    if (own(FONTS, name)) {
      const font = this.font;
      this.font = FONTS[name];
      if (OLD_FONTS.has(name)) return null;
      const html = this.group();
      this.font = font;
      return ordinary(html);
    }
    if (own(ACCENTS, name)) {
      const base = this.group();
      const stretchy = STRETCHED.has(name);
      return { html: `<mover${stretchy ? "" : ' accent="true"'}>${base}<mo stretchy="${stretchy}">${ACCENTS[name]}</mo></mover>`, ordinary: true, limits: name === "overbrace" ? "always" : undefined };
    }
    if (`\\${name}` in DELIMITERS) return { html: `<mo stretchy="false">${escapeHTML(DELIMITERS[`\\${name}`])}</mo>`, opens: /^(l|\{)/.test(name) };
    switch (name) {
      case "frac": case "dfrac": case "tfrac": case "cfrac": {
        const html = `<mfrac>${this.group()}${this.group()}</mfrac>`;
        return ordinary(name === "frac" ? html : `<mstyle displaystyle="${name !== "tfrac"}" scriptlevel="0">${html}</mstyle>`);
      }
      case "binom": case "dbinom": case "tbinom":
        return ordinary(`<mrow><mo>(</mo><mfrac linethickness="0">${this.group()}${this.group()}</mfrac><mo>)</mo></mrow>`);
      case "genfrac": {
        const [open, close, line] = [this.raw(), this.raw(), this.raw()];
        this.raw();
        return ordinary(`<mrow>${fence(open)}<mfrac${line.startsWith("0") ? ' linethickness="0"' : ""}>${this.group()}${this.group()}</mfrac>${fence(close)}</mrow>`);
      }
      case "sqrt": {
        const degree = this.option();
        const base = this.group();
        return ordinary(degree === null ? `<msqrt>${base}</msqrt>` : `<mroot>${base}${this.part(degree)}</mroot>`);
      }
      case "underline": return ordinary(`<munder>${this.group()}<mo stretchy="true">_</mo></munder>`);
      case "underbrace": return { html: `<munder>${this.group()}<mo stretchy="true">⏟</mo></munder>`, ordinary: true, limits: "always" };
      case "overset": case "stackrel": { const over = this.group(); return { html: `<mover>${this.group()}${over}</mover>` }; }
      case "underset": { const under = this.group(); return { html: `<munder>${this.group()}${under}</munder>`, named: true }; }
      case "xrightarrow": case "xleftarrow": {
        const under = this.option();
        const over = this.group();
        const arrow = `<mo stretchy="true">${name === "xrightarrow" ? "→" : "←"}</mo>`;
        const pad = (html) => `<mrow>${space(0.4).html}${html}${space(0.4).html}</mrow>`;
        return { html: under ? `<munderover>${arrow}${pad(this.part(under))}${pad(over)}</munderover>` : `<mover>${arrow}${pad(over)}</mover>` };
      }
      case "operatorname": case "operatorname*": {
        const word = this.raw().replace(/\\[,;: ]/g, " ").replace(/\\[a-zA-Z]+|[{}]/g, "");
        return name.endsWith("*") ? { html: `<mo movablelimits="true" lspace="0" rspace="0">${escapeHTML(word)}</mo>`, limits: "movable", named: true } : { html: `<mi mathvariant="normal">${escapeHTML(word)}</mi>`, named: true };
      }
      case "mathop": return { html: `<mrow>${this.group()}</mrow>`, limits: "movable", named: true };
      case "mathbin": case "mathrel": case "mathord": case "mathopen": case "mathclose": case "mathpunct": case "mathinner": case "boxed": case "fbox": case "smash": case "ensuremath": return ordinary(this.group());
      case "pmod": return ordinary(`<mrow>${space(0.5).html}<mo stretchy="false">(</mo><mi>mod</mi>${space(0.3).html}${this.group()}<mo stretchy="false">)</mo></mrow>`);
      case "bmod": case "mod": return { html: `<mo lspace="0.22em" rspace="0.22em">mod</mo>` };
      case "phantom": case "hphantom": case "vphantom": return ordinary(`<mphantom>${this.group()}</mphantom>`);
      case "hspace": case "hskip": case "mspace": case "kern": { const size = parseFloat(this.raw()); return space(Number.isFinite(size) ? Math.min(Math.max(size, -2), 4) : 0.3); }
      case "color": this.raw(); return null;
      case "textcolor": this.raw(); return ordinary(this.group());
      case "href": this.raw(); return ordinary(this.group());
      case "label": this.raw(); return null;
      case "nonumber": case "notag": case "hline": case "limits": case "nolimits": case "allowbreak": case "break": case "normalsize": case "large": case "small": case "bigskip": case "displaylimits": return null;
      case "tag": return ordinary(`<mrow>${space(2).html}<mtext>(${escapeHTML(this.raw())})</mtext></mrow>`);
      case "ref": case "eqref": return ordinary(`<mtext>(${escapeHTML(this.raw())})</mtext>`);
      case "not": {
        const next = this.atom();
        if (!next) throw new Error("not");
        return { ...next, html: next.html.replace(/(<\/m[a-z]+>)$/, "\u0338$1") };
      }
      case "substack": return ordinary(this.table(`${this.raw()}`, "center", true));
      case "left": return this.fenced();
      case "begin": return this.environment(this.raw());
      case "LaTeX": case "TeX": return ordinary(`<mtext>${name}</mtext>`);
    }
    const size = /^([bB]igg?)[lrm]?$/.exec(name);
    if (size) {
      const em = { big: 1.2, Big: 1.8, bigg: 2.4, Bigg: 3 }[size[1]];
      return { html: `<mo stretchy="true" symmetric="true" minsize="${em}em" maxsize="${em}em">${this.delimiter()}</mo>`, opens: name.endsWith("l") };
    }
    throw new Error(`\\${name}`);
  }

  text(source, style) {
    let html = "";
    // Text may hold formulas of its own: \text{if $x > 0$}.
    source.split(/(\$[^$]*\$)/).forEach((piece, index) => {
      if (index % 2) html += this.part(piece.slice(1, -1));
      else if (piece) html += `<mtext${style ? ` style="${style}"` : ""}>${escapeHTML(piece.replace(/\\([%$#&_{} ])/g, "$1").replace(/~/g, " ").replace(/^ | $/g, "\u00a0"))}</mtext>`;
    });
    return `<mrow>${html}</mrow>`;
  }

  delimiter() {
    const token = this.next();
    if (token === undefined || !own(DELIMITERS, token)) throw new Error("delimiter");
    return escapeHTML(DELIMITERS[token]);
  }

  fenced() {
    let html = `<mo stretchy="true" fence="true" form="prefix">${this.delimiter()}</mo>`;
    for (;;) {
      html += this.row(["\\right", "\\middle"]);
      const end = this.next();
      if (end === undefined) throw new Error("left");
      const close = end === "\\right";
      html += `<mo stretchy="true" fence="true"${close ? ' form="postfix"' : ""}>${this.delimiter()}</mo>`;
      if (close) return ordinary(`<mrow>${html}</mrow>`);
    }
  }

  environment(name) {
    let depth = 1;
    const start = this.at;
    let body = "";
    while (this.at < this.tokens.length) {
      const token = this.tokens[this.at];
      if (token === "\\begin" || token === "\\end") {
        const before = this.at++;
        this.raw();
        depth += token === "\\begin" ? 1 : -1;
        if (depth === 0) { body = this.tokens.slice(start, before).join(""); break; }
        continue;
      }
      this.at++;
    }
    if (depth) throw new Error("begin");
    const kind = name.replace(/\*$/, "");
    const FENCES = { pmatrix: "()", bmatrix: "[]", Bmatrix: "{}", vmatrix: "||", Vmatrix: "‖‖" };
    if (kind in FENCES) return ordinary(`<mrow><mo stretchy="true" fence="true" form="prefix">${FENCES[kind][0]}</mo>${this.table(body, "center")}<mo stretchy="true" fence="true" form="postfix">${FENCES[kind][1]}</mo></mrow>`);
    switch (kind) {
      case "matrix": case "smallmatrix": return ordinary(this.table(body, "center"));
      case "cases": case "dcases": return ordinary(`<mrow><mo stretchy="true" fence="true" form="prefix">{</mo>${this.table(body, "left")}</mrow>`);
      case "rcases": return ordinary(`<mrow>${this.table(body, "left")}<mo stretchy="true" fence="true" form="postfix">}</mo></mrow>`);
      case "array": case "tabular": {
        const parser = new Parser(body, this.macros);
        const columns = parser.raw().replace(/[^lcr]/g, "");
        return ordinary(this.table(parser.tokens.slice(parser.at).join(""), columns));
      }
      case "aligned": case "align": case "alignat": case "alignedat": case "split": case "eqnarray": case "flalign":
        if (kind.startsWith("alignat") || kind === "alignedat") body = body.replace(/^\s*\{\d+\}/, "");
        return ordinary(this.table(body, kind === "eqnarray" ? "rcl" : "aligned", true, true));
      case "gather": case "gathered": case "multline": case "equation": case "displaymath": case "math":
        return ordinary(/\\\\/.test(body) ? this.table(body, "center", true, true) : this.part(body));
    }
    throw new Error(`\\begin{${name}}`);
  }

  table(body, columns, tight = false, display = false) {
    const parser = new Parser(body.replace(/^\s*\[[tbc]\]/, ""), this.macros);
    parser.font = this.font;
    const rows = [[]];
    for (;;) {
      rows.at(-1).push(parser.row(["&", "\\\\", "\\cr", "\\newline"]));
      const token = parser.next();
      if (token === undefined) break;
      if (token !== "&") {
        if (/^\[\s*-?[\d.]+\s*(?:em|ex|pt|px|mm|cm|in)\s*\]/.test(parser.tokens.slice(parser.at, parser.at + 12).join(""))) parser.option();
        rows.push([]);
      }
    }
    if (rows.length > 1 && rows.at(-1).length === 1 && rows.at(-1)[0] === "<mrow></mrow>") rows.pop();
    const align = (column) => {
      if (columns === "aligned") return column % 2 ? "left" : "right";
      return { l: "left", c: "center", r: "right" }[columns[column]] && /^[lcr]+$/.test(columns) ? { l: "left", c: "center", r: "right" }[columns[column]] : /^[lcr]+$/.test(columns) ? "center" : columns;
    };
    const padding = (column) => {
      const side = !tight ? "0.4em" : columns === "aligned" && column % 2 === 0 && column > 0 ? "2em" : "0";
      return `${tight ? "0.25em" : "0.2em"} ${!tight ? "0.4em" : "0"} ${tight ? "0.25em" : "0.2em"} ${side}`;
    };
    // In Chrome the content of a cell is a block, which only the -webkit- values move.
    // notebook.css stops them there: Safari would move each symbol inside too.
    // The first thing after & in an alignment is a relation: an empty base
    // before it keeps the space on its left.
    const cell = (html, column) => columns === "aligned" && column % 2 ? html.replace(/^<mrow>/, "<mrow><mrow></mrow>") : html;
    return `<mtable${display ? ' displaystyle="true"' : ""}>${rows.map((row) => `<mtr>${row.map((html, column) => `<mtd style="text-align:${align(column)};text-align:-webkit-${align(column)};padding:${padding(column)}">${cell(html, column)}</mtd>`).join("")}</mtr>`).join("")}</mtable>`;
  }
}

const own = (table, key) => Object.hasOwn(table, key);
const ordinary = (html) => ({ html, ordinary: true });
const operator = (text) => ({ html: `<mo>${escapeHTML(text)}</mo>` });
const space = (em) => ({ html: `<mspace width="${em}em"></mspace>`, space: true });
const fence = (token) => { const text = own(DELIMITERS, token) ? DELIMITERS[token] : ""; return text ? `<mo stretchy="true">${escapeHTML(text)}</mo>` : ""; };

/** A row. A thin space stands between a function's name and its bare argument, as in TeX. */
function join(nodes) {
  let html = "";
  nodes.forEach((node, index) => {
    const before = nodes[index - 1], after = nodes[index + 1];
    if (node.named && before?.ordinary) html += space(0.167).html;
    html += node.html;
    if (node.named && (after?.ordinary || after?.named)) html += space(0.167).html;
  });
  return nodes.length === 1 && !html.startsWith("<mo") ? html : `<mrow>${html}</mrow>`;
}

function styled(text, font) {
  const starts = ALPHABETS[font];
  if (!starts) return escapeHTML(text);
  return Array.from(text, (char) => {
    const elsewhere = ELSEWHERE[font]?.[char];
    if (elsewhere) return elsewhere;
    const code = char.codePointAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(starts[0] + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(starts[1] + code - 97);
    if (code >= 48 && code <= 57 && starts[2]) return String.fromCodePoint(starts[2] + code - 48);
    if (font === "bold" || font === "bolditalic") {
      if (code >= 0x3b1 && code <= 0x3c9) return String.fromCodePoint((font === "bold" ? 0x1d6c2 : 0x1d736) + code - 0x3b1);
      if (code >= 0x391 && code <= 0x3a9) return String.fromCodePoint((font === "bold" ? 0x1d6a8 : 0x1d71c) + code - 0x391);
    }
    return escapeHTML(char);
  }).join("");
}

/** MathML for a formula. `macros` is one Map for the whole notebook, as in MathJax. */
export function toMathML(tex, display, macros = new Map()) {
  const source = collectMacros(tex, macros).trim();
  if (!source) return "";
  // A bare \\ outside an environment breaks the line in MathJax.
  const parser = new Parser(source, macros);
  let html;
  if (/\\\\|\\cr(?![a-zA-Z])/.test(source.replace(/\\begin\{(\w+\*?)\}[\s\S]*\\end\{\1\}/g, "").replace(/\\substack\s*\{[^}]*\}/g, ""))) html = parser.table(source, /&/.test(source.replace(/\\begin\{(\w+\*?)\}[\s\S]*\\end\{\1\}/g, "")) ? "aligned" : "center", true, display);
  else html = parser.all();
  return `<math${display ? ' display="block"' : ""}>${html}</math>`;
}
