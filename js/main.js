/*
 * ryanbieker.com
 *
 * Each block below runs one feature of the page:
 *   1. Helpers
 *   2. Contact email
 *   3. Dot-matrix header sign
 *   4. Gameplay clips
 *   5. Austin clock
 *   6. Screenshot showcases (Dot)
 *   7. Build steps (Dot)
 *   8. Photo viewer (Home)
 *  9. Design notes
 *  10. Tabs
 *  11. Liquid tab bar
 */

/* ---------- 1. Helpers ---------- */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function cssColor(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
}

/* ---------- 2. Contact email ---------- */

// Put together in the browser so that simple scrapers don't pick it up.
const mailLink = $("#mail");
const address = ["rbieker", "proton.me"].join("@");
mailLink.textContent = address;
mailLink.href = `mailto:${address}`;

/* ---------- 3. Dot-matrix header sign ---------- */

// 5 x 7 letters. "1" is a lit dot.
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
};

// The words the sign shows for each tab.
const TAB_WORDS = {
  home: "RYAN BIEKER",
  work: "WORK",
  dot: "DOT",
  portfolio: "PORTFOLIO",
  play: "PLAY",
};

// The board works like an old departures sign: every character has its own flap,
// which riffles through a few letters before it lands.
const sign = $("#sign");
const colors = {
  lit: cssColor("gold"),
  unlit: "#322e27",
  top: "#1c1915",
  bottom: "#151310",
  seam: "#0b0a08",
};

const STEP = 95; // milliseconds for one flap to fall
const LETTERS = Object.keys(FONT);

const homeTitle = document.title;
let frame = null; // the pending redraw, if there is one
let currentTab = "home";
const flaps = new Map(); // "row,column" to { letters, start, x, y }
let tile = { width: 30, height: 42, gap: 3 };

// The letter a flap shows now, the one it is turning to and how far it has got.
function flapState(flap, now) {
  const steps = flap.letters.length - 1;
  const time = Math.min(steps, Math.max(0, (now - flap.start) / STEP));
  const step = Math.floor(time);
  return {
    from: flap.letters[step],
    to: flap.letters[Math.min(steps, step + 1)],
    turn: time - step,
    moving: now - flap.start < steps * STEP,
  };
}

// Sends one flap through a few random letters to the target.
function flipTo(flap, target, delay) {
  const now = performance.now();
  const { from } = flapState(flap, now);
  const extra = 3 + Math.floor(Math.random() * 4);
  const random = () => LETTERS[Math.floor(Math.random() * LETTERS.length)];
  flap.letters = prefersReducedMotion
    ? [target]
    : [from, ...Array.from({ length: extra }, random), target];
  flap.start = now + delay;
  requestDraw();
}

// Lays out the board for the current tab and flips whatever has to change.
function setSign() {
  // The canvas replaces the plain heading, which stays available to screen readers.
  sign.style.display = "block";
  $("#name").style.cssText =
    "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";

  const width = sign.clientWidth;
  const isNarrow = width < 620;
  const columns = isNarrow ? 9 : 11; // room for "PORTFOLIO", or the full name
  const lines =
    currentTab === "home" && isNarrow ? ["RYAN", "BIEKER"] : [TAB_WORDS[currentTab]];

  const gap = isNarrow ? 4 : 6;
  const tileWidth = (width - gap * (columns - 1)) / columns;
  tile = { width: tileWidth, height: tileWidth * 1.4, gap };
  sign.style.height = `${lines.length * tile.height + (lines.length - 1) * gap}px`;

  const wanted = new Set();
  lines.forEach((line, row) => {
    for (let column = 0; column < columns; column++) {
      const key = `${row},${column}`;
      const target = line[column] ?? " ";
      wanted.add(key);
      if (!flaps.has(key)) flaps.set(key, { letters: [" "], start: 0 });
      const flap = flaps.get(key);
      flap.x = column * (tile.width + gap);
      flap.y = row * (tile.height + gap);
      if (flap.letters.at(-1) !== target) flipTo(flap, target, column * 55 + row * 140);
    }
  });
  flaps.forEach((flap, key) => wanted.has(key) || flaps.delete(key));
  requestDraw();
}

// Matches the canvas to its size on screen, clears it and returns the context.
function prepareCanvas(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 2);

  if (canvas.lastWidth !== width || canvas.lastHeight !== height) {
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.lastWidth = width;
    canvas.lastHeight = height;
  }

  const context = canvas.getContext("2d");
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, width, height);
  return context;
}

