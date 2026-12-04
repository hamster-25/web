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

const sectionObserver = new IntersectionObserver(entries => {
  const visible = entries
    .filter(entry => entry.isIntersecting)
    .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
  if (visible) setActiveSection(visible.target.id);
}, { threshold: [0.25, 0.45, 0.65] });

sections.forEach(section => sectionObserver.observe(section));

// 비디오 파일이 아직 없을 때 브라우저 기본 검은 플레이어만 노출되지 않도록 처리
document.querySelectorAll("video").forEach(video => {
  video.addEventListener("error", () => {
    video.style.display = "none";
  });
});

// 섹션 1의 WebGL 캔버스는 보일 때만 애니메이션을 계속 진행
document.addEventListener("visibilitychange", () => {
  document.body.dataset.pageVisibility = document.hidden ? "hidden" : "visible";
});
