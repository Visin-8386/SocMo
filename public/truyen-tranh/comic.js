const P = [
  {
    img: "panel-1",
    alt: "Đêm ở quầy bếp. Sóc Dẻ chỉ vào ba hộp mẫu lưu: canh, rau, thịt kho, kèm biển cấm ăn.",
    n: "22 giờ, tan ca. Sóc Dẻ dặn với theo một câu.",
    b: [{ who: "Sóc Dẻ", t: "Ba hộp này là mẫu lưu đấy. Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!", fx: 0.73, ty: 0.33 }],
    c: "#1d162a",
    x: null,
  },
  {
    img: "panel-2",
    alt: "Bạn phụ bếp toát mồ hôi cạnh tủ lạnh mở. Chỗ hộp thịt kho trống trơn.",
    n: "Sáng hôm sau, 6 giờ 30. Em mở tủ kiểm tra.",
    b: [{ who: "Em", t: "Chú ơi!!! Hộp mẫu thịt kho đâu mất rồi?", fx: 0.29, ty: 0.36 }],
    c: "#d0a99f",
    x: null,
  },
  {
    img: "panel-3",
    alt: "Bếp trưởng ngồi ở bàn ăn, ngậm tăm. Trước mặt là hộp thịt kho rỗng, nắp mở.",
    n: "Bếp trưởng đang ngồi xỉa răng. Chú khựng lại.",
    b: [{ who: "Bếp trưởng", t: "…Con cứ ghi là vẫn đang lưu.", fx: 0.6, ty: 0.33 }],
    c: "#e6b784",
    x: null,
  },
  {
    img: "panel-4",
    alt: "Bạn phụ bếp mở sổ lưu mẫu, cột nhiệt độ còn để trống.",
    n: "Em mở sổ lưu mẫu, nghiêm mặt hỏi.",
    b: [{ who: "Em", t: "Lưu ở đâu ạ? Sổ ghi cả nhiệt độ nữa mà.", fx: 0.53, ty: 0.38 }],
    c: "#ecbc8f",
    x: null,
  },
  {
    img: "panel-5",
    alt: "Bếp trưởng đứng cạnh giá dao. Mũi tên ghi 37 độ C chỉ vào bụng chú.",
    n: "Chú xoa bụng. Im một lúc lâu.",
    b: [{ who: "Bếp trưởng", t: "Ba mươi bảy độ.", fx: 0.6, ty: 0.35 }],
    c: "#e0c8ad",
    x: [0.47, 0.79, "Ợ~"],
  },
  {
    img: "panel-6",
    alt: "Sóc Dẻ đeo kính, vẫy tay nhắc người đọc.",
    n: "Sóc Dẻ chốt lại một câu.",
    b: [{ who: "Sóc Dẻ", t: "Đừng học chú nha! Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng. Mất mẫu thì báo ngay, đừng giấu.", fx: 0.41, ty: 0.37 }],
    c: "#d6aea4",
    x: null,
  },
];

const COVER_ALT = "Bìa truyện Hộp mẫu biến mất: Sóc Dẻ đeo kính, đội mũ đầu bếp, vẫy tay nhắc người đọc.";
const SRC_900 = (name) => `assets/${name}-900.webp`;
const SRCSET = (name) => `assets/${name}-900.webp 900w, assets/${name}-1600.webp 1600w`;
const SIZES_MOBILE = "(max-width: 700px) 100vw, 960px";

const book = document.getElementById("book");
const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");
const numEl = document.getElementById("num");
const liveEl = document.getElementById("live");
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
let reduce = motionQuery.matches;
motionQuery.addEventListener?.("change", (event) => {
  reduce = event.matches;
});

const el = (tag, cls) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  return node;
};

let cur = 0;
let busy = false;
let queued = 0;
let pages = [];
let W = 0;
let H = 0;
let artH = 0;
let artW = 0;
let availH = 0;
let fontSize = 16;
let mode = "normal"; // normal | stack | split
let resizeTimer = 0;
let readySent = false;
const loadedPanels = new Set();
const coverUrl = "panel-6";

function svgIcon(path) {
  return `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false" fill="currentColor"><path d="${path}"/></svg>`;
}

