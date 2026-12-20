// Pintasan untuk mengambil elemen
const $ = (selector) => document.querySelector(selector);

// Menu navigasi untuk layar kecil
function initNav() {
  const button = $(".nav-toggle");
  const menu = $("#menu");

  function setOpen(open) {
    menu.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  button.addEventListener("click", () => setOpen(!menu.classList.contains("open")));
  // Tutup menu setelah salah satu tautan dipilih
  menu.addEventListener("click", (e) => {
    if (e.target.tagName === "A") setOpen(false);
  });
}

// Mode gelap/terang: ingat pilihan pengguna, default mengikuti pengaturan perangkat
function initTheme() {
  const root = document.documentElement;
  const button = $("#theme-toggle");

  function apply(dark) {
    root.dataset.theme = dark ? "dark" : "light";
    button.setAttribute("aria-pressed", String(dark));
    button.textContent = dark ? "Mode terang" : "Mode gelap";
    window.dispatchEvent(new Event("themechange")); // beri tahu kanvas agar menggambar ulang
  }

  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* penyimpanan tidak tersedia */ }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved ? saved === "dark" : prefersDark);

  button.addEventListener("click", () => {
    const dark = root.dataset.theme !== "dark";
    apply(dark);
    try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) { /* abaikan */ }
  });
}

// Gelombang sinus interaktif: slider mengatur frekuensi
function initWave() {
  const canvas = $("#wave");
  const slider = $("#freq");
  const output = $("#freq-out");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let phase = 0;

  // Sesuaikan ukuran kanvas dengan layar (termasuk layar HP beresolusi tinggi)
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const freq = Number(slider.value);
    const colors = getComputedStyle(document.documentElement); // warna ikut tema aktif
    ctx.clearRect(0, 0, w, h);

    // Garis tengah
    ctx.strokeStyle = colors.getPropertyValue("--line");
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // Gelombang: y = A * sin(2π * f * x / lebar - fase)
    ctx.strokeStyle = colors.getPropertyValue("--teal");
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 2) {
      const y = h / 2 + (h * 0.35) * Math.sin(2 * Math.PI * freq * (x / w) - phase);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function loop() {
    phase += 0.04;
    draw();
    requestAnimationFrame(loop);
  }

  slider.addEventListener("input", () => {
    output.textContent = slider.value;
    if (reduceMotion) draw();
  });
  window.addEventListener("resize", () => { resize(); draw(); });
  window.addEventListener("themechange", draw);

  resize();
  draw();
  if (!reduceMotion) loop(); // pengguna yang mengurangi animasi hanya melihat gambar diam
}

// Tahun otomatis di footer
function initYear() {
  $("#year").textContent = new Date().getFullYear();
}

initNav();
initWave();
initTheme();
initYear();

/* ---------- Animasi teks ---------- */

// Pecah teks per kata. Teks asli disimpan di .sr-only supaya tetap terbaca screen reader.
// mask = true: tiap kata dibungkus agar bisa "muncul dari bawah garis".
function splitWords(el, mask) {
  const text = el.textContent.trim();
  const readable = document.createElement("span");
  readable.className = "sr-only";
  readable.textContent = text;

  const visual = document.createElement("span");
  visual.setAttribute("aria-hidden", "true");

  const inners = text.split(/\s+/).map((word) => {
    const inner = document.createElement("span");
    inner.className = "word-inner";
    inner.textContent = word;
    if (mask) {
      const outer = document.createElement("span");
      outer.className = "word";
      outer.appendChild(inner);
      visual.appendChild(outer);
    } else {
      visual.appendChild(inner);
    }
    visual.appendChild(document.createTextNode(" "));
    return inner;
  });

  el.textContent = "";
  el.append(readable, visual);
  return inners;
}

// MOTION: animasi saat halaman dibuka (nama, lalu teks perkenalan dan tombol)
function initHeroIntro() {
  const { animate, stagger } = Motion;

  const words = splitWords($("h1"), true);
  words.forEach((w) => { w.style.transform = "translateY(110%)"; });
  animate(words, { transform: ["translateY(110%)", "translateY(0%)"] },
    { duration: 0.9, delay: stagger(0.12), ease: [0.22, 1, 0.36, 1] });

  const rest = document.querySelectorAll(".lead, .hero .actions, .wave-panel");
  rest.forEach((el) => { el.style.opacity = 0; });
  animate(rest, { opacity: [0, 1], transform: ["translateY(20px)", "translateY(0px)"] },
    { duration: 0.7, delay: stagger(0.12, { startDelay: 0.5 }), ease: "ease-out" });
}

// GSAP + ScrollTrigger: teks bereaksi saat di-scroll
function initScrollText() {
  gsap.registerPlugin(ScrollTrigger);

  // Judul bagian muncul dari bawah garis ketika masuk layar
  document.querySelectorAll("h2").forEach((heading) => {
    const words = splitWords(heading, true);
    gsap.from(words, {
      yPercent: 110, duration: 0.8, ease: "power3.out", stagger: 0.06,
      scrollTrigger: { trigger: heading, start: "top 85%", once: true },
    });
  });

  // Paragraf bertanda data-scrub: kata menyala satu per satu mengikuti scroll
  document.querySelectorAll("[data-scrub]").forEach((paragraph) => {
    const words = splitWords(paragraph, false);
    gsap.fromTo(words, { opacity: 0.15 }, {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: paragraph, start: "top 80%", end: "bottom 55%", scrub: true },
    });
  });
}

// LENIS: scroll yang halus, disambungkan ke GSAP agar sinkron
function initSmoothScroll() {
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Tautan menu (#tentang, dst.) ikut meluncur halus lewat Lenis
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -96 });
    });
  });
}

// Jalankan hanya jika pengguna tidak meminta animasi dikurangi dan library berhasil dimuat
function initMotion() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  if (typeof Motion !== "undefined") initHeroIntro();
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    initScrollText();
    if (typeof Lenis !== "undefined") initSmoothScroll();
  }
}

initMotion();
