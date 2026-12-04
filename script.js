const sections = [...document.querySelectorAll(".section[data-section]")];
const dots = [...document.querySelectorAll(".nav-dot")];
const currentLabel = document.querySelector(".nav-current");

function setActiveSection(id) {
  const index = sections.findIndex(section => section.id === id);
  if (index < 0) return;
  dots.forEach((dot, i) => dot.classList.toggle("is-active", i === index));
  if (currentLabel) currentLabel.textContent = String(index + 1).padStart(2, "0");
}

dots.forEach(dot => {
  dot.addEventListener("click", () => {
    const target = document.getElementById(dot.dataset.target);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// 화면 세로 중앙을 지나는 섹션을 현재 섹션으로 표시 (섹션 높이가 달라도 동작)
const sectionObserver = new IntersectionObserver(entries => {
  const visible = entries.find(entry => entry.isIntersecting);
  if (visible) setActiveSection(visible.target.id);
}, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });

sections.forEach(section => sectionObserver.observe(section));

// 섹션 1의 WebGL 캔버스는 보일 때만 애니메이션을 계속 진행
document.addEventListener("visibilitychange", () => {
  document.body.dataset.pageVisibility = document.hidden ? "hidden" : "visible";
});

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const scrollBehavior = reduceMotion ? "auto" : "smooth";
const lightbox = document.querySelector(".lightbox");

/* ---------- PC: 스크롤 한 번에 한 단씩 이동 ---------- */
const stepScroll = {
  media: window.matchMedia("(min-width: 801px) and (hover: hover) and (pointer: fine)"),
  gestureGap: 200,   // 이 시간(ms) 이상 휠 입력이 끊기면 새 동작으로 판단
  lockTime: 800,     // 이동 중 추가 입력을 무시하는 시간(ms)
  minOverflow: 100,  // 섹션이 화면보다 이만큼(px) 넘게 길면 중간 단을 추가
  pageRatio: 0.85    // 긴 섹션 안에서 한 단의 최대 이동 거리(화면 높이 대비)
};
let lastWheelTime = 0;
let lockedUntil = 0;

// 멈출 위치 목록: 각 섹션의 시작점 + 긴 섹션은 중간 지점과 끝
function getStops() {
  const viewport = window.innerHeight;
  const maxScroll = document.documentElement.scrollHeight - viewport;
  const stops = [];
  sections.forEach(section => {
    const rect = section.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const overflow = rect.height - viewport;
    stops.push(top);
    if (overflow > stepScroll.minOverflow) {
      const count = Math.ceil(overflow / (viewport * stepScroll.pageRatio));
      for (let i = 1; i <= count; i++) stops.push(top + (overflow * i) / count);
    }
  });
  return stops.map(stop => Math.round(Math.min(stop, maxScroll)));
}

function moveStep(direction) {
  const stops = getStops();
  const current = window.scrollY;
  const target = direction > 0
    ? stops.find(stop => stop > current + 4)
    : [...stops].reverse().find(stop => stop < current - 4);
  if (target === undefined) return;
  lockedUntil = performance.now() + stepScroll.lockTime;
  window.scrollTo({ top: target, behavior: scrollBehavior });
}

window.addEventListener("wheel", event => {
  if (!stepScroll.media.matches || lightbox.open) return;
  // 확대(Ctrl+휠)와 가로 스크롤은 브라우저 기본 동작 유지
  if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  event.preventDefault();
  const now = performance.now();
  const isNewGesture = now - lastWheelTime > stepScroll.gestureGap;
  lastWheelTime = now;
  if (isNewGesture && now >= lockedUntil) moveStep(Math.sign(event.deltaY));
}, { passive: false });

window.addEventListener("keydown", event => {
  if (!stepScroll.media.matches || lightbox.open) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  // 버튼이나 링크에 포커스가 있을 때의 스페이스바는 그대로 둠
  if (event.key === " " && event.target.closest("a, button, input, textarea, [role='button']")) return;
  let direction = 0;
  if (event.key === "ArrowDown" || event.key === "PageDown") direction = 1;
  else if (event.key === "ArrowUp" || event.key === "PageUp") direction = -1;
  else if (event.key === " ") direction = event.shiftKey ? -1 : 1;
  if (!direction) return;
  event.preventDefault();
  if (performance.now() >= lockedUntil) moveStep(direction);
});

/* ---------- 섹션 도착 시 떠오르는 효과 ---------- */
if (!reduceMotion) {
  const revealTargets = document.querySelectorAll(".section-heading, .short-card, .profile-image, .profile-content, .quad-item, .film-frame, .archive-item, .contact-main, .contact-bottom");
  const revealObserver = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach((entry, order) => {
      entry.target.style.setProperty("--reveal-delay", `${order * 0.09}s`);
      entry.target.classList.add("is-visible");
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealTargets.forEach(element => {
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
}

/* ---------- 맨 위로 버튼 ---------- */
const toTopButton = document.querySelector(".to-top");
function updateToTop() {
  toTopButton.classList.toggle("is-shown", window.scrollY > window.innerHeight * 0.5);
}
window.addEventListener("scroll", updateToTop, { passive: true });
updateToTop();
toTopButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: scrollBehavior }));

/* ---------- 갤러리 팝업 ---------- */
const lightboxImage = lightbox.querySelector(".lightbox-image");
const lightboxScroll = lightbox.querySelector(".lightbox-scroll");
const longImageRatio = 1.8; // 세로가 가로의 이 배수보다 길면 스크롤해서 보기

function openLightbox(image) {
  if (!image.naturalWidth) return; // 이미지 파일이 없으면 열지 않음
  lightbox.classList.toggle("is-long", image.naturalHeight / image.naturalWidth > longImageRatio);
  lightboxImage.src = image.currentSrc || image.src;
  lightboxImage.alt = image.alt;
  document.documentElement.classList.add("modal-open");
  lightbox.showModal();
  lightboxScroll.scrollTop = 0;
}

document.querySelectorAll(".archive-placeholder").forEach(frame => {
  const image = frame.querySelector("img");
  if (!image) return;
  frame.setAttribute("role", "button");
  frame.setAttribute("tabindex", "0");
  frame.setAttribute("aria-label", `${image.alt} 크게 보기`);
  frame.addEventListener("click", () => openLightbox(image));
  frame.addEventListener("keydown", event => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openLightbox(image);
  });
});

lightbox.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
// 이미지 바깥(어두운 영역)을 누르면 닫기
lightbox.addEventListener("click", event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener("close", () => document.documentElement.classList.remove("modal-open"));