function computeLayout() {
  const iw = innerWidth;
  const ih = innerHeight;
  const isTall = iw / ih < 0.95;
  const isShort = !isTall && ih < 560;
  availH = Math.max(220, ih - 74);

  if (isTall) {
    mode = "stack";
    W = Math.floor(Math.min(iw - 20, 600));
    fontSize = Math.min(23, Math.max(16, W * 0.044));
    artH = Math.round(W * 0.75);
    H = Math.floor(availH);
  } else if (isShort) {
    mode = "split";
    H = Math.floor(availH);
    artW = Math.round(Math.min(H * 4 / 3, (iw - 20) * 0.72));
    const wantedText = Math.round(Math.max(200, Math.min(250, H * 0.72)));
    W = Math.floor(Math.min(iw - 20, artW + wantedText));
    fontSize = Math.max(16, Math.min(19, H * 0.055));
    artH = H;
  } else {
    mode = "normal";
    W = Math.floor(Math.min(iw - 20, availH * 4 / 3, 1100));
    H = Math.floor(W * 0.75);
    artH = H;
    fontSize = Math.max(16, Math.min(28, W * 0.025));
  }
}

function setPanelSrc(img, index) {
  if (!img || img.dataset.loaded === "1") return;
  img.dataset.loaded = "1";
  const name = P[index - 1].img;
  img.srcset = SRCSET(name);
  img.sizes = SIZES_MOBILE;
  img.src = SRC_900(name);
}

function ensurePanel(index) {
  if (index < 1 || index > P.length) return;
  loadedPanels.add(index);
  const page = pages[index];
  const img = page?.firstChild?.querySelector(".art");
  if (img) setPanelSrc(img, index);
}

const scheduleIdle = window.requestIdleCallback
  ? (fn) => window.requestIdleCallback(fn, { timeout: 1200 })
  : (fn) => setTimeout(fn, 350);

function preloadAllPanels() {
  for (let i = 1; i <= P.length; i++) ensurePanel(i);
}

function buildCover() {
  const face = el("div", "face");
  face.innerHTML = `
    <div class="cover-head">
      <p class="cover-kicker">Truyện tranh an toàn thực phẩm</p>
      <p class="cover-title">Hộp mẫu<br>biến mất</p>
    </div>
    <div class="cover-art">
      <img class="cover-img" src="${SRC_900(coverUrl)}" srcset="${SRCSET(coverUrl)}" sizes="${SIZES_MOBILE}"
        width="1600" height="1200" alt="${COVER_ALT}" decoding="async" fetchpriority="high" draggable="false">
    </div>
    <div class="cover-foot">
      <button type="button" class="cta">Mở truyện ${svgIcon("M8 5v14l11-7z")}</button>
      <p class="cover-hint">Dùng ← → hoặc vuốt ngang để lật trang</p>
    </div>`;
  face.querySelector(".cta").addEventListener("click", (event) => {
    event.stopPropagation();
    next();
  });
  return face;
}

function buildStory(index) {
  const data = P[index - 1];
  const face = el("div", "face");
  if (mode === "normal") face.style.background = data.c;

  const img = el("img", "art");
  img.alt = data.alt;
  img.width = 1600;
  img.height = 1200;
  img.decoding = "async";
  img.draggable = false;
  img.dataset.panel = String(index);
  face.append(img);
  if (loadedPanels.has(index)) setPanelSrc(img, index);

  const txt = el("div", "txt");
  const copy = el("div", "copy");
  const n = el("div", "n");
  n.textContent = data.n;
  copy.append(n);

  data.b.forEach((bubble) => {
    const b = el("div", "b");
    const who = el("span", "who");
    who.textContent = bubble.who;
    b.append(who, document.createTextNode(bubble.t));
    copy.append(b);
  });
  txt.append(copy);
  face.append(txt);

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "t");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  face.append(svg);

  if (data.x) {
    const sfx = el("div", "x");
    sfx.textContent = data.x[2];
    sfx.setAttribute("aria-hidden", "true");
    face.append(sfx);
  }
  return face;
}