// The top or bottom half of one flap. "squash" below 1 folds it toward the middle.
function drawHalf(context, flap, letter, isTop, squash = 1) {
  const { width, height } = tile;
  const half = height / 2;
  const middle = flap.y + half;

  context.save();
  context.translate(0, middle);
  context.scale(1, squash);
  context.translate(0, -middle);

  context.beginPath();
  const radius = width * 0.14;
  context.roundRect(
    flap.x,
    isTop ? flap.y : middle,
    width,
    half,
    isTop ? [radius, radius, 0, 0] : [0, 0, radius, radius],
  );
  context.fillStyle = isTop ? colors.top : colors.bottom;
  context.fill();
  context.clip();

  // The letter, as a 5 x 7 grid of dots centered on the flap.
  const pitch = width / 6.4;
  const left = flap.x + (width - pitch * 4) / 2;
  const top = middle - pitch * 3;
  for (let row = 0; row < 7; row++) {
    for (let column = 0; column < 5; column++) {
      const lit = FONT[letter]?.[row][column] === "1";
      context.fillStyle = lit ? colors.lit : colors.unlit;
      context.beginPath();
      context.arc(
        left + column * pitch,
        top + row * pitch,
        pitch * (lit ? 0.43 : 0.16),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }

  // A falling flap catches less light the flatter it gets.
  if (squash < 1) {
    context.fillStyle = `rgba(0, 0, 0, ${0.5 * (1 - squash)})`;
    context.fillRect(flap.x, flap.y, width, height);
  }
  context.restore();
}

// Draws the whole board and says whether any flap is still moving.
function drawSign(now) {
  const context = prepareCanvas(sign);
  let moving = false;

  flaps.forEach((flap) => {
    const state = flapState(flap, now);
    moving ||= state.moving;

    if (state.from === state.to) {
      drawHalf(context, flap, state.from, true);
      drawHalf(context, flap, state.from, false);
    } else {
      // Behind: the next letter's top and the old letter's bottom.
      drawHalf(context, flap, state.to, true);
      drawHalf(context, flap, state.from, false);
      // In front: the flap falling from the top half to the bottom half.
      if (state.turn < 0.5) {
        drawHalf(context, flap, state.from, true, 1 - state.turn * 2);
      } else {
        drawHalf(context, flap, state.to, false, state.turn * 2 - 1);
      }
    }

    context.fillStyle = colors.seam;
    context.fillRect(flap.x, flap.y + tile.height / 2 - 0.75, tile.width, 1.5);
  });
  return moving;
}

// Draws only while flaps are moving.
function requestDraw() {
  if (!frame) frame = requestAnimationFrame(animate);
}

function animate(now) {
  frame = null;
  if (drawSign(now)) requestDraw();
}

// Touching or hovering over a letter flips it again.
let touched = null;

function flipUnderPointer(event) {
  const box = sign.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const flap = [...flaps.values()].find(
    (f) => x >= f.x && x < f.x + tile.width && y >= f.y && y < f.y + tile.height,
  );
  if (flap && flap !== touched && !prefersReducedMotion) {
    const letter = flap.letters.at(-1);
    if (letter !== " " && !flapState(flap, performance.now()).moving) flipTo(flap, letter, 0);
  }
  touched = flap ?? null;
}

sign.addEventListener("pointermove", flipUnderPointer);
sign.addEventListener("pointerdown", flipUnderPointer);
sign.addEventListener("pointerleave", () => (touched = null));

/* ---------- 4. Gameplay clips ---------- */

// Clips only play while they are on screen.
const clipWatcher = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ target: video, isIntersecting }) => {
      if (isIntersecting && !prefersReducedMotion) video.play().catch(() => {});
      else video.pause();
    });
  },
  { threshold: 0.4 },
);

$$(".play video, .feat video, .work video").forEach((video) => {
  video.muted = true;
  if (prefersReducedMotion) video.controls = true;
  clipWatcher.observe(video);
});

/* ---------- 5. Austin clock ---------- */

try {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  const tick = () => ($("#clock").textContent = formatter.format(new Date()));
  tick();
  setInterval(tick, 1000);
} catch (error) {
  // Very old browsers without time zone support just don't show the time.
}

/* ---------- 6. Screenshot showcases (Dot) ---------- */

