/* ==========================================================
   OUT OF TIME – Seitenlogik
   Lädt die Inhalte aus dem Ordner /content (.json-Dateien, werden
   im Admin-Bereich gepflegt) und baut Navigation, Footer und Seiten auf.
   Normalerweise musst du hier nichts ändern.
   ========================================================== */
(async () => {
  "use strict";
  const FILES = ["settings", "gigs", "members", "home", "socials"];
  let D, T = {};
  // Feste Texte: content/texte/allgemein.json + eine Datei pro Seite. Fehlt eine Datei, gelten die Standardtexte im Code.
  const TEXTE = { home: "start", band: "band", auftritte: "auftritte", archiv: "archiv", "archiv-detail": "archiv", kontakt: "kontakt", socials: "socials", legal: "rechtliches" }[document.body.dataset.page];
  const loadTexte = (n) => fetch(`content/texte/${n}.json`, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const texte = Promise.all([loadTexte("allgemein"), TEXTE ? loadTexte(TEXTE) : null]);
  // Impressum & Datenschutz gleich mitladen, damit der Text sofort da ist
  const legalLaden = document.body.dataset.page === "legal" ? fetch("content/legal.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  let okAllg = false, okSeite = false;
  try {
    const parts = await Promise.all(FILES.map((f) => fetch(`content/${f}.json`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); })));
    D = Object.assign({}, ...parts);
    const [ta, ts] = await texte;
    okAllg = !!ta; okSeite = !!ts; T = { ...(ts || {}), ...(ta || {}) };
  } catch (e) {
    document.body.innerHTML = '<div style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:24px;color:#eee"><h1>Inhalte konnten nicht geladen werden</h1><p>Wenn du die Seite per Doppelklick auf index.html geöffnet hast: Das geht seit dem Admin-Umbau nicht mehr, weil Browser das Laden von Dateien direkt vom Rechner blockieren. Öffne die Seite online oder starte lokal einen kleinen Server (siehe ANLEITUNG-ADMIN.txt).</p></div>';
    return;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Adressen aus dem Admin-Bereich: nur http(s), mailto, tel und eigene Seiten, kein javascript: o. Ä.
  const url = (u) => { const s = String(u ?? "").replace(/[\u0000-\u0020]/g, ""); return /^[a-z][a-z0-9+.-]*:/i.test(s) && !/^(https?|mailto|tel):/i.test(s) ? "#" : esc(s); };
  const ml = (s) => esc(String(s ?? "").trim()).replace(/\r?\n/g, "<br>"); // Zeilenumbrüche übernehmen
  // Wie ml, zusätzlich mit Links in der Schreibweise [Text](Adresse). Erlaubt: Websites, E-Mail und eigene Seiten.
  const mll = (s) => ml(s).replace(/\[([^\[\]]+)\]\(\s*([^\s()<>]+)\s*\)/g, (alles, text, ziel) => {
    const eigene = /^[a-z0-9-]+\.html([?#][^\s]*)?$/i.test(ziel);
    const href = eigene || /^(https?:\/\/|mailto:)/i.test(ziel) ? ziel : /^[^\s@:/]+@[^\s@:/]+\.[a-z]{2,}$/i.test(ziel) ? `mailto:${ziel}` : /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([/?#].*)?$/i.test(ziel) ? `https://${ziel}` : "";
    if (!href) return alles;
    return `<a class="tlink" href="${href}"${/^https?:/i.test(href) ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
  });
  const page = document.body.dataset.page;

  /* ---------- Besucherstatistik (Umami, ohne Cookies) ----------
     Läuft nur, wenn im Admin-Bereich unter Einstellungen eine Website ID steht UND der Besucher im Banner zugestimmt hat.
     Die Auswahl merkt sich der Browser für 6 Monate, danach wird neu gefragt. */
  const statistik = (() => {
    const eintrag = String(D.statistikId || "");
    const id = (eintrag.match(/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i) || [])[0]; // ID allein oder ganzer Code-Schnipsel
    const nichtVerfolgen = [navigator.doNotTrack, window.doNotTrack].some((x) => x === "1" || x === "yes");
    if (!id || nichtVerfolgen) return null; // keine Statistik eingerichtet oder „Nicht verfolgen“ an: gar nicht erst fragen
    const KEY = "oot-statistik", DAUER = 182 * 864e5;
    let gestartet = false;
    const lesen = () => { try { const w = JSON.parse(localStorage.getItem(KEY)); return w && Date.now() - w.zeit < DAUER ? w.wahl : ""; } catch (e) { return ""; } };
    const merken = (wahl) => { try { localStorage.setItem(KEY, JSON.stringify({ wahl, zeit: Date.now() })); } catch (e) { /* gilt dann nur für diese Seite */ } };
    const start = () => {
      if (gestartet) return;
      gestartet = true;
      const quelle = (eintrag.match(/https:\/\/(?:[a-z0-9-]+\.)?umami\.is\/script\.js/i) || ["https://cloud.umami.is/script.js"])[0];
      // Zusätze in der Adresse (z. B. Klick-Kennungen von Facebook) nicht mitschicken, nur die Auftritts-ID im Archiv
      window.ootStatistik = (art, daten) => {
        try {
          const u = new URL(daten.url, location.origin), auftritt = u.searchParams.get("id");
          daten.url = u.pathname + (auftritt ? `?id=${encodeURIComponent(auftritt)}` : "");
        } catch (e) { /* Adresse unverändert lassen */ }
        return daten;
      };
      const el = document.createElement("script");
      el.defer = true; el.src = quelle;
      el.dataset.websiteId = id;
      el.dataset.domains = "outoftime-band.com,www.outoftime-band.com";
      el.dataset.doNotTrack = "true";
      el.dataset.beforeSend = "ootStatistik";
      document.head.appendChild(el);
    };
    const fragen = (fokus) => {
      $("#frage")?.remove();
      document.body.insertAdjacentHTML("beforeend", `
        <section class="frage" id="frage" aria-labelledby="frage-titel">
          <h2 id="frage-titel" tabindex="-1">${ml(t("statistik.titel", "Dürfen wir mitzählen?"))}</h2>
          <p>${mll(t("statistik.text", "Wir würden gern wissen, wie viele Leute uns besuchen und was sie interessiert. Ohne Cookies und ohne Werbung. Mehr dazu im [Datenschutz](datenschutz.html)."))}</p>
          <div class="frage__btns"><button type="button" class="btn" data-wahl="nein">${esc(t("statistik.nein", "Nein, danke"))}</button><button type="button" class="btn" data-wahl="ja">${esc(t("statistik.ja", "Ja, gerne"))}</button></div>
        </section>`);
      const box = $("#frage");
      $$("[data-wahl]", box).forEach((b) => b.addEventListener("click", () => {
        merken(b.dataset.wahl);
        box.remove();
        if (b.dataset.wahl === "ja") start();
        else if (gestartet) location.reload(); // Zustimmung zurückgenommen: Seite ohne Statistik neu laden
      }));
      if (fokus) $("#frage-titel").focus();
    };
    return { fragen, los: () => { const w = lesen(); if (w === "ja") start(); else if (!w) fragen(); } };
  })();

  /* ---------- Feste Texte ---------- */
  const val = (k) => { const v = k.split(".").reduce((o, x) => (o == null ? o : o[x]), T); return typeof v === "string" && !v.trim() ? undefined : v; };
  const loaded = (k) => (/^(menue|footer|youtube|rueckblick\.|statistik\.|fehler\.)/.test(k) ? okAllg : okSeite);
  const t = (k, std) => { const v = val(k); return typeof v === "string" ? v : std; };       // Pflichttext: leer = Standardtext
  const topt = (k, std) => { const v = val(k); return typeof v === "string" ? v : loaded(k) ? "" : std; }; // freiwillig: leer = weg
  const tlist = (k, std) => { const v = val(k); return Array.isArray(v) ? v : loaded(k) ? [] : std; };
  function applyTexte() {
    $$("[data-t]").forEach((el) => {
      const v = val(el.dataset.t);
      if (typeof v === "string") el.innerHTML = el.tagName === "P" ? mll(v) : ml(v);
      else if (el.hasAttribute("data-opt") && loaded(el.dataset.t)) el.remove();
    });
    $$("[data-tp]").forEach((el) => (el.placeholder = topt(el.dataset.tp, el.placeholder)));
    const grp = page === "legal" ? $(".legal[data-legal]")?.dataset.legal : "tab";
    if (page !== "archiv-detail") {
      document.title = t(page === "legal" ? `${grp}.tab` : "tab.titel", document.title);
      const md = $('meta[name="description"]'); if (md) md.content = t("tab.beschreibung", md.content);
    }
    const fakten = $("#fakten");
    if (fakten && okSeite) {
      const l = tlist(page === "kontakt" ? "infos.fakten" : "fakten.liste", []);
      if (!l.length) fakten.remove();
      else fakten.innerHTML = l.map((x) => (page === "kontakt" ? `<span><b>${esc(x.gross)}</b> ${esc(x.klein)}</span>` : `<div class="fact"><b>${esc(x.gross)}</b><span>${esc(x.klein)}</span></div>`)).join("");
    }
  }

  /* ---------- Inhalte aufbereiten ---------- */
  const slug = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = (p) => String(p || "").replace(/^\/+/, ""); // "/assets/…" -> "assets/…"
  const pic = (p) => (typeof p === "string" ? { src: path(p), alt: "" } : { src: path(p && p.src), alt: (p && p.alt) || "" });
  const placeholders = (n) => Array.from({ length: n }, () => ({ src: "", alt: "Foto folgt" }));
  D.formExtra = D.formKey ? { access_key: D.formKey } : {};
  // Datum und Uhrzeit: "uhrzeit" ist freiwillig. Alte Einträge (Datum mit Uhrzeit in einem Feld) funktionieren weiter.
  const zeit = (g) => {
    const tag = String(g.start || "").slice(0, 10), alt = String(g.start || "").slice(11, 16), txt = String(g.uhrzeit || "").trim();
    const m = txt.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?$/i);
    const hm = m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${m[1].padStart(2, "0")}:${m[2] || "00"}` : !txt && alt && alt !== "00:00" ? alt : "";
    return { start: `${tag}T${hm || "00:00"}`, hatZeit: !!hm, zeitText: hm ? `${hm} Uhr` : txt };
  };
  D.gigs = (D.gigs || []).map((g) => ({
    ...g,
    ...zeit(g),
    id: g.id || `${slug(g.title)}-${String(g.start).slice(0, 10)}`,
    photos: g.photos && g.photos.length ? g.photos.map(pic) : D.testMode ? placeholders(6) : [],
    videos: g.videos && g.videos.length ? g.videos : D.testMode ? [{ youtube: "", title: "Video folgt" }] : [],
  }));
  D.members = (D.members || []).map((m) => ({ ...m, portrait: path(m.portrait), live: path(m.live) }));
  D.slider = D.slider && D.slider.length ? D.slider.map(pic) : D.testMode ? placeholders(10) : [];
  D.homeVideos = D.homeVideos && D.homeVideos.length ? D.homeVideos : D.testMode ? [{ youtube: "", title: "Live-Mitschnitt" }, { youtube: "", title: "Stimmung im Publikum" }] : [];
  D.friends = (D.friends || []).map((f) => ({ ...f, bild: path(f.bild) }));
  document.documentElement.classList.add("js");

  /* ---------- Icons ---------- */
  const svg = (inner, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;
  const ICON = {
    pin: svg('<path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
    cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
    bolt: svg('<path d="M13 2.5 5 13.5h6l-1 8 8-11h-6z"/>'),
    users: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14c1.8.7 3 2.3 3 5"/>'),
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
    arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    download: svg('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'),
    send: svg('<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>'),
    instagram: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6" fill="currentColor"/>'),
    facebook: svg('<path d="M14 21v-8h2.6l.5-3H14V8.2c0-.9.4-1.7 1.8-1.7h1.4V3.8c-.4 0-1.4-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.5v8z"/>'),
    youtube: svg('<rect x="2.8" y="5.5" width="18.4" height="13" rx="4"/><path d="m10 9.2 5 2.8-5 2.8z" fill="currentColor"/>'),
    whatsapp: svg('<path d="M4 20l1.2-4.1A8.2 8.2 0 1 1 8.300 19z"/><path d="M9 8.200c-.7.700-.500 2.200 1.300 4.100s3.500 2.300 4.300 1.600l.500-.900-2-1.200-.800.700c-.800-.300-1.700-1.200-2-2l.700-.800-1.100-2z" fill="currentColor" stroke="none"/>'),
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>'),
  };

  /* ---------- Hilfsfunktionen ---------- */
  const dt = (iso) => new Date(iso);
  const LONG = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  const fmt = (iso, o) => dt(iso).toLocaleDateString("de-DE", o);
  const isUpcoming = (g) => dt(g.start).getTime() + (g.hatZeit ? 6 : 24) * 3600e3 > Date.now();
  const upcoming = () => D.gigs.filter(isUpcoming).sort((a, b) => dt(a.start) - dt(b.start));
  const past = () => D.gigs.filter((g) => !isUpcoming(g)).sort((a, b) => dt(b.start) - dt(a.start));
  const pad = (n) => String(n).padStart(2, "0");

  const phBox = (i, label, sub, style = "") =>
    `<div class="ph" style="--px:${(i * 37) % 70 + 8}%;--py:${(i * 53) % 60 + 4}%;width:100%;height:100%;${style}"><span class="ph__tag">${label}${sub ? `<small>${sub}</small>` : ""}</span></div>`;
  const photoEl = (p, i, label = "Foto-Platzhalter") =>
    p.src ? `<img class="photo" src="${esc(p.src)}" alt="${esc(p.alt || "")}" loading="lazy">` : phBox(i, label, pad(i + 1));

  const sil = '<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="100" cy="54" r="34"/><path d="M18 160c0-46 37-72 82-72s82 26 82 72z"/></svg>';

  /* ---------- Fehlende Bilder ----------
     Wurde ein Bild im Admin gelöscht, ist aber noch irgendwo eingetragen, wird es ausgeblendet statt eine leere Fläche zu zeigen. */
  const fehlt = new Set();
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.getAttribute("src")) return;
    const src = img.getAttribute("src"); fehlt.add(src);
    const box = (sel) => img.closest(sel);
    let b;
    if ((b = box(".gallery__item"))) {
      const g = b.parentElement; b.remove();
      if (!g.children.length) { g.previousElementSibling?.remove(); g.remove(); } // kein Foto mehr übrig: Überschrift auch weg
    } else if ((b = box(".marquee__item"))) {
      const m = box(".marquee"), setz = b.parentElement; b.remove();
      if (!setz.children.length) m.closest("section").hidden = true; else dispatchEvent(new Event("resize")); // Laufband neu messen
    } else if ((b = box(".acard"))) {
      const gig = D.gigs.find((x) => x.id === new URL(b.href).searchParams.get("id"));
      const p = ((gig && gig.photos) || []).find((x) => x.src && !fehlt.has(x.src)); // nächstes Foto vom selben Auftritt
      if (p) { img.alt = p.alt || ""; img.src = p.src; } else img.outerHTML = phBox(3, esc(topt("uebersicht.ohneBild", "Keine Fotos")));
    } else if ((b = box(".member__portrait"))) img.outerHTML = `<div class="ph" style="position:absolute;inset:0"></div>${sil}`;
    else if ((b = box(".member__live"))) img.outerHTML = '<div class="ph ph--live" style="position:absolute;inset:0"></div>';
    else if ((b = box(".video__cover"))) {
      const id = box(".video")?.dataset.yt, ersatz = id ? videoBild(id) : "";
      if (ersatz && !fehlt.has(ersatz)) img.src = ersatz; else { img.remove(); b.classList.remove("video__cover--foto"); }
    } else if ((b = box(".friend__img"))) img.outerHTML = phBox(2, "", "", "border-radius:50%");
  }, true);

  /* ---------- Navigation & Footer ---------- */
  const NAV = [
    { href: "index.html", label: t("menue.start", "Start"), page: "home" },
    { href: "band.html", label: t("menue.band", "Band"), page: "band" },
    { href: "auftritte.html", label: t("menue.auftritte", "Auftritte"), page: "auftritte" },
    { href: "archiv.html", label: t("menue.archiv", "Archiv"), page: ["archiv", "archiv-detail"] },
    { href: "socials.html", label: t("menue.socials", "Socials"), page: "socials" },
    { href: "kontakt.html", label: t("menue.kontakt", "Kontakt"), page: "kontakt", cta: true },
  ];
  const isCur = (n) => [].concat(n.page).includes(page);

  function layout() {
    const links = NAV.map((n) => `<a class="nav__link${n.cta ? " nav__cta" : ""}" href="${n.href}"${isCur(n) ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
    const mlinks = NAV.map((n) => `<a href="${n.href}"${isCur(n) ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
    $("#site-header").innerHTML = `
      <a class="skip" href="#main">Zum Inhalt springen</a>
      <header class="nav" id="nav"><div class="nav__inner container">
        <a class="brand" href="index.html" aria-label="Out of Time, zur Startseite"><img class="brand__mark" src="assets/img/logo-192.png" width="46" height="46" alt=""><img class="brand__word" src="assets/img/wordmark.png" width="152" height="26" alt="Out of Time"></a>
        <nav class="nav__links" aria-label="Hauptnavigation">${links}</nav>
        <button class="burger" id="burger" aria-expanded="false" aria-controls="mobilemenu" aria-label="Menü öffnen"><span></span><span></span><span></span></button>
      </div></header>
      <nav class="mobilemenu" id="mobilemenu" aria-label="Hauptnavigation mobil">${mlinks}<div class="mobilemenu__foot">${ml(topt("menue.mobil", "Rock & Pop live aus Wittlich."))}</div></nav>`;

    const kanalLink = (k) => (D.socials || []).find((s) => s.key === k && s.url)?.url, yt = kanalLink("youtube"), wa = kanalLink("whatsapp"); // Links kommen aus „Socials & Freunde“
    const foot = NAV.filter((n) => !n.cta).concat([{ href: "kontakt.html", label: t("footer.kontakt", "Kontakt & Booking") }]).map((n) => `<li><a href="${n.href}">${esc(n.label)}</a></li>`).join("");
    $("#site-footer").innerHTML = `
      <footer class="footer"><div class="container">
        <div class="footer__grid">
          <div class="footer__brand"><img src="assets/img/logo-600.png" alt="Out of Time Logo" loading="lazy"><p>${ml(D.band.kurz)}</p></div>
          <div><h4>${esc(t("footer.seiten", "Seiten"))}</h4><ul>${foot}</ul></div>
          <div><h4>${esc(t("footer.folgen", "Folgen"))}</h4><ul>
            <li><a href="${url(D.band.instagram)}" target="_blank" rel="noopener">${esc(t("footer.instagram", "Instagram"))}</a></li>
            <li><a href="${url(D.band.facebook)}" target="_blank" rel="noopener">${esc(t("footer.facebook", "Facebook"))}</a></li>
            ${yt ? `<li><a href="${url(yt)}" target="_blank" rel="noopener">${esc(t("footer.youtube", "YouTube"))}</a></li>` : ""}
            ${wa ? `<li><a href="${url(wa)}" target="_blank" rel="noopener">${esc(t("footer.whatsapp", "WhatsApp-Kanal"))}</a></li>` : ""}
          </ul></div>
          <div><h4>${esc(t("footer.recht", "Rechtliches"))}</h4><ul>
            <li><a href="impressum.html">${esc(t("footer.impressum", "Impressum"))}</a></li><li><a href="datenschutz.html">${esc(t("footer.datenschutz", "Datenschutz"))}</a></li>
            ${statistik ? `<li><button type="button" id="statistik-link">${esc(t("statistik.link", "Statistik-Einstellung"))}</button></li>` : ""}
          </ul></div>
        </div>
        <div class="footer__bottom"><span>© ${new Date().getFullYear()} ${esc(D.band.name || "Out of Time")}${D.band.ort ? ` · ${esc(D.band.ort)}` : ""}</span><span>${esc(topt("footer.rechts", "Rock & Pop Cover · Livemusik"))}</span></div>
      </div></footer>`;

    if (D.testMode) document.body.insertAdjacentHTML("beforeend", '<div class="testpill"><b>Testversion</b> · Platzhalter-Inhalte</div>');

    $("#statistik-link")?.addEventListener("click", () => statistik.fragen(true));
    if (page === "fehler") $(".skip").href = location.pathname + "#main"; // die Fehlerseite kann unter jeder Adresse erscheinen

    const nav = $("#nav"), burger = $("#burger"), menu = $("#mobilemenu");
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      menu.classList.toggle("is-open", open);
      document.body.classList.toggle("is-locked", open);
      burger.setAttribute("aria-expanded", open);
      burger.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    };
    burger.addEventListener("click", () => setOpen(!menu.classList.contains("is-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => e.key === "Escape" && setOpen(false));
    matchMedia("(min-width:961px)").addEventListener("change", (m) => m.matches && setOpen(false));
    const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 12);
    onScroll(); addEventListener("scroll", onScroll, { passive: true });
  }

  function reveal() {
    $$("[data-stagger]").forEach((p) => [...p.children].forEach((c, i) => { c.classList.add("reveal"); c.style.setProperty("--d", `${Math.min(i, 8) * 0.07}s`); }));
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) return els.forEach((e) => e.classList.add("is-in"));
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { const t = x.target; t.classList.add("is-in"); io.unobserve(t); setTimeout(() => { t.classList.remove("reveal", "is-in"); t.style.removeProperty("--d"); }, 1200 + parseFloat(t.style.getPropertyValue("--d") || 0) * 1000); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    els.forEach((e) => io.observe(e));
  }

  /* ---------- Kalender-Datei (.ics) ---------- */
  function downloadIcs(g) {
    const f = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const s = dt(g.start), e = new Date(s.getTime() + 4 * 3600e3);
    const t = (x) => String(x).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Out of Time//Website//DE", "BEGIN:VEVENT", `UID:${g.id}@out-of-time`, `DTSTAMP:${stamp}`, ...(g.hatZeit ? [`DTSTART:${f(s)}`, `DTEND:${f(e)}`] : [`DTSTART;VALUE=DATE:${f(s).slice(0, 8)}`, `DTEND;VALUE=DATE:${f(new Date(s.getFullYear(), s.getMonth(), s.getDate() + 1)).slice(0, 8)}`]), `SUMMARY:${t("Out of Time live: " + g.title)}`, `LOCATION:${t(g.ort)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = `out-of-time-${g.id}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Startseite ---------- */
  function renderNext(box) {
    const g = upcoming()[0];
    if (!g) {
      box.innerHTML = `<div class="empty"><h3 class="title">${esc(t("naechster.leerTitel", "Gerade steht noch nichts fest"))}</h3><p>${ml(topt("naechster.leerText", "Schau bald wieder vorbei oder frag uns direkt an. Wir freuen uns auf deine Nachricht."))}</p><a class="btn btn--primary" href="kontakt.html?thema=booking">${esc(t("naechster.leerKnopf", "Band anfragen"))}</a></div>`;
      return;
    }
    box.innerHTML = `
      <div class="next__top"><div>
        <h3 class="next__name">${esc(g.title)}</h3>
        <div class="next__meta"><span>${ICON.cal}${fmt(g.start, LONG)}${g.zeitText ? ` · ${esc(g.zeitText)}` : ""}</span><span>${ICON.pin}${esc(g.ort)}</span><span>${ICON.mic}${esc(g.art)}</span></div>
      </div></div>
      <div class="cd" id="cd" role="timer" aria-label="Countdown bis zum nächsten Auftritt">
        ${["Tage", "Stunden", "Minuten", "Sekunden"].map((l) => `<div class="cd__box"><span class="cd__num" data-u="${l}">00</span><span class="cd__label">${esc(t("naechster." + l.toLowerCase(), l))}</span></div>`).join("")}
      </div>
      <div class="next__actions">
        <a class="btn btn--primary" href="auftritte.html">${esc(t("naechster.alle", "Alle Termine"))} ${ICON.arrow}</a>
        <button class="btn btn--ghost" id="icsBtn" type="button">${ICON.download} ${esc(t("naechster.kalender", "In Kalender speichern"))}</button>
        ${g.link ? `<a class="btn btn--ghost" href="${url(g.link)}" target="_blank" rel="noopener">${esc(t("naechster.infos", "Infos zur Veranstaltung"))}</a>` : ""}
      </div>`;
    $("#icsBtn").addEventListener("click", () => downloadIcs(g));
    const nums = Object.fromEntries($$(".cd__num", box).map((n) => [n.dataset.u, n]));
    const tick = () => {
      const diff = dt(g.start) - Date.now();
      if (diff <= 0) {
        $("#cd").outerHTML = `<div class="next__live grad-text">${esc(t("naechster.heute", "Heute live, komm vorbei!"))}</div>`;
        return clearInterval(timer);
      }
      nums.Tage.textContent = pad(Math.floor(diff / 864e5));
      nums.Stunden.textContent = pad(Math.floor((diff % 864e5) / 36e5));
      nums.Minuten.textContent = pad(Math.floor((diff % 36e5) / 6e4));
      nums.Sekunden.textContent = pad(Math.floor((diff % 6e4) / 1e3));
    };
    const timer = setInterval(tick, 1000); tick();
  }

  function renderRefs(box) {
    if (!box) return;
    const refs = past().filter((g) => g.ref);
    // Name der Karte = Titel des Auftritts (ein angehängter Ort wird abgeschnitten, damit er nicht doppelt steht)
    const cardName = (g) => { const t = String(g.title || "").replace(/\u00ad/g, "").trim(), o = String(g.ort || "").trim(); return o && t.toLowerCase().endsWith(" " + o.toLowerCase()) ? t.slice(0, -(o.length + 1)) : t; };
    if (page === "kontakt") { // Kontaktseite: nur eine ruhige Zeile ohne Kästen, damit das Formular im Mittelpunkt steht
      const ort = (g) => { const o = String(g.ort || "").split(" - ").pop().trim(); return o && !String(g.title).toLowerCase().includes(o.toLowerCase()) ? ` <i>${esc(o)}</i>` : ""; };
      box.innerHTML = `<ul>${refs.map((g) => `<li>${esc(String(g.title || "").replace(/\u00ad/g, "").trim()).replace(/^(\S+)-/, "$1-\u2060")}${ort(g)}</li>`).join(" ")}</ul><a href="archiv.html">${esc(t("infos.archivlink", "Zum Archiv →"))}</a>`;
      if (!refs.length) { box.previousElementSibling?.remove(); box.remove(); }
      return;
    }
    box.innerHTML = refs.map((g) =>
      `<a class="ref" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}" aria-label="${esc(g.title)}: zum Rückblick im Archiv"><span class="ref__place">${esc(g.ort)}</span><span class="ref__name">${esc(cardName(g))}</span><span class="ref__go">${esc(t("rueckblick.link", "Zum Rückblick →"))}</span></a>`).join("");
    const sec = box.closest("section");
    if (page === "home" && sec) sec.hidden = !refs.length;
  }

  // YouTube-Kennung aus einem ganzen Link (watch, youtu.be, shorts, live, embed) oder aus der Kennung selbst
  const ytId = (x) => { const s = String(x || "").trim(); return (s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|live|embed)\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/) || [])[1] || ""; };
  // Von Enno ausgesuchte Bandfotos, passend zugeschnitten. Neue Videos bekommen eins aus VIDEO_NEUTRAL, bis im Admin ein Vorschaubild gewählt ist.
  const VIDEO_BILD = { i94t5jVzzw0: "wald", "1vmMoo3cbIU": "jukufe-blau", q8wCgWY52oA: "jukufe-handy", m6OQPeUF9bY: "jukufe-rot", RoESuIlsMdw: "esch", _bm1YRPPBxc: "konz", "2Q1hYDH5sco": "zelt", "Gn-qrZcoZE4": "saeubrenner", luG8pCFrQNo: "nuerburgring" };
  const VIDEO_NEUTRAL = ["bass", "jukufe-rot", "nuerburgring"];
  const videoBild = (id) => `assets/img/video/${VIDEO_BILD[id] || VIDEO_NEUTRAL[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % VIDEO_NEUTRAL.length]}.jpg`;
  // Bild und kleine Zeile: erst das, was im Admin steht, sonst automatisch
  function videoEl(v, gig = null) {
    const id = ytId(v.youtube);
    const von = gig || (id && D.gigs.find((g) => (g.videos || []).some((x) => ytId(x.youtube) === id)));
    const bild = path(v.bild) || (id ? videoBild(id) : "");
    const zeile = v.zeile || (von && !gig ? String(von.title || "").trim() : "");
    const cover = bild ? `<div class="video__cover video__cover--foto"><img src="${esc(bild)}" alt="" loading="lazy"></div>` : `<div class="video__cover"></div>`;
    const kopf = `${zeile ? `<em>${esc(zeile)}</em>` : ""}${esc(String(v.title || "").trim())}`;
    if (id) {
      const hint = t("youtube.hinweis", "Beim Abspielen werden Daten an YouTube übertragen.");
      return `<div class="video" data-yt="${id}">${cover}
        <button class="video__play" type="button" aria-label="Video abspielen: ${esc(v.title)}. ${esc(hint)}"><i>${ICON.play}</i></button><span class="video__cap">${kopf}<small>${esc(hint)}</small></span></div>`;
    }
    return `<div class="video">${cover}<span class="ph__tag video__tag">Video-Platzhalter</span><span class="video__cap">${kopf}</span></div>`;
  }
  function bindVideos(root = document) {
    // Handy/Tablet: ohne Maus werden die Farben echt, sobald das Video in der Bildschirmmitte ist
    const mitte = matchMedia("(hover:none)").matches && "IntersectionObserver" in window
      ? new IntersectionObserver((es) => es.forEach((x) => x.target.classList.toggle("is-bunt", x.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" }) : null;
    $$(".video[data-yt]", root).forEach((box) => {
      mitte?.observe(box);
      $(".video__play", box).addEventListener("click", () => {
        box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.yt)}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
      });
    });
  }

  /* Laufband: läuft von allein von rechts nach links, lässt sich mit Finger, Maus, Trackpad und Pfeiltasten schieben */
  function laufband(m, anzahl) {
    const track = $(".marquee__track", m), first = $(".marquee__set", m);
    const ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let w = 0, x = 0, v = 0, drag = null, hover = false, fokus = false, sichtbar = true, last = 0, laeuft = false;
    const messen = () => {
      w = first.getBoundingClientRect().width;
      while (w && track.children.length < Math.ceil(m.clientWidth / w) + 1) { const c = first.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); }
    };
    const setzen = () => { if (w) x = ((x % w) + w) % w; track.style.transform = `translate3d(${-x}px,0,0)`; };
    const auto = () => (ruhig || hover || fokus || !w ? 0 : w / (anzahl * 8000)); // Pixel pro Millisekunde
    const schritt = (now) => {
      if (!sichtbar) { laeuft = false; return; }
      const d = Math.min(now - last, 50); last = now;
      if (!drag) { const ziel = auto(); v = ziel + (v - ziel) * Math.exp(-d / 420); if (Math.abs(v) > 0.001) { x += v * d; setzen(); } }
      requestAnimationFrame(schritt);
    };
    const start = () => { if (!laeuft) { laeuft = true; last = performance.now(); requestAnimationFrame(schritt); } };
    m.tabIndex = 0;
    $$("img", m).forEach((i) => (i.draggable = false));
    m.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { id: e.pointerId, px: e.clientX, t: e.timeStamp }; v = 0; try { m.setPointerCapture(e.pointerId); } catch (err) {} m.classList.add("is-drag"); });
    m.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.px - e.clientX, dT = Math.max(e.timeStamp - drag.t, 1);
      if (dx) { x += dx; v = 0.6 * v + 0.4 * (dx / dT); setzen(); }
      drag.px = e.clientX; drag.t = e.timeStamp;
    });
    const ende = (e) => { if (!drag || e.pointerId !== drag.id) return; if (e.timeStamp - drag.t > 90) v = 0; v = Math.max(-4, Math.min(4, v)); drag = null; m.classList.remove("is-drag"); };
    m.addEventListener("pointerup", ende); m.addEventListener("pointercancel", ende);
    m.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hover = true; });
    m.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hover = false; });
    m.addEventListener("wheel", (e) => { const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; if (Math.abs(dx) > Math.abs(e.shiftKey ? 0 : e.deltaY)) { e.preventDefault(); x += dx; v = 0; setzen(); } }, { passive: false });
    m.addEventListener("keydown", (e) => { const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (r) { e.preventDefault(); v = r * 1.1; } });
    m.addEventListener("focus", () => (fokus = m.matches(":focus-visible"))); m.addEventListener("blur", () => (fokus = false));
    addEventListener("resize", () => { messen(); setzen(); });
    if ("IntersectionObserver" in window) new IntersectionObserver(([z]) => { sichtbar = z.isIntersecting; if (sichtbar) { messen(); start(); } }).observe(m);
    messen(); start();
  }

  function home() {
    if (okSeite) {
      const vk = tlist("vorteile.karten", []), ic = [ICON.clock, ICON.bolt, ICON.users];
      if (vk.length) $("#vorteile").innerHTML = vk.map((x, i) => `<article class="card feature"><div class="ico">${ic[i % 3]}</div><h3>${esc(x.titel)}</h3><p>${ml(x.text)}</p></article>`).join("");
      else $("#vorteile").closest("section").remove();
    }
    renderNext($("#next"));
    const set = D.slider.map((p, i) => `<div class="marquee__item">${photoEl(p, i)}</div>`).join("");
    const m = $("#marquee");
    m.closest("section").hidden = !D.slider.length;
    m.innerHTML = `<div class="marquee__track"><div class="marquee__set">${set}</div><div class="marquee__set" aria-hidden="true">${set}</div></div>`;
    if (D.slider.length) laufband(m, D.slider.length);
    $("#songs").innerHTML = D.songs.map((s) => `<li class="chip">${esc(s)}</li>`).join("") + (topt("songs.mehr", "… und viele mehr") ? `<li class="chip chip--more">${esc(topt("songs.mehr", "… und viele mehr"))}</li>` : "");
    renderRefs($("#refs"));
    $("#videos").closest("section").hidden = !D.homeVideos.length;
    $("#videos").innerHTML = D.homeVideos.map((v) => videoEl(v)).join("");
    bindVideos($("#videos"));
  }

  /* ---------- Band ---------- */
  function band() {
    $("#members").innerHTML = D.members.map((m, i) => {
      const portrait = m.portrait
        ? `<img class="photo" src="${esc(m.portrait)}" alt="Portrait von ${esc(m.name)}" loading="lazy">`
        : `<div class="ph" style="position:absolute;inset:0;--px:${(i * 29) % 60 + 10}%"></div>${sil}${D.testMode ? '<span class="ph__tag">Portrait-Platzhalter</span>' : ""}`;
      const live = m.live
        ? `<img class="photo" src="${esc(m.live)}" alt="${esc(m.name)} live auf der Bühne" loading="lazy">`
        : `<div class="ph ph--live" style="position:absolute;inset:0"></div>${D.testMode ? '<span class="ph__tag">Live-Platzhalter</span>' : ""}`;
      return `<article class="member">
        <div class="member__img" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(m.name)}: Live-Bild ein- oder ausblenden">
          <div class="member__portrait">${portrait}</div>
          <div class="member__live">${live}${topt("bilder.live", "Live") ? `<span class="member__badge"><i></i>${esc(topt("bilder.live", "Live"))}</span>` : ""}</div>
          <span class="member__hint"><span class="h-hover">${esc(topt("bilder.maus", "Drüberfahren: live"))}</span><span class="h-touch">${esc(topt("bilder.handy", "Tippen: live"))}</span></span>
        </div>
        <div class="member__body"><span class="member__role">${esc(m.role)}</span><h3 class="member__name">${esc(m.name)}</h3><p class="member__fact">${mll(m.fact)}</p></div>
      </article>`;
    }).join("");
    $$(".member__img").forEach((el) => {
      const toggle = () => el.setAttribute("aria-pressed", el.classList.toggle("is-live"));
      el.addEventListener("click", () => matchMedia("(hover:none)").matches && toggle()); // am Handy: Tippen
      el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    });
  }

  /* ---------- Auftritte ---------- */
  function gigRow(g, isPast) {
    const d = dt(g.start);
    const inner = `
      <div class="gig__date"><span class="gig__day">${d.getDate()}</span><span class="gig__mon">${d.toLocaleDateString("de-DE", { month: "short" }).replace(".", "")}</span><span class="gig__yr">${d.getFullYear()}</span></div>
      <div><h3 class="gig__title">${esc(g.title)}</h3>
        <div class="gig__meta">${g.zeitText ? `<span>${ICON.clock}${esc(g.zeitText)}</span>` : ""}<span>${ICON.pin}${esc(g.ort)}</span></div></div>
      <span class="badge">${esc(g.art)}</span>`;
    if (isPast) return `<a class="gig gig--past" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}">${inner}</a>`;
    return g.link ? `<a class="gig" href="${url(g.link)}" target="_blank" rel="noopener">${inner}</a>` : `<article class="gig">${inner}</article>`;
  }
  function auftritte() {
    const up = upcoming(), pa = past();
    $("#upcoming").innerHTML = up.length ? up.map((g) => gigRow(g, false)).join("") : `<div class="empty card">${ml(t("liste.leer", "Aktuell stehen keine Termine fest. Schau bald wieder vorbei."))} <a class="grad-text" href="kontakt.html?thema=booking"><b>${esc(topt("liste.leerLink", "Oder frag uns an!"))}</b></a></div>`;
    $("#past").innerHTML = pa.map((g) => gigRow(g, true)).join("");
  }

  /* ---------- Archiv ---------- */
  function archiv() {
    const list = past();
    const years = [...new Set(list.map((g) => dt(g.start).getFullYear()))];
    const filter = $("#filter");
    filter.innerHTML = `<button type="button" data-y="all" aria-pressed="true">${esc(t("uebersicht.alle", "Alle"))}</button>` + years.map((y) => `<button type="button" data-y="${y}" aria-pressed="false">${y}</button>`).join("");
    $("#archive").innerHTML = list.map((g, i) => {
      const cover = g.photos?.[0] ? photoEl(g.photos[0], i, "Foto-Platzhalter") : phBox(i, esc(topt("uebersicht.ohneBild", "Keine Fotos")));
      const np = g.photos?.length || 0, nv = g.videos?.length || 0;
      return `<a class="acard" data-y="${dt(g.start).getFullYear()}" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}">
        <div class="acard__img">${cover}</div>
        <div class="acard__body"><span class="acard__date">${fmt(g.start, { day: "numeric", month: "long", year: "numeric" })}</span>
        <h3 class="acard__title">${esc(g.title)}</h3>
        <p class="acard__meta">${esc(g.ort)} · ${esc(g.art)}${np || nv ? "<br>" : ""}${[np && `${np} ${esc(np === 1 ? t("uebersicht.foto", "Foto") : t("uebersicht.fotos", "Fotos"))}`, nv && `${nv} ${esc(nv === 1 ? t("uebersicht.video", "Video") : t("uebersicht.videos", "Videos"))}`].filter(Boolean).join(" · ")}</p></div></a>`;
    }).join("") || `<div class="empty card">${esc(t("uebersicht.leer", "Noch keine vergangenen Auftritte im Archiv."))}</div>`;
    filter.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", filter).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$(".acard").forEach((c) => (c.hidden = b.dataset.y !== "all" && c.dataset.y !== b.dataset.y));
    });
  }

  function lightbox(photos) {
    const real = photos.map((p, i) => ({ ...p, i })).filter((p) => p.src);
    if (!real.length) return;
    const lb = document.createElement("div");
    lb.className = "lightbox"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Bildansicht");
    lb.innerHTML = `<button class="lb-close" aria-label="Schließen">×</button><button class="lb-prev" aria-label="Zurück">‹</button><img alt=""><button class="lb-next" aria-label="Weiter">›</button>`;
    document.body.appendChild(lb);
    let cur = 0; const img = $("img", lb);
    const show = (n, dir = 1) => {
      cur = (n + real.length) % real.length;
      for (let i = 0; i < real.length && fehlt.has(real[cur].src); i++) cur = (cur + dir + real.length) % real.length; // fehlende Bilder überspringen
      img.src = real[cur].src; img.alt = real[cur].alt || "";
    };
    const close = () => lb.classList.remove("is-open");
    $$(".gallery__item[data-src]").forEach((b) => b.addEventListener("click", () => { show(real.findIndex((r) => r.i === +b.dataset.i)); lb.classList.add("is-open"); }));
    $(".lb-close", lb).onclick = close; $(".lb-prev", lb).onclick = () => show(cur - 1, -1); $(".lb-next", lb).onclick = () => show(cur + 1);
    lb.addEventListener("click", (e) => e.target === lb && close());
    document.addEventListener("keydown", (e) => { if (!lb.classList.contains("is-open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(cur - 1, -1); if (e.key === "ArrowRight") show(cur + 1); });
  }

  function archivDetail() {
    const list = past();
    const id = new URLSearchParams(location.search).get("id");
    const idx = list.findIndex((g) => g.id === id);
    const root = $("#detail");
    if (idx < 0) {
      root.innerHTML = `<section class="pagehero"><div class="container"><h1>${esc(t("detail.fehltTitel", "Nicht gefunden"))}</h1><p class="lead">${esc(t("detail.fehltText", "Diesen Auftritt gibt es im Archiv nicht."))}</p><a class="btn btn--primary" href="archiv.html">${esc(t("detail.fehltKnopf", "Zum Archiv"))}</a></div></section>`;
      return;
    }
    const g = list[idx], prev = list[idx + 1], next = list[idx - 1];
    document.title = `${g.title} | Archiv | Out of Time`;
    const photos = g.photos || [], videos = g.videos || [];
    root.innerHTML = `
      <section class="pagehero"><div class="container">
        <a class="backlink" href="archiv.html">${esc(t("detail.zurueck", "← Zurück zum Archiv"))}</a>
        <span class="eyebrow">${fmt(g.start, { day: "numeric", month: "long", year: "numeric" })} · ${esc(g.art)}</span>
        <h1>${esc(g.title)}</h1>
        <p class="lead">${ICON.pin.replace("<svg", '<svg style="display:inline;width:1em;height:1em;vertical-align:-.12em;margin-right:6px;color:var(--c-cyan)"')}${esc(g.ort)}</p>
      </div></section>
      <section class="section" style="padding-top:20px"><div class="container">
        ${g.text ? `<p class="lead" style="margin-bottom:40px">${mll(g.text)}</p>` : ""}
        ${videos.length ? `<h2 class="subhead" style="display:block;margin:0 0 18px"><span style="font-size:2rem;font-family:var(--head);font-weight:800;text-transform:uppercase">${esc(t("detail.videos", "Videos"))}</span></h2>
          <div class="grid-2" id="vids" style="margin-bottom:48px">${videos.map((v) => videoEl(v, g)).join("")}</div>` : ""}
        ${photos.length ? `<h2 style="font-size:2rem;margin-bottom:18px">${esc(t("detail.fotos", "Fotos"))}</h2>
          <div class="gallery" id="gallery">${photos.map((p, i) => `<button type="button" class="gallery__item"${p.src ? ` data-src="1" data-i="${i}" aria-label="Foto ${i + 1} vergrößern"` : ' tabindex="-1" aria-label="Foto-Platzhalter"'}>${photoEl(p, i)}</button>`).join("")}</div>` : ""}
        <div class="pager" style="margin-top:40px">
          ${prev ? `<a class="btn btn--ghost" href="archiv-auftritt.html?id=${encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>` : "<span></span>"}
          ${next ? `<a class="btn btn--ghost" href="archiv-auftritt.html?id=${encodeURIComponent(next.id)}">${esc(next.title)} →</a>` : "<span></span>"}
        </div>
      </div></section>`;
    bindVideos(root); lightbox(photos);
  }

  /* ---------- Kontakt ---------- */
  function kontakt() {
    renderRefs($("#refs"));
    const form = $("#cform"), sel = $("#topic"), status = $("#status"), btn = $("#sendBtn");
    const cond = $$(".cond");
    const thema = new URLSearchParams(location.search).get("thema");
    if (thema && [...sel.options].some((o) => o.value === thema)) sel.value = thema;
    const ds = val("formular.datenschutz");
    if (typeof ds === "string") {
      const link = (w) => `<a href="datenschutz.html" target="_blank">${w}</a>`;
      $("#dsText").innerHTML = /\[[^\]]+\]/.test(ds) ? ml(ds).replace(/\[([^\]]+)\]/, (_, w) => link(w)) : `${ml(ds)} (${link("Datenschutzerklärung")})`;
    }
    const upd = () => cond.forEach((c) => (c.hidden = !(sel.value === "booking" || sel.value === "techrider")));
    sel.addEventListener("change", upd); upd();
    $("#riderBtn").addEventListener("click", () => {
      sel.value = "techrider"; upd();
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => $("#name").focus({ preventScroll: true }), 600);
    });
    const show = (ok, msg) => { status.className = `status is-show ${ok ? "status--ok" : "status--err"}`; status.textContent = msg; };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const f = Object.fromEntries(new FormData(form));
      if (f.website) return show(true, "Danke!"); // Spam-Falle (Honeypot)
      const topic = sel.options[sel.selectedIndex].text;
      const dd = f.date ? f.date.split("-").reverse().join(".") : "";
      // Übersichtliche Mail: deutsche Beschriftungen, feste Reihenfolge, leere Felder weglassen
      const data = { subject: `${topic} von ${f.name} | Out of Time Website`, from_name: "Out of Time Website", replyto: f.email };
      [["Art der Anfrage", topic], ["Name", f.name], ["E-Mail", f.email], ["Veranstaltung", f.event], ["Wunschtermin", dd], ["Ort", f.place], ["Nachricht", f.message]]
        .forEach(([k, v]) => { if (v && String(v).trim()) data[k] = String(v).trim(); });
      Object.assign(data, D.formExtra || {});
      btn.disabled = true; const label = btn.innerHTML; btn.textContent = t("meldungen.laeuft", "Wird gesendet …");
      try {
        if (!D.formEndpoint) {
          await new Promise((r) => setTimeout(r, 900));
          show(true, "Testmodus: Dein Formular funktioniert, es wurde aber nichts gesendet. Sobald ein Formular-Dienst eingetragen ist, landen die Nachrichten direkt in unserem Postfach.");
        } else {
          let opt = { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) };
          if (/^https:\/\/([a-z0-9-]+\.)*formdall\.de\//i.test(D.formEndpoint)) {
            // Formdall (Deutschland): einfache Feldnamen, damit Platzhalter wie {{name}} im Betreff funktionieren
            const fd = new FormData();
            [["anfrage", topic], ["name", f.name], ["email", f.email], ["veranstaltung", f.event], ["wunschtermin", dd], ["ort", f.place], ["nachricht", f.message]]
              .forEach(([k, v]) => { if (v && String(v).trim()) fd.append(k, String(v).trim()); });
            opt = { method: "POST", headers: { Accept: "application/json" }, body: fd };
          }
          const r = await fetch(D.formEndpoint.trim(), opt);
          if (!r.ok) { console.warn("Formular-Dienst:", r.status, await r.text().catch(() => "")); throw r.status; }
          show(true, t("meldungen.ok", "Danke dir! Deine Nachricht ist bei uns angekommen. Wir melden uns so schnell wie möglich."));
          form.reset(); upd();
        }
      } catch (err) {
        show(false, t("meldungen.fehler", "Das hat leider nicht geklappt. Bitte versuch es später nochmal oder schreib uns auf Instagram (@out.of.time.band).") + (err === 400 || err === 422 ? " Prüf bitte auch deine E-Mail-Adresse." : ""));
      } finally { btn.disabled = false; btn.innerHTML = label; }
    });
  }

  /* ---------- Socials ---------- */
  function socials() {
    const kanal = (k, std, x) => t(k, std).replace(/\{Kanal\}/gi, () => x.name);
    $("#socials").innerHTML = D.socials.map((s) => {
      const inner = `<div class="ico">${ICON[s.key] || ICON.globe}</div><h3>${esc(s.name)}</h3><p>${esc(s.handle)}</p><p>${ml(s.text)}</p>${s.url ? `<span class="go">${esc(t("karten.ansehen", "Ansehen →"))}</span>` : `<span class="go muted">${esc(t("karten.bald", "Folgt bald"))}</span>`}`;
      return s.url ? `<a class="social" href="${url(s.url)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="social social--off">${inner}</div>`;
    }).join("");
    const withPost = D.socials.filter((x) => x.post && ["instagram", "facebook"].includes(x.key));
    if (withPost.length) {
      $("#posts").hidden = false;
      $("#postlist").innerHTML = withPost.map((x, i) => `<div class="card postcard" data-i="${i}"><h3>${esc(kanal("posts.post", "Neuester Post auf {Kanal}", x))}</h3><p class="muted">${ml(kanal("posts.hinweis", "Der Beitrag wird erst nach deinem Klick geladen. Dabei werden Daten an {Kanal} übertragen.", x))}</p><button class="btn btn--ghost" type="button">${esc(t("posts.knopf", "Post anzeigen"))}</button></div>`).join("");
      $$("#postlist .postcard button").forEach((btn) => btn.addEventListener("click", () => {
        const x = withPost[+btn.closest(".postcard").dataset.i];
        try {
          const u = new URL(x.post);
          const host = u.hostname.replace(/^www\./, "");
          if (x.key === "instagram" && host === "instagram.com") u.search = "", u.pathname = u.pathname.replace(/\/?$/, "/") + "embed";
          else if (x.key === "facebook" && (host === "facebook.com" || host === "fb.com")) { var src = "https://www.facebook.com/plugins/post.php?show_text=true&width=500&href=" + encodeURIComponent(x.post); }
          else return;
          const f = document.createElement("iframe");
          f.className = "postframe"; f.loading = "lazy"; f.title = "Beitrag auf " + x.name; f.allow = "encrypted-media"; f.src = src || u.href;
          btn.closest(".postcard").replaceChildren(f);
        } catch (e) { /* ungültiger Link */ }
      }));
    }
    // Instagram: ganzer Link oder nur der Name (@name) möglich
    const insta = (v) => { const s = String(v).trim(); return /^https?:\/\//i.test(s) ? s : /instagram\.com/i.test(s) ? "https://" + s.replace(/^\/+/, "") : `https://www.instagram.com/${encodeURIComponent(s.replace(/^@/, ""))}/`; };
    $("#friends").innerHTML = D.friends.map((f, i) => `
      <div class="friend gborder">
        <div class="friend__img">${f.bild ? `<img class="photo" src="${esc(f.bild)}" alt="${esc(f.name)}" loading="lazy">` : phBox(i + 2, "Foto", "", "border-radius:50%")}</div>
        <div><h3>${esc(f.name)}</h3><p>${mll(f.text)}</p></div>
        <div class="friend__links">${f.url ? `<a class="btn btn--ghost" href="${url(f.url)}" target="_blank" rel="noopener">${esc(f.label || "Zur Website")} ${ICON.arrow}</a>` : ""}${f.insta ? `<a class="btn btn--ghost" href="${esc(insta(f.insta))}" target="_blank" rel="noopener">${ICON.instagram} ${esc(t("freunde.insta", "Zu Instagram"))}</a>` : ""}${f.url || f.insta ? "" : `<span class="badge">${esc(t("freunde.bald", "Link folgt"))}</span>`}</div>
      </div>`).join("");
  }

  /* ---------- Start ---------- */
  applyTexte();
  layout();
  ({ home, band, auftritte, archiv, "archiv-detail": archivDetail, kontakt, socials }[page] || (() => {}))();
  document.documentElement.classList.remove("laedt");
  if (statistik) statistik.los();
  $$(".ico[data-ico]").forEach((el) => (el.innerHTML = ICON[el.dataset.ico] || ""));
  reveal();
  // Sprungziele wie socials.html#freunde: erst springen, wenn die Inhalte da sind
  if (location.hash.length > 1) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();

  /* ---------- Impressum & Datenschutz (Texte kommen aus content/legal.json, Pflege im Admin) ---------- */
  if (page === "legal") {
    const box = $(".legal[data-legal]");
    const ALLOWED = new Set(["H2", "H3", "H4", "P", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "BR", "A", "HR", "BLOCKQUOTE"]);
    const DROP = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "FORM", "INPUT", "BUTTON", "LINK", "META", "SVG", "IMG"]);
    const clean = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) return;
        if (n.nodeType !== 1) { n.remove(); return; }
        if (DROP.has(n.tagName)) { n.remove(); return; }
        clean(n);
        if (n.tagName === "H1") { const h = document.createElement("h2"); h.append(...n.childNodes); n.replaceWith(h); return; }
        if (!ALLOWED.has(n.tagName)) { n.replaceWith(...n.childNodes); return; }
        const href = n.tagName === "A" ? (n.getAttribute("href") || "").trim() : "";
        [...n.attributes].forEach((a) => n.removeAttribute(a.name));
        if (n.tagName === "A") {
          if (/^(https?:|mailto:|tel:|#)/i.test(href)) { n.setAttribute("href", href); if (/^https?:/i.test(href)) { n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener noreferrer"); } }
        }
      });
    };
    const L = await legalLaden;
    if (box) {
      const html = L && L[box.dataset.legal];
      if (html && html.trim()) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        clean(doc.body);
        box.innerHTML = doc.body.innerHTML;
      } else box.innerHTML = "<p>Der Text konnte gerade nicht geladen werden. Bitte lade die Seite neu.</p>";
    }
  }
})();