function buildEnd() {
  const face = el("div", "face");
  face.innerHTML = `
    <div class="end-inner">
      <p class="end-kicker">Hết truyện</p>
      <h2>Nhớ 3 điều trước khi rời bếp</h2>
      <ul class="end-list">
        <li><span class="tick" aria-hidden="true">✓</span><span>Giữ mẫu lưu đủ <strong>24 giờ</strong>.</span></li>
        <li><span class="tick" aria-hidden="true">✓</span><span>Bảo quản trong tủ mát <strong>2–8°C</strong>.</span></li>
        <li><span class="tick" aria-hidden="true">✓</span><span>Mất mẫu phải báo ngay, không giấu.</span></li>
      </ul>
      <div class="end-actions">
        <a class="btn-primary" href="../thepass/index.html">Vào Trạm Kiểm Duyệt ${svgIcon("M5 12h14M13 6l6 6-6 6")}</a>
        <button type="button" class="btn-ghost">Đọc lại từ đầu</button>
      </div>
    </div>`;
  face.querySelector(".btn-primary").addEventListener("click", (event) => {
    event.stopPropagation();
    if (window.parent !== window) {
      event.preventDefault();
      window.parent.postMessage({ type: "comic:goto-thepass" }, "*");
    }
  });
  face.querySelector(".btn-ghost").addEventListener("click", (event) => {
    event.stopPropagation();
    goTo(0);
  });
  return face;
}

function addPage(cls, face, label, roledescription = "trang truyện") {
  const page = el("div", `pg ${cls}`);
  page.append(face, el("div", "back"));
  page.setAttribute("role", "group");
  page.setAttribute("aria-roledescription", roledescription);
  page.setAttribute("aria-label", label);
  book.append(page);
  pages.push(page);
}

function applyLayoutVars() {
  book.className = mode === "normal" ? "" : mode;
  book.style.width = `${W}px`;
  book.style.fontSize = `${fontSize.toFixed(2)}px`;
  book.style.setProperty("--artH", `${artH}px`);
  if (mode === "split") book.style.setProperty("--artW", `${artW}px`);
  if (mode === "stack") book.style.height = `${Math.floor(availH)}px`;
  else book.style.height = `${H}px`;
}

function fitStack() {
  if (mode !== "stack") return;
  let need = W * 1.22;
  pages.forEach((page) => {
    if (page.classList.contains("story")) {
      const txt = page.querySelector(".txt");
      if (txt) need = Math.max(need, artH + txt.offsetHeight + Math.round(fontSize * 0.35));
    } else if (page.classList.contains("end")) {
      const inner = page.querySelector(".end-inner");
      if (inner) need = Math.max(need, inner.offsetHeight + Math.round(fontSize * 2.2));
    }
  });
  H = Math.floor(Math.min(availH, Math.ceil(need)));
  book.style.height = `${H}px`;
}

function build() {
  const keep = Math.max(0, Math.min(cur, 1 + P.length));
  queued = 0;
  computeLayout();
  applyLayoutVars();
  book.innerHTML = "";
  pages = [];

  addPage("cover", buildCover(), "Bìa truyện", "bìa truyện");
  P.forEach((_, idx) => {
    const index = idx + 1;
    addPage("story", buildStory(index), `Trang ${index} trên ${P.length}`);
  });
  addPage("end", buildEnd(), "Trang kết — Nhớ 3 điều trước khi rời bếp");

  pages.forEach((page, i) => {
    page.style.zIndex = String(pages.length - i);
  });
  if (mode === "stack") fitStack();
  cur = keep;
  show({ silent: true });
  requestAnimationFrame(() => {
    if (mode === "stack") fitStack();
    if (cur >= 1 && cur <= P.length) place(cur);
  });

  if (!readySent) {
    const coverImg = book.querySelector(".cover-img");
    if (coverImg) {
      if (coverImg.complete) notifyReady();
      else {
        coverImg.addEventListener("load", notifyReady, { once: true });
        coverImg.addEventListener("error", notifyReady, { once: true });
      }
    }
    setTimeout(notifyReady, 1500);
  }
}

function notifyReady() {
  if (readySent) return;
  readySent = true;
  if (window.parent !== window) {
    window.parent.postMessage({ type: "comic:ready" }, "*");
  }
  // Chỉ tải nốt các trang 2–6 sau khi ảnh bìa đã sẵn sàng, để mạng chậm không
  // phải tranh băng thông giữa bìa và các trang chưa đọc.
  scheduleIdle(preloadAllPanels);
}

