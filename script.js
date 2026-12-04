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