// Each app's screenshots fade slowly from one to the next while on screen.
// The progress bar's CSS animation is the timer: when it ends, the next one shows.
$$(".car").forEach((car) => {
  const track = car.querySelector(".track");
  const slides = [...track.querySelectorAll("figure")];
  const controls = car.querySelector(".ctl");
  const name = track.getAttribute("aria-label");

  const bars = slides.map((slide, i) => {
    const bar = document.createElement("button");
    bar.type = "button";
    bar.className = "bar";
    bar.setAttribute("aria-label", `${name}: ${i + 1} of ${slides.length}`);
    bar.append(document.createElement("i"));
    bar.addEventListener("click", () => show(i));
    return bar;
  });

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "pause";
  controls.replaceChildren(...bars, ...(prefersReducedMotion ? [] : [toggle]));

  let current = 0;
  let paused = false;
  let visible = false;

  function update() {
    car.classList.toggle("playing", visible && !paused && !prefersReducedMotion);
    toggle.textContent = paused ? "▶" : "❚❚";
    toggle.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("on", i === current);
      slide.setAttribute("aria-hidden", i !== current);
    });
    bars.forEach((bar, i) => bar.classList.toggle("on", i === current));
  }

  controls.addEventListener("animationend", () => show(current + 1));
  toggle.addEventListener("click", () => {
    paused = !paused;
    update();
  });

  // Swipe or use the arrow keys to move by hand.
  let startX = null;
  track.addEventListener("pointerdown", (event) => (startX = event.clientX));
  track.addEventListener("pointerup", (event) => {
    const moved = startX === null ? 0 : event.clientX - startX;
    if (Math.abs(moved) > 40) show(current - Math.sign(moved));
    startX = null;
  });
  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") show(current + 1);
    if (event.key === "ArrowLeft") show(current - 1);
  });

  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      update();
    },
    { threshold: 0.5 },
  ).observe(track);

  show(0);
  update();
});

// Each app fades and rises in step with the scroll, and back out again on the way up.
const apps = $$(".app");
let fadeFrame = null;

function fadeApps() {
  fadeFrame = null;
  const distance = innerHeight * 0.45; // how far an app travels to become solid
  apps.forEach((app) => {
    const progress = (innerHeight - app.getBoundingClientRect().top) / distance;
    app.style.setProperty("--shown", Math.min(1, Math.max(0, progress)).toFixed(3));
  });
}

function requestFade() {
  if (!fadeFrame) fadeFrame = requestAnimationFrame(fadeApps);
}

addEventListener("scroll", requestFade, { passive: true });
addEventListener("resize", requestFade);
addEventListener("hashchange", requestFade);
requestFade();

/* ---------- 7. Build steps ---------- */

const stepButtons = $$(".steps button");

function makeDetail(heading, text) {
  const paragraph = document.createElement("p");
  const label = document.createElement("b");
  label.textContent = heading;
  paragraph.append(label, text);
  return paragraph;
}

// Opens one step and closes the others.
function openStep(selected) {
  stepButtons.forEach((button) => {
    const item = button.parentNode;
    const isOpen = button === selected;
    item.classList.toggle("now", isOpen);
    button.setAttribute("aria-expanded", isOpen);
    item.querySelector(".detail")?.remove();
    if (!isOpen) return;

    const detail = document.createElement("div");
    detail.className = "detail";
    detail.append(
      makeDetail("My role", button.dataset.me),
      makeDetail("Where AI helps", button.dataset.ai),
    );
    item.append(detail);
  });
}

stepButtons.forEach((button) => button.addEventListener("click", () => openStep(button)));
openStep(stepButtons[0]);

/* ---------- 8. Photo viewer ---------- */

const viewer = $(".zoom");
const viewerImage = viewer.querySelector("img");
const viewerCount = viewer.querySelector("span");
const photos = $$(".wall img");
let photoIndex = 0;
let touchStartX = null;
let swiped = false;

function showPhoto(index) {
  photoIndex = (index + photos.length) % photos.length; // wraps at both ends
  viewerImage.src = photos[photoIndex].src;
  viewerImage.alt = photos[photoIndex].alt;
  viewerCount.textContent = `${photoIndex + 1} of ${photos.length}`;
}

$(".wall").addEventListener("click", (event) => {
  const image = event.target.closest("button")?.querySelector("img");
  if (!image) return;
  showPhoto(photos.indexOf(image));
  viewer.showModal();
});

viewer.addEventListener("click", (event) => {
  const arrow = event.target.closest("[data-d]");
  if (arrow) showPhoto(photoIndex + Number(arrow.dataset.d));
  else if (!event.target.closest("nav") && !swiped) viewer.close();
  swiped = false;
});

viewer.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") showPhoto(photoIndex - 1);
  if (event.key === "ArrowRight") showPhoto(photoIndex + 1);
});

viewer.addEventListener(
  "touchstart",
  (event) => {
    touchStartX = event.touches[0].clientX;
    swiped = false;
  },
  { passive: true },
);

