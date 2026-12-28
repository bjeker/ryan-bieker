/*
 * ryanbieker.com
 *
 * Each block below runs one feature of the page:
 *   1. Helpers
 *   2. Contact email
 *   3. Dot-matrix header sign
 *   4. Gameplay clips
 *   5. Austin clock
 *   6. Screenshot carousels (Dot)
 *   7. Build steps (Dot)
 *   8. Bookshelf (Books)
 *   9. Photo viewer (Home)
 *  10. Design notes
 *  11. Home: Dot app previews
 *  12. Tabs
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
  books: "BOOKS",
};

const sign = $("#sign");
const colors = {
  lit: cssColor("gold"),
  hover: cssColor("bone"),
  glow: cssColor("rust"),
  unlit: "#453e33",
};

let currentTab = "home";
let letterDots = []; // each one is { from, to, delay }
let morphStartedAt = 0;
let pointer = null; // [x, y] while the pointer is over the sign
let pitch = 10; // distance between dots, in pixels
let columns = 67;
let rows = 9;

// Returns the [column, row] of every lit dot in a line of text.
function textToDots(text, offsetX, offsetY) {
  const dots = [];
  [...text].forEach((letter, index) => {
    FONT[letter]?.forEach((line, y) => {
      [...line].forEach((bit, x) => {
        if (bit === "1") dots.push([offsetX + index * 6 + x, offsetY + y]);
      });
    });
  });
  return dots;
}

// Lays out the sign for the current tab and starts the dots moving.
// When animateFromPrevious is false, the dots fly in from random places.
function setSign(animateFromPrevious) {
  // The canvas replaces the plain heading, which stays available to screen readers.
  sign.style.display = "block";
  $("#name").style.cssText =
    "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";

  const width = sign.clientWidth;
  const isNarrow = width < 620;
  const stackName = currentTab === "home" && isNarrow;
  const lines = stackName ? ["RYAN", "BIEKER"] : [TAB_WORDS[currentTab]];

  pitch = stackName ? width / 37 : width / (isNarrow ? 55 : 67);
  columns = Math.round(width / pitch);
  rows = lines.length * 9 + 1;
  sign.style.height = `${pitch * rows}px`;

  const targets = lines.flatMap((line, index) => textToDots(line, 1, 1 + index * 9));
  const previous = animateFromPrevious ? letterDots.map((dot) => dot.to) : [];

  letterDots = targets.map((target, index) => ({
    to: target,
    from: previous.length
      ? previous[index % previous.length]
      : [Math.random() * columns, Math.random() * rows],
    delay: Math.random() * 0.35,
  }));
  morphStartedAt = performance.now();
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
    canvas.getContext("2d").setTransform(scale, 0, 0, scale, 0, 0);
  }

  const context = canvas.getContext("2d");
  context.clearRect(0, 0, width, height);
  return context;
}

function drawDot(context, x, y, radius, color) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

// 1 right under the pointer, fading to 0 six dots away.
function pointerCloseness(x, y) {
  if (!pointer) return 0;
  return Math.max(0, 1 - Math.hypot(x - pointer[0], y - pointer[1]) / (pitch * 6));
}

function drawSign(now) {
  const context = prepareCanvas(sign);
  const progress = prefersReducedMotion ? 1 : (now - morphStartedAt) / 800;

  // Unlit background grid.
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const x = (column + 0.5) * pitch;
      const y = (row + 0.5) * pitch;
      const near = pointerCloseness(x, y);
      drawDot(context, x, y, pitch * (0.14 + near * 0.2), near ? colors.glow : colors.unlit);
    }
  }

  // Lit dots that spell the word.
  for (const { from, to, delay } of letterDots) {
    const linear = Math.min(1, Math.max(0, (progress - delay) / 0.65));
    const eased = 1 - Math.pow(1 - linear, 3);
    const x = (from[0] + (to[0] - from[0]) * eased + 0.5) * pitch;
    const y = (from[1] + (to[1] - from[1]) * eased + 0.5) * pitch;
    const near = pointerCloseness(x, y);
    drawDot(context, x, y, pitch * (0.4 + near * 0.1), near > 0.45 ? colors.hover : colors.lit);
  }
}

function trackPointer(event) {
  const box = sign.getBoundingClientRect();
  pointer = [event.clientX - box.left, event.clientY - box.top];
}

sign.addEventListener("pointermove", trackPointer);
sign.addEventListener("pointerdown", trackPointer);
sign.addEventListener("pointerleave", () => (pointer = null));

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

/* ---------- 6. Screenshot carousels ---------- */

$$(".car").forEach((carousel) => {
  const track = carousel.querySelector(".track");
  const indicators = [...carousel.querySelectorAll(".dots i")];
  const count = indicators.length;
  const gap = 12;

  const currentSlide = () => Math.round(track.scrollLeft / (track.clientWidth + gap)) || 0;

  const updateIndicators = () => {
    indicators.forEach((dot, index) => dot.classList.toggle("on", index === currentSlide()));
  };

  const move = (step) => {
    const next = (currentSlide() + step + count) % count;
    track.scrollTo({
      left: next * (track.clientWidth + gap),
      behavior: prefersReducedMotion ? "instant" : "smooth",
    });
  };

  track.addEventListener("scroll", updateIndicators, { passive: true });
  updateIndicators();

  carousel.querySelectorAll("[data-step]").forEach((button) => {
    button.addEventListener("click", () => move(Number(button.dataset.step)));
  });

  track.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    move(event.key === "ArrowRight" ? 1 : -1);
  });
});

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

/* ---------- 8. Bookshelf ---------- */

