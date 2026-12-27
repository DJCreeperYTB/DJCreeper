(function () {
  const CFG = window.SITE_CONFIG || {};
  const ITEMS = (window.PORTFOLIO || []).filter(Boolean);
  const CATS = { miniatures: "Miniatures", da: "DA", animations: "Animations", musique: "Musique" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  $("#year").textContent = new Date().getFullYear();
  if (CFG.offreLancement === false) $("#promo").remove();

  const mur = CFG.confiance || [];
  $("#confiance").hidden = !mur.length;
  $("#mur").innerHTML = mur.map((c) => {
    const corps = (c.image ? `<img src="${esc(c.image)}" alt="" loading="lazy">` : `<span class="initiale" aria-hidden="true">${esc([...c.nom][0])}</span>`) +
      `<span><b>${esc(c.nom)}</b>${c.detail ? `<small>${esc(c.detail)}</small>` : ""}</span>`;
    return `<li>${c.lien ? `<a class="card" href="${esc(c.lien)}" target="_blank" rel="noopener">${corps}</a>` : `<div class="card">${corps}</div>`}</li>`;
  }).join("");

  const burger = $(".burger"), links = $(".links");
  burger.addEventListener("click", () => { const o = links.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  $$(".links a").forEach((a) => a.addEventListener("click", () => links.classList.remove("open")));

  function comparateur(it) {
    const vues = it.type === "etapes" ? it.etapes : [
      { nom: (it.noms || [])[0] || "Avant", src: it.avant },
      { nom: (it.noms || [])[1] || "Après", src: it.apres },
    ];
    const el = document.createElement("div");
    el.className = "ba";
    el.innerHTML =
      vues.map((v) => `<img src="${esc(v.src)}" alt="${esc(v.nom)}" draggable="false">`).join("") +
      vues.map((v, i) => `<div class="seg"><span class="lbl${i === vues.length - 1 ? " fin" : ""}">${esc(v.nom)}</span></div>`).join("") +
      vues.slice(1).map((v, i) => `<input type="range" min="0" max="100" step="any" aria-label="Limite entre ${esc(vues[i].nom)} et ${esc(v.nom)}"><div class="bar"></div>`).join("");
    const imgs = $$("img", el), segs = $$(".seg", el), barres = $$(".bar", el), ranges = $$("input", el);
    const pos = ranges.map((_, i) => ((i + 1) * 100) / vues.length);
    function set(i, v) {
      pos[i] = Math.min(Math.max(v, pos[i - 1] ?? 0), pos[i + 1] ?? 100);
      ranges[i].value = pos[i];
      barres[i].style.left = pos[i] + "%";
      imgs[i + 1].style.clipPath = `inset(0 0 0 ${pos[i]}%)`;
      segs[i].style.right = 100 - pos[i] + "%";
      segs[i + 1].style.left = pos[i] + "%";
    }
    pos.forEach((p, i) => set(i, p));
    ranges.forEach((r, i) => r.addEventListener("input", () => set(i, +r.value)));

    let prise = -1;
    const lire = (e) => { const c = el.getBoundingClientRect(); return ((e.clientX - c.left) / c.width) * 100; };
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      const v = lire(e), d = pos.map((p) => Math.abs(p - v)), min = Math.min(...d);
      prise = v > pos[d.indexOf(min)] ? d.lastIndexOf(min) : d.indexOf(min);
      el.setPointerCapture(e.pointerId);
      set(prise, v);
    });
    el.addEventListener("pointermove", (e) => { if (prise >= 0) set(prise, lire(e)); });
    ["pointerup", "pointercancel"].forEach((n) => el.addEventListener(n, () => { prise = -1; }));
    return el;
  }
  const vedettes = ITEMS.filter((i) => i.vedette && (i.type === "avantapres" || i.type === "etapes")).sort((a, b) => a.vedette - b.vedette);
  $(".ba-sec").hidden = !vedettes.length;
  vedettes.forEach((it) => {
    const f = document.createElement("figure");
    f.innerHTML = `<figcaption><b>${esc(it.titre)}</b><span>${esc(it.detail || "")}</span></figcaption>`;
    f.prepend(comparateur(it));
    $("#ba-featured").appendChild(f);
  });

  const grid = $("#pf-grid");

  const BANDES = 16, IPS = 20, RANGS = 12;
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  let enCours = null;
  function carteAudio(it) {
    const d = document.createElement("div");
    d.className = "item son";
    d.innerHTML = `<div class="media">${it.apercu ? `<img src="${esc(it.apercu)}" alt="" loading="lazy">` : ""}` +
      `<canvas width="${BANDES * 5 - 1}" height="${RANGS * 4 - 1}" aria-hidden="true"></canvas>` +
      `<button type="button" class="lire" aria-label="Écouter ${esc(it.titre)}"><span class="play">▶</span></button><span class="temps">0:00</span>` +
      `<input type="range" min="0" max="1" step="any" value="0" aria-label="Position dans ${esc(it.titre)}"></div>` +
      `<div class="meta"><span class="cat">${esc(CATS[it.categorie] || it.categorie)}</span><b>${esc(it.titre)}</b><span>${esc(it.detail || "")}</span></div>`;
    const son = new Audio();
    son.preload = "none";
    son.src = it.src;
    const bouton = $(".lire", d), icone = $(".play", d), temps = $(".temps", d), barre = $("input", d), ctx = $("canvas", d).getContext("2d");
    const spectre = (window.SPECTRES || {})[it.src] || "";
    const niveau = (image, b) => parseInt(spectre[image * BANDES + b] || "0", 36) / 35;
    const hauteurs = new Array(BANDES).fill(0);
    let boucle = 0;

    function dessiner() {
      const t = son.currentTime * IPS, i = Math.floor(t), f = t - i;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      let bouge = false;
      for (let b = 0; b < BANDES; b++) {
        const cible = son.paused || calme.matches ? 0 : niveau(i, b) * (1 - f) + niveau(i + 1, b) * f;
        hauteurs[b] = Math.max(cible, hauteurs[b] - 0.04);
        if (hauteurs[b] > 0) bouge = true;
        const n = Math.max(1, Math.round(hauteurs[b] * RANGS));
        for (let r = 0; r < n; r++) {
          ctx.fillStyle = r === n - 1 ? "#8BE08F" : r > 7 ? "#3DAA47" : "#2F8A38";
          ctx.fillRect(b * 5, (RANGS - 1 - r) * 4, 4, 3);
        }
      }
      if (Number.isFinite(son.duration)) {
        barre.max = son.duration;
        barre.value = son.currentTime;
        barre.style.setProperty("--p", (son.currentTime / son.duration) * 100 + "%");
        const s = Math.floor(son.currentTime);
        temps.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      }
      boucle = !son.paused || bouge ? requestAnimationFrame(dessiner) : 0;
    }
    const relancer = () => { cancelAnimationFrame(boucle); dessiner(); };
    function etat() {
      const joue = !son.paused;
      d.classList.toggle("joue", joue);
      icone.textContent = joue ? "❚❚" : "▶";
      bouton.setAttribute("aria-label", `${joue ? "Mettre en pause" : "Écouter"} ${it.titre}`);
      relancer();
    }
    son.addEventListener("play", () => { if (enCours && enCours !== son) enCours.pause(); enCours = son; etat(); });
    son.addEventListener("pause", etat);
    son.addEventListener("ended", () => { son.currentTime = 0; });
    son.addEventListener("seeked", relancer);
    son.addEventListener("error", () => { temps.textContent = "Lecture impossible"; });
    bouton.addEventListener("click", () => { if (son.paused) son.play().catch(() => {}); else son.pause(); });
    barre.addEventListener("input", () => { if (Number.isFinite(son.duration)) son.currentTime = barre.value; });
    dessiner();
    return d;
  }

  function card(it) {
    if (it.type === "audio") return carteAudio(it);
    const b = document.createElement("button");
    b.className = it.categorie === "da" ? "item da" : "item";
    let media = "";
    if (it.type === "image") media = `<img src="${esc(it.src)}" alt="${esc(it.titre)}" loading="lazy">`;
    else if (it.type === "avantapres") media = `<img src="${esc(it.apres)}" alt="${esc(it.titre)}" loading="lazy"><div class="play">⇆</div>`;
    else if (it.type === "etapes") media = `<img src="${esc(it.etapes.at(-1).src)}" alt="${esc(it.titre)}" loading="lazy"><div class="play">⇆</div>`;
    else if (it.type === "video") media = (it.apercu ? `<img src="${esc(it.apercu)}" alt="" loading="lazy">` : "") + `<div class="play">▶</div>`;
    b.innerHTML = `<div class="media">${media}</div><div class="meta"><span class="cat">${esc(CATS[it.categorie] || it.categorie)}</span><b>${esc(it.titre)}</b><span>${esc(it.detail || "")}</span>` + `</div>`;
    b.addEventListener("click", () => open(it));
    return b;
  }
  function soon(cat) {
    const d = document.createElement("div");
    d.className = "item soon";
    d.innerHTML = `<div class="media">Bientôt</div><div class="meta"><span class="cat">${esc(CATS[cat])}</span><b>Exemples en préparation</b><span>Demande-moi des exemples sur Discord en attendant.</span></div>`;
    return d;
  }
  function render(cat) {
    if (enCours) enCours.pause();
    grid.innerHTML = "";
    const cats = cat === "tout" ? Object.keys(CATS) : [cat];
    cats.forEach((c) => {
      const list = ITEMS.filter((i) => i.categorie === c);
      if (list.length) list.forEach((i) => grid.appendChild(card(i)));
      else grid.appendChild(soon(c));
    });
  }
  function setTab(cat) {
    $$("#pf-tabs .tab").forEach((t) => t.classList.toggle("active", t.dataset.cat === cat));
    render(cat);
  }
  $$("#pf-tabs .tab").forEach((t) => t.addEventListener("click", () => setTab(t.dataset.cat)));
  $$("[data-go]").forEach((a) => a.addEventListener("click", () => setTab(a.dataset.go)));
  render("tout");

  const lb = $("#lightbox"), lbBody = $(".lb-body", lb);
  function open(it) {
    if (enCours) enCours.pause();
    lbBody.innerHTML = "";
    if (it.type === "image") lbBody.innerHTML = `<img src="${esc(it.src)}" alt="${esc(it.titre)}">`;
    else if (it.type === "video") lbBody.innerHTML = `<video src="${esc(it.src)}" controls autoplay playsinline></video>` +
      (it.lien ? `<a class="btn btn-sm lb-lien" href="${esc(it.lien)}" target="_blank" rel="noopener">Voir le film entier sur YouTube</a>` : "");
    else if (it.type === "avantapres" || it.type === "etapes") { lbBody.style.width = "min(1000px, 92vw)"; lbBody.appendChild(comparateur(it)); }
    lb.hidden = false;
  }
  function closeAll() {
    $$(".lightbox").forEach((l) => { l.hidden = true; });
    lbBody.innerHTML = ""; lbBody.style.width = "";
  }
  $$(".lightbox").forEach((l) => l.addEventListener("click", (e) => { if (e.target === l || e.target.classList.contains("lb-close")) closeAll(); }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });

  $$("#tf-tabs .tab").forEach((t) => t.addEventListener("click", () => {
    $$("#tf-tabs .tab").forEach((x) => x.classList.toggle("active", x === t));
    $$(".tpanel").forEach((p) => p.classList.toggle("active", p.id === t.dataset.t));
  }));

  if (CFG.discord) $("#discord-link").href = CFG.discord;
  else $("#discord-link").remove();
  if (CFG.email) $("#mail-link").href = `mailto:${CFG.email}`;
  else $("#mail-link").remove();
})();