function place(index) {
  const data = P[index - 1];
  if (!data) return;
  const face = pages[index].firstChild;
  const sfx = face.querySelector(".x");

  if (sfx) {
    if (mode === "normal") {
      sfx.style.left = `${Math.round(data.x[0] * W)}px`;
      sfx.style.top = `${Math.round(data.x[1] * H)}px`;
    } else {
      const aw = mode === "split" ? artW : W;
      const ah = mode === "split" ? H : artH;
      sfx.style.left = `${Math.round(data.x[0] * aw)}px`;
      sfx.style.top = `${Math.round(data.x[1] * ah)}px`;
    }
  }

  if (mode !== "normal") return;

  const n = face.querySelector(".n");
  const svg = face.querySelector("svg.t");
  if (!n || !svg) return;
  const ih = W * 0.75;
  let floor = n.offsetTop + n.offsetHeight + 8;
  svg.innerHTML = "";

  face.querySelectorAll(".b").forEach((bubbleEl, k) => {
    const bubble = data.b[k];
    const two = data.b.length > 1;
    bubbleEl.style.maxWidth = `${Math.round(W * (two ? 0.48 : 0.56))}px`;
    bubbleEl.style.width = "max-content";
    const w = bubbleEl.offsetWidth;
    const h = bubbleEl.offsetHeight;
    const fx = bubble.fx * W;
    const head = H - ih + bubble.ty * ih;
    const gap = Math.max(18, H * 0.045);
    const x = Math.max(8, Math.min(W - w - 8, fx - w / 2));
    let y = Math.max(floor, head - gap - h - (two && !k ? h * 0.8 : 0));
    y = Math.min(y, H - h - 8);
    bubbleEl.style.left = `${Math.round(x)}px`;
    bubbleEl.style.top = `${Math.round(y)}px`;
    floor = y + h + 8;

    const bot = y + h - 2;
    const bx = Math.max(x + 26, Math.min(x + w - 26, fx));
    const tip = Math.max(bot + 12, head - 3);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.innerHTML = `<path d="M${bx - 11} ${bot} L${bx + (fx - bx) * 0.8} ${tip} L${bx + 11} ${bot}" fill="#fff" stroke="#1C1917" stroke-width="2.5" stroke-linejoin="round"/><path d="M${bx - 9} ${bot - 1}h18" stroke="#fff" stroke-width="4"/>`;
    svg.append(g);
  });
}

function ui() {
  numEl.textContent = cur === 0 ? "Bìa" : cur > P.length ? "Hết" : `${cur} / ${P.length}`;
  prevBtn.disabled = cur === 0;
  nextBtn.disabled = cur === pages.length - 1;
}

function announce(silent) {
  if (silent) return;
  let text;
  if (cur === 0) {
    text = "Bìa truyện Hộp mẫu biến mất. Nút Mở truyện.";
  } else if (cur > P.length) {
    text = "Hết truyện. Nhớ 3 điều: giữ mẫu lưu đủ 24 giờ; bảo quản trong tủ mát 2 đến 8 độ C; mất mẫu phải báo ngay, không giấu.";
  } else {
    const data = P[cur - 1];
    text = `Trang ${cur} trên ${P.length}. ${data.n} ` + data.b.map((b) => `${b.who}: ${b.t}`).join(" ");
  }
  liveEl.textContent = "";
  requestAnimationFrame(() => {
    liveEl.textContent = text;
  });
}

function show({ silent = false } = {}) {
  busy = false;
  pages.forEach((page, i) => {
    page.getAnimations().forEach((a) => a.cancel());
    page.style.transform = i < cur ? "rotateY(-180deg)" : "";
    const active = i === cur;
    page.classList.toggle("on", active);
    page.setAttribute("aria-hidden", active ? "false" : "true");
    page.inert = !active;
  });
  if (cur >= 1 && cur <= P.length) place(cur);
  if (cur >= 1 && cur <= P.length) {
    ensurePanel(cur);
    if (cur > 1) ensurePanel(cur - 1);
    if (cur < P.length) ensurePanel(cur + 1);
  }
  ui();
  announce(silent);
}

function goTo(index) {
  if (busy) return;
  if (index < 0 || index >= pages.length || index === cur) return;
  cur = index;
  show();
}