viewer.addEventListener("touchend", (event) => {
  const distance = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(distance) <= 45) return;
  swiped = true;
  showPhoto(photoIndex + (distance < 0 ? 1 : -1));
});

/* ---------- 9. Design notes ---------- */

const studies = $$(".study");

$$("[data-study]").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = $(`#study-${button.dataset.study}`);
    panel.showModal();
    panel.scrollTop = 0;
  });
});

studies.forEach((panel) => {
  panel.addEventListener("click", (event) => {
    // The Close button, or a tap on the dimmed area around the modal.
    const box = panel.getBoundingClientRect();
    const outside =
      event.target === panel &&
      (event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom);
    if (outside || event.target.closest("[data-close]")) panel.close();
  });
});

/* ---------- 10. Tabs ---------- */

// Shows the section that matches the address, for example #work.
// An address like #dot-dotpad opens the Dot tab at that app's card.
function showTab(isFirstLoad) {
  const requested = location.hash.slice(1);
  const appCard = requested.startsWith("dot-") ? document.getElementById(requested) : null;
  const tab = appCard ? "dot" : requested;
  const next = TAB_WORDS[tab] ? tab : "home";
  const changed = next !== currentTab;
  currentTab = next;

  $$("[data-v]").forEach((element) => {
    element.classList.toggle("on", element.dataset.v === currentTab);
  });
  $$("nav a").forEach((link) => {
    if (link.getAttribute("href") === `#${currentTab}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  const label = $(`nav a[href="#${currentTab}"]`).textContent;
  document.title = currentTab === "home" ? homeTitle : `${label} - Ryan Bieker`;

  if (isFirstLoad || changed) {
    setSign();
    scrollTo({ top: 0, behavior: "instant" });
  }
  if (appCard) appCard.scrollIntoView({ behavior: "instant" });
}

// Phones start with six photos.
$(".more").addEventListener("click", (event) => {
  const open = $(".wall").classList.toggle("all");
  event.target.setAttribute("aria-expanded", open);
  event.target.textContent = open ? "Show fewer photos" : `Show all ${$$(".wall img").length} photos`;
});

document.documentElement.classList.add("tabbed");
addEventListener("hashchange", () => {
  viewer.close();
  studies.forEach((panel) => panel.close());
  showTab(false);
});
addEventListener("load", () => {
  setTimeout(() => scrollTo({ top: 0, behavior: "instant" }), 0);
});
showTab(true);

let lastWidth = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === lastWidth) return;
  lastWidth = innerWidth;
  setSign();
});

/* ---------- 11. Liquid tab bar ---------- */

// The chosen tab slides over to the RB button and melts into it. The shapes are
// drawn in an SVG behind the links: a blur plus a contrast filter makes nearby
// shapes join with a stretchy neck.
(function liquidTabs() {
  const nav = $("body > nav");
  const row = nav.querySelector("div");
  const HEIGHT = 40;
  const TOP = 8;
  const GAP = 7;
  const NS = "http://www.w3.org/2000/svg";

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `
    <defs>
      <filter id="goo" x="-10%" y="-60%" width="120%" height="220%" color-interpolation-filters="sRGB">
        <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
      </filter>
    </defs>
    <g class="chips"></g>
    <g class="liquid" filter="url(#goo)"></g>
    <line class="divide" y1="${TOP + 11}" y2="${TOP + HEIGHT - 11}" />`;
  row.prepend(svg);

  const shape = (group) => {
    const path = document.createElementNS(NS, "path");
    svg.querySelector(group).append(path);
    return path;
  };

  const tabs = [...row.querySelectorAll("a")].map((link) => ({
    link,
    chip: shape(".chips"),
    blob: shape(".liquid"),
    isHome: link.classList.contains("home"),
    x: 0,
    speed: 0,
    target: 0,
    width: 0,
    fill: 0,
    wobble: -1e4, // when it was last disturbed
  }));
  const home = tabs.find((tab) => tab.isHome);
  nav.classList.add("liquid-on");

  const isCurrent = (tab) => tab.link.getAttribute("aria-current") === "page";

  // Works out where every pill belongs, with the chosen one joined to RB.
  function layout() {
    tabs.forEach((tab) => (tab.width = tab.isHome ? HEIGHT : tab.link.offsetWidth));
    const current = tabs.find((tab) => isCurrent(tab) && !tab.isHome);
    const order = [home, ...(current ? [current] : []), ...tabs.filter((t) => t !== home && t !== current)];
    let x = 0;
    order.forEach((tab) => {
      const joined = tab === current;
      if (x) x += joined ? -6 : GAP;
      tab.target = x;
      x += tab.width;
    });
    const start = (row.clientWidth - x) / 2;
    tabs.forEach((tab) => (tab.target += start));
  }

  // A pill outline whose top and bottom ripple while "wave" is above zero.
  function pill(x, width, height, wave, time) {
    const radius = height / 2;
    const middle = TOP + HEIGHT / 2;
    const flat = Math.max(0, width - height);
    const points = [];
    // the ripple fades out toward the rounded ends, so the outline stays smooth
    const ripple = (px, i) => wave * Math.sin(px / 9 + time / 60) * Math.sin((Math.PI * i) / 10);
    for (let i = 0; i <= 10; i++) {
      const px = x + radius + (flat * i) / 10;
      points.push([px, middle - radius + ripple(px, i)]);
    }
    for (let i = 1; i < 20; i++) {
      const angle = -Math.PI / 2 + (Math.PI * i) / 20;
      points.push([x + radius + flat + Math.cos(angle) * radius, middle + Math.sin(angle) * radius]);
    }
    for (let i = 10; i >= 0; i--) {
      const px = x + radius + (flat * i) / 10;
      points.push([px, middle + radius - ripple(px + 20, i)]);
    }
    for (let i = 1; i < 20; i++) {
      const angle = Math.PI / 2 + (Math.PI * i) / 20;
      points.push([x + radius + Math.cos(angle) * radius, middle + Math.sin(angle) * radius]);
    }
    return `M${points.map(([px, py]) => `${px.toFixed(1)} ${py.toFixed(1)}`).join("L")}Z`;
  }

  let running = null;
  let last = 0;

  function draw(now) {
    running = null;
    const step = Math.min(2, (now - last) / 16.7 || 1);
    last = now;
    let busy = false;

    tabs.forEach((tab) => {
      const filled = tab.isHome || isCurrent(tab) ? 1 : 0;
      if (prefersReducedMotion) {
        tab.x = tab.target;
        tab.fill = filled;
      } else {
        // a soft spring for the slide, an ease for the fill
        tab.speed = (tab.speed + (tab.target - tab.x) * 0.06 * step) * Math.pow(0.74, step);
        tab.x += tab.speed * step;
        tab.fill += (filled - tab.fill) * Math.min(1, (filled ? 0.16 : 0.09) * step);
      }

      const age = now - tab.wobble;
      const wave = age < 900 && !prefersReducedMotion ? 3.2 * Math.exp(-age / 260) : 0;
      if (Math.abs(tab.target - tab.x) > 0.2 || Math.abs(tab.speed) > 0.2) busy = true;
      if (Math.abs(filled - tab.fill) > 0.01 || wave) busy = true;

      tab.link.style.transform = `translateX(${tab.x.toFixed(2)}px)`;
      tab.link.classList.toggle("filled", tab.fill > 0.25);
      tab.chip.setAttribute("d", pill(tab.x + 1, tab.width - 2, HEIGHT - 2, wave, now));
      tab.chip.style.opacity = 1 - tab.fill;
      tab.blob.setAttribute(
        "d",
        tab.fill > 0.02 ? pill(tab.x, tab.width, HEIGHT * tab.fill, wave, now) : "",
      );
    });

    const current = tabs.find((tab) => isCurrent(tab) && !tab.isHome);
    const divide = svg.querySelector(".divide");
    const joined = current && Math.abs(current.x - (home.x + HEIGHT - 6)) < 3;
    divide.style.opacity = joined ? 1 : 0;
    if (current) {
      divide.setAttribute("x1", home.x + HEIGHT - 3);
      divide.setAttribute("x2", home.x + HEIGHT - 3);
    }

    if (busy) requestDraw();
  }

  function requestDraw() {
    if (!running) running = requestAnimationFrame(draw);
  }

  function refresh(snap) {
    layout();
    if (snap) tabs.forEach((tab) => ((tab.x = tab.target), (tab.speed = 0)));
    requestDraw();
  }

  tabs.forEach((tab) => {
    const disturb = () => {
      tab.wobble = performance.now();
      requestDraw();
    };
    tab.link.addEventListener("pointerenter", disturb);
    tab.link.addEventListener("pointerdown", disturb);
    tab.link.addEventListener("focus", disturb);
  });

  new MutationObserver(() => {
    const now = performance.now();
    tabs.filter(isCurrent).forEach((tab) => (tab.wobble = now + 120));
    refresh(false);
  }).observe(row, { subtree: true, attributeFilter: ["aria-current"] });

  addEventListener("resize", () => refresh(true));
  document.fonts?.ready.then(() => refresh(true));
  refresh(true);
})();
