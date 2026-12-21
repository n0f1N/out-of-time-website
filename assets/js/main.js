/* ==========================================================
   OUT OF TIME – Seitenlogik
   Lädt die Inhalte aus dem Ordner /content (.json-Dateien, werden
   im Admin-Bereich gepflegt) und baut Navigation, Footer und Seiten auf.
   Normalerweise musst du hier nichts ändern.
   ========================================================== */
(async () => {
  "use strict";
  const FILES = ["settings", "gigs", "members", "home", "socials"];
  let D;
  try {
    const parts = await Promise.all(FILES.map((f) => fetch(`content/${f}.json`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); })));
    D = Object.assign({}, ...parts);
  } catch (e) {
    document.body.innerHTML = '<div style="font-family:system-ui,sans-serif;max-width:560px;margin:15vh auto;padding:24px;color:#eee"><h1>Inhalte konnten nicht geladen werden</h1><p>Wenn du die Seite per Doppelklick auf index.html geöffnet hast: Das geht seit dem Admin-Umbau nicht mehr, weil Browser das Laden von Dateien direkt vom Rechner blockieren. Öffne die Seite online oder starte lokal einen kleinen Server (siehe ANLEITUNG-ADMIN.txt).</p></div>';
    return;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const page = document.body.dataset.page;

  /* ---------- Inhalte aufbereiten ---------- */
  const slug = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const path = (p) => String(p || "").replace(/^\/+/, ""); // "/assets/…" -> "assets/…"
  const pic = (p) => (typeof p === "string" ? { src: path(p), alt: "" } : { src: path(p && p.src), alt: (p && p.alt) || "" });
  const placeholders = (n) => Array.from({ length: n }, () => ({ src: "", alt: "Foto folgt" }));
  D.reactionTypes = [
    { key: "rock", emoji: "🤘", label: "Rock on" }, { key: "fire", emoji: "🔥", label: "Mega" },
    { key: "love", emoji: "❤️", label: "Love" }, { key: "haha", emoji: "😂", label: "Haha" }, { key: "clap", emoji: "🙌", label: "Applaus" },
  ];
  D.formExtra = D.formKey ? { access_key: D.formKey } : {};
  D.gigs = (D.gigs || []).map((g) => ({
    ...g,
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
    globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/>'),
  };

  /* ---------- Hilfsfunktionen ---------- */
  const dt = (iso) => new Date(iso);
  const LONG = { weekday: "long", day: "numeric", month: "long", year: "numeric" };
  const fmt = (iso, o) => dt(iso).toLocaleDateString("de-DE", o);
  const time = (iso) => dt(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) + " Uhr";
  const isUpcoming = (g) => dt(g.start).getTime() + 6 * 3600e3 > Date.now();
  const upcoming = () => D.gigs.filter(isUpcoming).sort((a, b) => dt(a.start) - dt(b.start));
  const past = () => D.gigs.filter((g) => !isUpcoming(g)).sort((a, b) => dt(b.start) - dt(a.start));
  const pad = (n) => String(n).padStart(2, "0");

  const phBox = (i, label, sub, style = "") =>
    `<div class="ph" style="--px:${(i * 37) % 70 + 8}%;--py:${(i * 53) % 60 + 4}%;width:100%;height:100%;${style}"><span class="ph__tag">${label}${sub ? `<small>${sub}</small>` : ""}</span></div>`;
  const photoEl = (p, i, label = "Foto-Platzhalter") =>
    p.src ? `<img class="photo" src="${esc(p.src)}" alt="${esc(p.alt || "")}" loading="lazy">` : phBox(i, label, pad(i + 1));

  /* ---------- Navigation & Footer ---------- */
  const NAV = [
    { href: "index.html", label: "Start", page: "home" },
    { href: "band.html", label: "Band", page: "band" },
    { href: "auftritte.html", label: "Auftritte", page: "auftritte" },
    { href: "archiv.html", label: "Archiv", page: ["archiv", "archiv-detail"] },
    { href: "socials.html", label: "Socials", page: "socials" },
    { href: "kontakt.html", label: "Kontakt", page: "kontakt", cta: true },
  ];
  const isCur = (n) => [].concat(n.page).includes(page);

  function layout() {
    const links = NAV.map((n) => `<a class="nav__link${n.cta ? " nav__cta" : ""}" href="${n.href}"${isCur(n) ? ' aria-current="page"' : ""}>${n.label}</a>`).join("");
    const mlinks = NAV.map((n) => `<a href="${n.href}"${isCur(n) ? ' aria-current="page"' : ""}>${n.label}</a>`).join("");
    $("#site-header").innerHTML = `
      <a class="skip" href="#main">Zum Inhalt springen</a>
      <header class="nav" id="nav"><div class="nav__inner container">
        <a class="brand" href="index.html" aria-label="Out Of Time – zur Startseite"><img class="brand__mark" src="assets/img/logo-192.png" width="46" height="46" alt=""><img class="brand__word" src="assets/img/wordmark.png" width="152" height="26" alt="Out Of Time"></a>
        <nav class="nav__links" aria-label="Hauptnavigation">${links}</nav>
        <button class="burger" id="burger" aria-expanded="false" aria-controls="mobilemenu" aria-label="Menü öffnen"><span></span><span></span><span></span></button>
      </div></header>
      <nav class="mobilemenu" id="mobilemenu" aria-label="Hauptnavigation mobil">${mlinks}<div class="mobilemenu__foot">Rock &amp; Pop live – aus Wittlich.</div></nav>`;

    const foot = NAV.filter((n) => !n.cta).concat([{ href: "kontakt.html", label: "Kontakt & Booking" }]).map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join("");
    $("#site-footer").innerHTML = `
      <footer class="footer"><div class="container">
        <div class="footer__grid">
          <div class="footer__brand"><img src="assets/img/logo-600.png" alt="Out Of Time Logo" loading="lazy"><p>${esc(D.band.kurz)}</p></div>
          <div><h4>Seiten</h4><ul>${foot}</ul></div>
          <div><h4>Folgen</h4><ul>
            <li><a href="${esc(D.band.instagram)}" target="_blank" rel="noopener">Instagram</a></li>
            <li><a href="${esc(D.band.facebook)}" target="_blank" rel="noopener">Facebook</a></li>
            <li><a href="impressum.html">Impressum</a></li><li><a href="datenschutz.html">Datenschutz</a></li>
          </ul></div>
        </div>
        <div class="footer__bottom"><span>© ${new Date().getFullYear()} Out Of Time · ${esc(D.band.ort)}</span><span>Rock &amp; Pop Cover · Livemusik</span></div>
      </div></footer>`;

    if (D.testMode) document.body.insertAdjacentHTML("beforeend", '<div class="testpill"><b>Testversion</b> · Platzhalter-Inhalte</div>');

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
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Out Of Time//Website//DE", "BEGIN:VEVENT", `UID:${g.id}@out-of-time`, `DTSTAMP:${stamp}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:${t("Out Of Time live: " + g.title)}`, `LOCATION:${t(g.ort)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = `out-of-time-${g.id}.ics`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Startseite ---------- */
  function renderNext(box) {
    const g = upcoming()[0];
    if (!g) {
      box.innerHTML = `<div class="empty"><h3 class="title">Gerade steht noch nichts fest</h3><p>Schau bald wieder vorbei oder frag uns direkt an – wir freuen uns auf euren Anlass.</p><a class="btn btn--primary" href="kontakt.html?thema=booking">Band anfragen</a></div>`;
      return;
    }
    box.innerHTML = `
      <div class="next__top"><div>
        <h3 class="next__name">${esc(g.title)}</h3>
        <div class="next__meta"><span>${ICON.cal}${fmt(g.start, LONG)} · ${time(g.start)}</span><span>${ICON.pin}${esc(g.ort)}</span><span>${ICON.mic}${esc(g.art)}</span></div>
      </div></div>
      <div class="cd" id="cd" role="timer" aria-label="Countdown bis zum nächsten Auftritt">
        ${["Tage", "Stunden", "Minuten", "Sekunden"].map((l) => `<div class="cd__box"><span class="cd__num" data-u="${l}">00</span><span class="cd__label">${l}</span></div>`).join("")}
      </div>
      <div class="next__actions">
        <a class="btn btn--primary" href="auftritte.html">Alle Termine ${ICON.arrow}</a>
        <button class="btn btn--ghost" id="icsBtn" type="button">${ICON.download} In Kalender speichern</button>
        ${g.link ? `<a class="btn btn--ghost" href="${esc(g.link)}" target="_blank" rel="noopener">Infos zur Veranstaltung</a>` : ""}
      </div>`;
    $("#icsBtn").addEventListener("click", () => downloadIcs(g));
    const nums = Object.fromEntries($$(".cd__num", box).map((n) => [n.dataset.u, n]));
    const tick = () => {
      const diff = dt(g.start) - Date.now();
      if (diff <= 0) {
        $("#cd").outerHTML = `<div class="next__live grad-text">Heute live – kommt vorbei! 🤘</div>`;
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
    box.innerHTML = refs.map((g) =>
      `<a class="ref" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}" aria-label="${esc(g.title)} – zum Rückblick im Archiv"><span class="ref__place">${esc(g.ort)}</span><span class="ref__name">${esc(cardName(g))}</span><span class="ref__go">Zum Rückblick →</span></a>`).join("");
    const sec = box.closest("section");
    if (page === "home" && sec) sec.hidden = !refs.length;
  }

  function videoEl(v, i) {
    if (v.youtube) {
      return `<div class="video" data-yt="${esc(v.youtube)}"><div class="ph" style="position:absolute;inset:0;--px:${(i * 37) % 60 + 10}%"></div>
        <button class="video__play" type="button" aria-label="Video abspielen: ${esc(v.title)}"><i>${ICON.play}</i></button><span class="video__cap">${esc(v.title)}</span></div>`;
    }
    return `<div class="video">${phBox(i + 3, "Video-Platzhalter", esc(v.title), "position:absolute;inset:0")}</div>`;
  }
  function bindVideos(root = document) {
    $$(".video[data-yt]", root).forEach((box) => {
      $(".video__play", box).addEventListener("click", () => {
        box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(box.dataset.yt)}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>`;
      });
    });
  }

  function home() {
    renderNext($("#next"));
    const set = D.slider.map((p, i) => `<div class="marquee__item">${photoEl(p, i)}</div>`).join("");
    const m = $("#marquee");
    m.style.setProperty("--dur", `${D.slider.length * 8}s`);
    m.closest("section").hidden = !D.slider.length;
    m.innerHTML = `<div class="marquee__track"><div class="marquee__set">${set}</div><div class="marquee__set" aria-hidden="true">${set}</div></div>`;
    $("#songs").innerHTML = D.songs.map((s) => `<li class="chip">${esc(s)}</li>`).join("") + `<li class="chip chip--more">… und viele mehr</li>`;
    renderRefs($("#refs"));
    $("#videos").closest("section").hidden = !D.homeVideos.length;
    $("#videos").innerHTML = D.homeVideos.map(videoEl).join("");
    bindVideos($("#videos"));
  }

  /* ---------- Band ---------- */
  function band() {
    const sil = '<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><circle cx="100" cy="54" r="34"/><path d="M18 160c0-46 37-72 82-72s82 26 82 72z"/></svg>';
    $("#members").innerHTML = D.members.map((m, i) => {
      const portrait = m.portrait
        ? `<img class="photo" src="${esc(m.portrait)}" alt="Portrait von ${esc(m.name)}" loading="lazy">`
        : `<div class="ph" style="position:absolute;inset:0;--px:${(i * 29) % 60 + 10}%"></div>${sil}<span class="ph__tag">Portrait-Platzhalter</span>`;
      const live = m.live
        ? `<img class="photo" src="${esc(m.live)}" alt="${esc(m.name)} live auf der Bühne" loading="lazy">`
        : `<div class="ph ph--live" style="position:absolute;inset:0"></div><span class="ph__tag">Live-Platzhalter</span>`;
      return `<article class="member">
        <div class="member__img" role="button" tabindex="0" aria-pressed="false" aria-label="${esc(m.name)}: Live-Bild ein- oder ausblenden">
          <div class="member__portrait">${portrait}</div>
          <div class="member__live">${live}<span class="member__badge"><i></i>Live</span></div>
          <span class="member__hint"><span class="h-hover">Drüberfahren: live</span><span class="h-touch">Tippen: live</span></span>
        </div>
        <div class="member__body"><span class="member__role">${esc(m.role)}</span><h3 class="member__name">${esc(m.name)}</h3><p class="member__fact">${esc(m.fact)}</p></div>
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
        <div class="gig__meta"><span>${ICON.clock}${time(g.start)}</span><span>${ICON.pin}${esc(g.ort)}</span></div></div>
      <span class="badge">${esc(g.art)}</span>`;
    if (isPast) return `<a class="gig gig--past" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}">${inner}</a>`;
    return g.link ? `<a class="gig" href="${esc(g.link)}" target="_blank" rel="noopener">${inner}</a>` : `<article class="gig">${inner}</article>`;
  }
  function auftritte() {
    const up = upcoming(), pa = past();
    $("#upcoming").innerHTML = up.length ? up.map((g) => gigRow(g, false)).join("") : `<div class="empty card">Aktuell stehen keine Termine fest – schau bald wieder vorbei oder <a class="grad-text" href="kontakt.html?thema=booking"><b>frag uns an</b></a>.</div>`;
    $("#past").innerHTML = pa.map((g) => gigRow(g, true)).join("");
  }

  /* ---------- Archiv ---------- */
  function archiv() {
    const list = past();
    const years = [...new Set(list.map((g) => dt(g.start).getFullYear()))];
    const filter = $("#filter");
    filter.innerHTML = `<button type="button" data-y="all" aria-pressed="true">Alle</button>` + years.map((y) => `<button type="button" data-y="${y}" aria-pressed="false">${y}</button>`).join("");
    $("#archive").innerHTML = list.map((g, i) => {
      const cover = g.photos?.[0] ? photoEl(g.photos[0], i, "Foto-Platzhalter") : phBox(i, "Foto-Platzhalter");
      const np = g.photos?.length || 0, nv = g.videos?.length || 0;
      return `<a class="acard" data-y="${dt(g.start).getFullYear()}" href="archiv-auftritt.html?id=${encodeURIComponent(g.id)}">
        <div class="acard__img">${cover}</div>
        <div class="acard__body"><span class="acard__date">${fmt(g.start, { day: "numeric", month: "long", year: "numeric" })}</span>
        <h3 class="acard__title">${esc(g.title)}</h3>
        <p class="acard__meta">${esc(g.ort)} · ${esc(g.art)}<br>${np} Fotos${nv ? ` · ${nv} ${nv === 1 ? "Video" : "Videos"}` : ""}</p></div></a>`;
    }).join("") || `<div class="empty card">Noch keine vergangenen Auftritte im Archiv.</div>`;
    filter.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", filter).forEach((x) => x.setAttribute("aria-pressed", x === b));
      $$(".acard").forEach((c) => (c.hidden = b.dataset.y !== "all" && c.dataset.y !== b.dataset.y));
    });
  }

  function reactionsBlock(g) {
    const key = `oot_react_${g.id}`;
    let mine = ""; try { mine = localStorage.getItem(key) || ""; } catch (e) {}
    const base = g.reactions || {}, box = $("#reactions");
    const draw = () => (box.innerHTML = D.reactionTypes.map((r) =>
      `<button class="react" type="button" data-k="${r.key}" aria-pressed="${mine === r.key}" aria-label="${r.label}" title="${r.label}"><span class="em">${r.emoji}</span><span class="n">${(base[r.key] || 0) + (mine === r.key ? 1 : 0)}</span></button>`).join(""));
    draw();
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".react"); if (!b) return;
      mine = mine === b.dataset.k ? "" : b.dataset.k;
      try { localStorage.setItem(key, mine); } catch (err) {}
      draw();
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
    const show = (n) => { cur = (n + real.length) % real.length; img.src = real[cur].src; img.alt = real[cur].alt || ""; };
    const close = () => lb.classList.remove("is-open");
    $$(".gallery__item[data-src]").forEach((b) => b.addEventListener("click", () => { show(real.findIndex((r) => r.i === +b.dataset.i)); lb.classList.add("is-open"); }));
    $(".lb-close", lb).onclick = close; $(".lb-prev", lb).onclick = () => show(cur - 1); $(".lb-next", lb).onclick = () => show(cur + 1);
    lb.addEventListener("click", (e) => e.target === lb && close());
    document.addEventListener("keydown", (e) => { if (!lb.classList.contains("is-open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(cur - 1); if (e.key === "ArrowRight") show(cur + 1); });
  }

  function archivDetail() {
    const list = past();
    const id = new URLSearchParams(location.search).get("id");
    const idx = list.findIndex((g) => g.id === id);
    const root = $("#detail");
    if (idx < 0) {
      root.innerHTML = `<section class="pagehero"><div class="container"><h1>Nicht gefunden</h1><p class="lead">Diesen Auftritt gibt es im Archiv nicht.</p><a class="btn btn--primary" href="archiv.html">Zum Archiv</a></div></section>`;
      return;
    }
    const g = list[idx], prev = list[idx + 1], next = list[idx - 1];
    document.title = `${g.title} – Archiv · Out Of Time`;
    const photos = g.photos || [], videos = g.videos || [];
    root.innerHTML = `
      <section class="pagehero"><div class="container">
        <a class="backlink" href="archiv.html">← Zurück zum Archiv</a>
        <span class="eyebrow">${fmt(g.start, { day: "numeric", month: "long", year: "numeric" })} · ${esc(g.art)}</span>
        <h1>${esc(g.title)}</h1>
        <p class="lead">${ICON.pin.replace("<svg", '<svg style="display:inline;width:1em;height:1em;vertical-align:-.12em;margin-right:6px;color:var(--c-cyan)"')}${esc(g.ort)}</p>
      </div></section>
      <section class="section" style="padding-top:20px"><div class="container">
        ${g.text ? `<p class="lead" style="margin-bottom:40px">${esc(g.text)}</p>` : ""}
        ${videos.length ? `<h2 class="subhead" style="display:block;margin:0 0 18px"><span style="font-size:2rem;font-family:var(--head);font-weight:800;text-transform:uppercase">Videos</span></h2>
          <div class="grid-2" id="vids" style="margin-bottom:48px">${videos.map(videoEl).join("")}</div>` : ""}
        ${photos.length ? `<h2 style="font-size:2rem;margin-bottom:18px">Fotos</h2>
          <div class="gallery" id="gallery">${photos.map((p, i) => `<button type="button" class="gallery__item"${p.src ? ` data-src="1" data-i="${i}" aria-label="Foto ${i + 1} vergrößern"` : ' tabindex="-1" aria-label="Foto-Platzhalter"'}>${photoEl(p, i)}</button>`).join("")}</div>` : ""}
        <div class="card" style="margin-top:56px">
          <h2 style="font-size:2rem;margin-bottom:6px">Wie war's?</h2>
          <p class="muted" style="margin-bottom:18px">Gib dem Auftritt eine Reaktion – einmal tippen, nochmal tippen zum Zurücknehmen.</p>
          <div class="reactions" id="reactions" role="group" aria-label="Reaktionen"></div>
          <p class="note">Hinweis: Reaktionen werden vorerst nur in deinem Browser gespeichert.</p>
        </div>
        <div class="pager" style="margin-top:40px">
          ${prev ? `<a class="btn btn--ghost" href="archiv-auftritt.html?id=${encodeURIComponent(prev.id)}">← ${esc(prev.title)}</a>` : "<span></span>"}
          ${next ? `<a class="btn btn--ghost" href="archiv-auftritt.html?id=${encodeURIComponent(next.id)}">${esc(next.title)} →</a>` : "<span></span>"}
        </div>
      </div></section>`;
    bindVideos(root); reactionsBlock(g); lightbox(photos);
  }

  /* ---------- Kontakt ---------- */
  function kontakt() {
    renderRefs($("#refs"));
    const form = $("#cform"), sel = $("#topic"), status = $("#status"), btn = $("#sendBtn");
    const cond = $$(".cond");
    const t = new URLSearchParams(location.search).get("thema");
    if (t && [...sel.options].some((o) => o.value === t)) sel.value = t;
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
      const data = { subject: `${topic} von ${f.name} – Out Of Time Website`, from_name: "Out Of Time Website", replyto: f.email };
      [["Art der Anfrage", topic], ["Name", f.name], ["E-Mail", f.email], ["Veranstaltung", f.event], ["Wunschtermin", dd], ["Ort", f.place], ["Nachricht", f.message]]
        .forEach(([k, v]) => { if (v && String(v).trim()) data[k] = String(v).trim(); });
      Object.assign(data, D.formExtra || {});
      btn.disabled = true; const label = btn.innerHTML; btn.textContent = "Wird gesendet …";
      try {
        if (!D.formEndpoint) {
          await new Promise((r) => setTimeout(r, 900));
          show(true, "Testmodus: Dein Formular funktioniert, es wurde aber nichts gesendet. Sobald ein Formular-Dienst eingetragen ist, landen die Nachrichten direkt in unserem Postfach.");
        } else {
          const r = await fetch(D.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(data) });
          if (!r.ok) throw new Error(r.status);
          show(true, "Danke dir! Deine Nachricht ist bei uns angekommen – wir melden uns so schnell wie möglich.");
          form.reset(); upd();
        }
      } catch (err) {
        show(false, "Das hat leider nicht geklappt. Bitte versuch es später nochmal oder schreib uns auf Instagram (@out.of.time.band).");
      } finally { btn.disabled = false; btn.innerHTML = label; }
    });
  }

  /* ---------- Socials ---------- */
  function socials() {
    $("#socials").innerHTML = D.socials.map((s) => {
      const inner = `<div class="ico">${ICON[s.key] || ICON.globe}</div><h3>${esc(s.name)}</h3><p>${esc(s.handle)}</p><p>${esc(s.text)}</p>${s.url ? '<span class="go">Ansehen →</span>' : '<span class="go muted">Folgt bald</span>'}`;
      return s.url ? `<a class="social" href="${esc(s.url)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="social social--off">${inner}</div>`;
    }).join("");
    const withPost = D.socials.filter((x) => x.post && ["instagram", "facebook"].includes(x.key));
    if (withPost.length) {
      $("#posts").hidden = false;
      $("#postlist").innerHTML = withPost.map((x, i) => `<div class="card postcard" data-i="${i}"><h3>Neuester Post auf ${esc(x.name)}</h3><p class="muted">Der Beitrag wird erst nach deinem Klick geladen. Dabei werden Daten an ${esc(x.name)} übertragen.</p><button class="btn btn--ghost" type="button">Post anzeigen</button></div>`).join("");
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
    $("#friends").innerHTML = D.friends.map((f, i) => `
      <div class="friend gborder">
        <div class="friend__img">${f.bild ? `<img class="photo" src="${esc(f.bild)}" alt="${esc(f.name)}" loading="lazy">` : phBox(i + 2, "Foto", "", "border-radius:50%")}</div>
        <div><h3>${esc(f.name)}</h3><p>${esc(f.text)}</p></div>
        ${f.url ? `<a class="btn btn--ghost" href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.label || "Website")} ${ICON.arrow}</a>` : `<span class="badge">Link folgt</span>`}
      </div>`).join("");
  }

  /* ---------- Start ---------- */
  layout();
  ({ home, band, auftritte, archiv, "archiv-detail": archivDetail, kontakt, socials }[page] || (() => {}))();
  $$(".ico[data-ico]").forEach((el) => (el.innerHTML = ICON[el.dataset.ico] || ""));
  reveal();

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
    try {
      const L = await fetch("content/legal.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("legal"); return r.json(); });
      const html = box && L[box.dataset.legal];
      if (html && html.trim()) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        clean(doc.body);
        box.innerHTML = doc.body.innerHTML;
      }
    } catch (e) { /* Fallback: der feste Text in der HTML-Datei bleibt stehen */ }
  }
})();