const SPINE_COLORS = ["#5d4a3a", "#4d5348", "#44505a", "#6b4a3d", "#6a5a39"];
const SPINE_WIDTHS = [12, 16, 20, 24];

// A repeatable random number generator, so the shelves look the same on every visit.
let seed = 11;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const pickOne = (list) => list[Math.floor(random() * list.length)];

// An untitled, decorative spine.
function makeSpine(extraClass) {
  const spine = document.createElement("i");
  spine.className = `fill ${extraClass}`.trim();
  spine.setAttribute("aria-hidden", "true");
  spine.style.setProperty("--w", `${pickOne(SPINE_WIDTHS)}px`);
  spine.style.setProperty("--h", `${150 + Math.floor(random() * 65)}px`);
  spine.style.setProperty("--c", pickOne(SPINE_COLORS));
  return spine;
}

const makeSpines = (count, extraClass = "") =>
  Array.from({ length: count }, () => makeSpine(extraClass));

$$(".row").forEach((row) => {
  const books = [...row.querySelectorAll(".vol")];
  const isShortShelf = books.length <= 2;

  row.prepend(...makeSpines(isShortShelf ? 4 : 1));
  // Wide screens get extra spines between the titled books.
  books.slice(0, -1).forEach((book) => {
    book.after(...makeSpines(isShortShelf ? 9 : 5, "wide"));
  });
  // Enough to reach the end of the shelf at any screen width.
  row.append(...makeSpines(isShortShelf ? 72 : 68));
});

const books = $$(".vol");

function makeLibraryCard(book) {
  const card = document.createElement("div");
  card.className = "card";
  card.setAttribute("role", "status");

  const lines = [
    ["b", book.textContent.trim()],
    ["span", book.dataset.author],
    ["span", `Shelf: ${book.dataset.shelf}`],
  ];
  lines.forEach(([tag, text]) => {
    if (!text) return;
    const line = document.createElement(tag);
    line.textContent = text;
    card.append(line);
  });
  return card;
}

books.forEach((book) => {
  book.addEventListener("click", () => {
    const open = book.getAttribute("aria-pressed") !== "true";
    books.forEach((other) => other.setAttribute("aria-pressed", other === book && open));
    $("#books .card")?.remove();
    if (open) book.closest(".bay").append(makeLibraryCard(book));
  });
});

/* ---------- 9. Photo viewer ---------- */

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

/* ---------- 10. Design notes ---------- */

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
    // The Close button, or a tap on the dimmed area outside the panel.
    const outside = event.target === panel && event.clientX < panel.getBoundingClientRect().left;
    if (outside || event.target.closest("[data-close]")) panel.close();
  });
});

/* ---------- 11. Home: Dot app previews ---------- */

// Each tile flips through its app's screenshots: on hover or keyboard focus with a
// mouse, and by taking turns on touch screens.
const tiles = $$(".screens a");
const canHover = matchMedia("(hover: hover)").matches;

const previews = tiles.map((tile) => {
  const first = tile.querySelector("img");
  const frame = document.createElement("span");
  frame.className = "frame";
  first.before(frame);
  first.classList.add("on");
  frame.append(first);

  const extras = [2, 3].map((number) => {
    const image = first.cloneNode();
    image.classList.remove("on");
    image.loading = "lazy";
    image.src = `shots/${tile.dataset.shots}${number}.jpg`;
    frame.append(image);
    return image;
  });

  const tag = document.createElement("small");
  tag.textContent = tile.dataset.tag;
  tile.append(tag);

  const images = [first, ...extras];
  let current = 0;
  let timer = null;

  function show(index) {
    current = index;
    images.forEach((image, i) => image.classList.toggle("on", i === index));
  }

  return {
    start() {
      if (prefersReducedMotion || timer) return;
      tile.classList.add("playing");
      show((current + 1) % images.length);
      timer = setInterval(() => show((current + 1) % images.length), 1100);
    },
    stop() {
      clearInterval(timer);
      timer = null;
      tile.classList.remove("playing");
      if (current !== 0) show(0);
    },
  };
});

if (canHover) {
  tiles.forEach((tile, i) => {
    tile.addEventListener("pointerenter", () => previews[i].start());
    tile.addEventListener("pointerleave", () => previews[i].stop());
    tile.addEventListener("focus", () => previews[i].start());
    tile.addEventListener("blur", () => previews[i].stop());
  });
} else if (!prefersReducedMotion) {
  let turn = -1;
  let rotation = null;
  const nextTile = () => {
    previews[turn]?.stop();
    turn = (turn + 1) % previews.length;
    previews[turn].start();
  };

  new IntersectionObserver(
    ([entry]) => {
      clearInterval(rotation);
      previews.forEach((preview) => preview.stop());
      if (!entry.isIntersecting) return;
      nextTile();
      rotation = setInterval(nextTile, 2400);
    },
    { threshold: 0.35 },
  ).observe($(".screens"));
}

/* ---------- 12. Tabs ---------- */

// Shows the section that matches the address, for example #work.
function showTab(isFirstLoad) {
  const requested = location.hash.slice(1);
  const next = TAB_WORDS[requested] ? requested : "home";
  const changed = next !== currentTab;
  currentTab = next;

  $$("[data-v]").forEach((element) => {
    element.classList.toggle("on", element.dataset.v === currentTab);
  });
  $$("nav a").forEach((link) => {
    if (link.getAttribute("href") === `#${currentTab}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });

  if (isFirstLoad || changed) {
    setSign(!isFirstLoad);
    scrollTo({ top: 0, behavior: "instant" });
  }
}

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
  setSign(false);
});

(function animate() {
  drawSign(performance.now());
  requestAnimationFrame(animate);
})();
