(function () {
  const CFG = window.SITE_CONFIG || {};
  const CODES = CFG.codesPromo || {};
  const CLE = "djc-studio-panier";
  const MAX = 20;
  const $ = (s) => document.querySelector(s);
  const boutons = [...document.querySelectorAll("[data-nom]")];
  const catalogue = new Map(boutons.map((b) => [b.dataset.nom, { nom: b.dataset.nom, prix: b.dataset.prix ? Number(b.dataset.prix) : null, mois: "mois" in b.dataset }]));
  const form = $("#devis"), liste = $("#panier-liste"), totaux = $("#panier-totaux"), flottant = $("#panier-flottant"), annonce = $("#panier-annonce");
  const euros = (n) => `${n} €`;

  let panier = new Map();
  try {
    panier = new Map(JSON.parse(localStorage.getItem(CLE) || "[]").filter(([nom, q]) => catalogue.has(nom) && Number.isInteger(q) && q > 0 && q <= MAX));
  } catch (e) {}

  function promo() {
    const code = form.elements.promo.value.trim().toUpperCase();
    const regle = Object.hasOwn(CODES, code) ? CODES[code] : null;
    return { code, regle };
  }

  const reduire = (prix, pct) => Math.round((prix * (100 - pct)) / 100 / 5) * 5;

  function calcul() {
    const lignes = [...panier].map(([nom, q]) => ({ ...catalogue.get(nom), q }));
    const somme = (mois, pct = 0) => lignes.filter((l) => l.mois === mois).reduce((t, l) => t + reduire(l.prix || 0, pct) * l.q, 0);
    const { code, regle } = promo();
    const unique = somme(false), mensuel = somme(true);
    const pct = regle ? regle.reduction : 0;
    return {
      lignes, code, regle, unique, mensuel,
      uniqueReduit: regle && !regle.abonnementSeulement ? somme(false, pct) : unique,
      premierMois: somme(true, pct),
      surDevis: lignes.some((l) => l.prix === null),
      nombre: lignes.reduce((t, l) => t + l.q, 0),
    };
  }

  const prixLigne = (l) => (l.prix === null ? "sur devis" : euros(l.prix * l.q) + (l.mois ? " / mois" : ""));

  function changer(nom, q) {
    if (q > 0) panier.set(nom, Math.min(q, MAX));
    else panier.delete(nom);
    try { localStorage.setItem(CLE, JSON.stringify([...panier])); } catch (e) {}
    afficher();
  }

  function el(balise, classe, texte) {
    const e = document.createElement(balise);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  function afficher() {
    const c = calcul();
    liste.replaceChildren(...c.lignes.map((l) => {
      const li = el("li"), qte = el("span", "qte");
      const bouton = (signe, label, q) => {
        const b = el("button", "", signe);
        b.type = "button";
        b.setAttribute("aria-label", `${label} : ${l.nom}`);
        b.addEventListener("click", () => {
          changer(l.nom, q);
          const suite = [...liste.querySelectorAll("button")].find((x) => x.getAttribute("aria-label") === `${label} : ${l.nom}`);
          (suite || $("#panier")).focus();
        });
        return b;
      };
      qte.append(bouton("−", "Enlever un", l.q - 1), el("span", "", l.q), bouton("+", "Ajouter un", l.q + 1));
      li.append(el("span", "nom", l.nom), qte, el("b", "", prixLigne(l)));
      return li;
    }));
    if (!c.nombre) liste.append(el("li", "vide", "Ton panier est vide. Ajoute des prestations depuis les tarifs, ou décris juste ton idée ci-dessous."));

    totaux.replaceChildren();
    const total = (nom, avant, apres, suffixe = "") => {
      const p = el("p");
      p.append(el("span", "", nom));
      const b = el("b");
      if (apres !== avant) b.append(el("s", "", euros(avant)), " ");
      b.append(euros(apres) + suffixe);
      p.append(b);
      totaux.append(p);
    };
    if (c.unique) total("Total", c.unique, c.uniqueReduit);
    if (c.mensuel) {
      total("Abonnement, 1er mois", c.mensuel, c.premierMois);
      if (c.premierMois !== c.mensuel) total("Puis", c.mensuel, c.mensuel, " / mois");
    }
    if (c.surDevis) totaux.append(el("p", "muted small", "+ les prestations sur devis, chiffrées dans ma réponse"));

    $("#promo-info").textContent = !c.code ? "" : c.regle
      ? `✔ Code ${c.code} : −${c.regle.reduction} %${c.regle.abonnementSeulement ? " sur le 1er mois d'abonnement" : ""}`
      : "Code non reconnu : il sera indiqué dans ton mail et je le vérifierai.";
    form.elements.message.required = !c.nombre;
    flottant.hidden = !c.nombre;
    flottant.textContent = `Mon panier (${c.nombre})`;
    $("#mail-pret").hidden = true;
  }

  function rediger() {
    const c = calcul(), f = new FormData(form);
    const v = (n) => String(f.get(n) || "").trim();
    const t = ["Bonjour,", "", "Je souhaite recevoir un devis.", "", "--- MES INFORMATIONS ---", `Nom / pseudo / entreprise : ${v("pseudo")}`];
    if (v("discord")) t.push(`Pseudo Discord : ${v("discord")}`);
    if (v("chaine")) t.push(`Chaîne ou site : ${v("chaine")}`);
    t.push(`M'a connu via : ${v("source")}`);
    if (c.nombre) {
      t.push("", "--- MA DEMANDE ---");
      c.lignes.forEach((l) => t.push(`- ${l.q} x ${l.nom} : ${prixLigne(l)}${l.q > 1 && l.prix !== null ? ` (${l.prix} € l'unité)` : ""}`));
      t.push("", "--- TARIFS ---");
      if (c.unique) t.push(`Total avant réduction : ${euros(c.unique)}`);
      if (c.mensuel) t.push(`Abonnement avant réduction : ${euros(c.mensuel)} / mois`);
      if (c.code) t.push(c.regle ? `Code promo : ${c.code} (-${c.regle.reduction} %${c.regle.abonnementSeulement ? " sur le 1er mois d'abonnement" : ""})` : `Code promo : ${c.code} (non reconnu par le site, à vérifier)`);
      if (c.unique) t.push(`Total après réduction : ${euros(c.uniqueReduit)}`);
      if (c.mensuel) t.push(`Abonnement après réduction : ${euros(c.premierMois)} le 1er mois, puis ${euros(c.mensuel)} / mois`);
      if (c.surDevis) t.push("Les prestations « sur devis » ne sont pas comptées dans ces montants.");
      if (c.mensuel && CFG.offreLancement) t.push("Offre de lancement (-50 % le 1er mois, 5 premiers abonnés) : à confirmer, non déduite ici.");
    } else if (c.code) t.push(`Code promo : ${c.code}`);
    if (f.get("solidaire")) t.push("Tarif solidaire demandé (jusqu'à -30 %) : sous réserve d'acceptation, non déduit ici.");
    if (v("message")) t.push("", "--- INFORMATIONS COMPLÉMENTAIRES ---", v("message").replace(/\r\n/g, "\n"));
    t.push("", "J'ai lu et j'accepte les conditions de DJCreeper Studio.", "", "Merci !");
    return { sujet: `Demande de devis - ${v("pseudo")}`, corps: t.join("\n") };
  }

  boutons.forEach((b) => b.addEventListener("click", () => {
    changer(b.dataset.nom, (panier.get(b.dataset.nom) || 0) + 1);
    annonce.textContent = `${b.dataset.nom} ajouté au panier`;
    b.classList.add("ajoute");
    setTimeout(() => b.classList.remove("ajoute"), 900);
  }));
  form.elements.promo.addEventListener("input", afficher);
  form.addEventListener("input", () => { $("#mail-pret").hidden = true; });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!CFG.email) return;
    const { sujet, corps } = rediger();
    const s = encodeURIComponent(sujet), b = encodeURIComponent(corps.replace(/\n/g, "\r\n"));
    const lien = `mailto:${CFG.email}?subject=${s}&body=${b}`;
    $("#mail-texte").value = `À : ${CFG.email}\nObjet : ${sujet}\n\n${corps}`;
    $("#mail-app").href = lien;
    $("#mail-gmail").href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CFG.email)}&su=${s}&body=${b}`;
    $("#mail-copier").textContent = "Copier le texte";
    $("#mail-pret").hidden = false;
    $("#mail-pret").focus();
    location.href = lien;
  });
  $("#mail-copier").addEventListener("click", async () => {
    const zone = $("#mail-texte");
    try { await navigator.clipboard.writeText(zone.value); $("#mail-copier").textContent = "✔ Copié"; }
    catch (e) { zone.focus(); zone.select(); }
  });

  new IntersectionObserver(([x]) => flottant.classList.toggle("cache", x.isIntersecting)).observe(form);
  afficher();
})();