function next() {
  turn(1);
}

function turn(dir) {
  if (reduce) {
    const to = cur + dir;
    if (to < 0 || to >= pages.length) return;
    cur = to;
    show();
    return;
  }
  if (busy) {
    // Ghi nhớ một lượt kế tiếp để bấm/chạm nhanh không bị nuốt trong lúc lật.
    queued = dir;
    return;
  }
  const to = cur + dir;
  if (to < 0 || to >= pages.length) return;

  busy = true;
  const moving = pages[dir > 0 ? cur : to];
  const under = pages[to];
  if (to >= 1 && to <= P.length) {
    ensurePanel(to);
    if (to > 1) ensurePanel(to - 1);
    if (to < P.length) ensurePanel(to + 1);
  }
  under.classList.add("on");
  under.setAttribute("aria-hidden", "false");
  under.inert = false;
  if (to >= 1 && to <= P.length) place(to);

  const frames = [{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }];
  if (dir < 0) frames.reverse();
  const animation = moving.animate(frames, {
    duration: 620,
    easing: "cubic-bezier(.45,.05,.3,1)",
    fill: "forwards",
  });
  animation.onfinish = () => {
    animation.onfinish = null;
    animation.oncancel = null;
    cur = to;
    show();
    if (queued) {
      const nextDir = queued;
      queued = 0;
      turn(nextDir);
    }
  };
  animation.oncancel = () => {
    animation.oncancel = null;
    busy = false;
    queued = 0;
  };
}

prevBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  turn(-1);
});
nextBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  next();
});

// ---- Chạm / kéo ngang / chuột ----
// Ảnh không được kéo thả native (kéo ảnh sẽ phát dragstart/pointercancel và làm hỏng vuốt ngang).
book.addEventListener("dragstart", (event) => event.preventDefault());
let drag = null;
book.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button,a")) return;
  if (event.pointerType === "mouse" && event.button !== 0) return;
  drag = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    t: performance.now(),
    // Kéo chuột bắt đầu trên bong bóng/lời dẫn là để bôi đen chữ, không phải vuốt lật trang.
    onText: event.pointerType === "mouse" && !!event.target.closest(".b,.n"),
  };
});
book.addEventListener("pointerup", (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  const dt = performance.now() - drag.t;
  const { onText } = drag;
  drag = null;
  const selection = window.getSelection ? String(window.getSelection()) : "";
  if (selection.length) return;
  if (onText && (Math.abs(dx) >= 10 || Math.abs(dy) >= 10)) return;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
    if (dx < 0) next();
    else turn(-1);
    return;
  }
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 700) next();
});
book.addEventListener("pointercancel", () => {
  drag = null;
});

// ---- Bàn phím ----
addEventListener("keydown", (event) => {
  const target = event.target;
  const onControl = target && target.closest && target.closest("button,a,input,textarea,select");
  if (event.key === "Escape") {
    if (window.parent !== window) {
      event.preventDefault();
      window.parent.postMessage({ type: "comic:escape" }, "*");
    }
    return;
  }
  if (event.key === "ArrowLeft" || event.key === "PageUp") {
    event.preventDefault();
    turn(-1);
  } else if (event.key === "ArrowRight" || event.key === "PageDown") {
    event.preventDefault();
    next();
  } else if (event.key === " " && !onControl) {
    event.preventDefault();
    next();
  } else if (event.key === "Enter" && cur === 0 && !onControl) {
    event.preventDefault();
    next();
  } else if (event.key === "Home") {
    event.preventDefault();
    goTo(0);
  } else if (event.key === "End") {
    event.preventDefault();
    goTo(pages.length - 1);
  }
});

// ---- Đổi kích thước / xoay máy: giữ nguyên trang, không reset nội dung ----
addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(build, 150);
});

document.fonts?.ready.then(() => {
  if (mode === "stack") fitStack();
  if (cur >= 1 && cur <= P.length) place(cur);
});
document.fonts?.addEventListener?.("loadingdone", () => {
  if (mode === "stack") fitStack();
  if (cur >= 1 && cur <= P.length) place(cur);
});

// Khởi động ngay, không chờ font; ảnh trang 2–6 tải sau khi bìa đã sẵn sàng.
build();
