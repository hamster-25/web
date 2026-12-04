import * as THREE from "three";

const host = document.querySelector("#webgl-container");
if (host) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08090b);
  scene.fog = new THREE.FogExp2(0x08090b, 0.055);

  const camera = new THREE.PerspectiveCamera(38, host.clientWidth / host.clientHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  renderer.setSize(host.clientWidth, host.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const keyLight = new THREE.PointLight(0xe8edf5, 95, 30);
  keyLight.position.set(4, 4, 6);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x7186a8, 75, 25);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);
  const warmLight = new THREE.PointLight(0xffffff, 35, 20);
  warmLight.position.set(0, 5, -3);
  scene.add(warmLight);

  const group = new THREE.Group();
  scene.add(group);

  // 중앙의 추상적인 크롬 링 오브젝트: 추후 직접 제작한 GLB 모델로 교체 가능
  const torusGeometry = new THREE.TorusKnotGeometry(1.35, 0.42, 240, 32, 2, 5);
  const chromeMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xb9c2cf,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  });
  const heroObject = new THREE.Mesh(torusGeometry, chromeMaterial);
  heroObject.rotation.set(0.35, 0.2, -0.25);
  group.add(heroObject);

  // 주변의 미세한 입자 필드
  const particleCount = 950;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const radius = 3.2 + Math.random() * 7.5;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 9;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(theta) * radius - 2;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const particleMaterial = new THREE.PointsMaterial({ color: 0x9ca8b9, size: 0.018, transparent: true, opacity: 0.62, sizeAttenuation: true });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const clock = new THREE.Clock();
  let scrollProgress = 0;

  window.addEventListener("pointermove", (event) => {
    pointer.targetX = (event.clientX / window.innerWidth - 0.5) * 0.7;
    pointer.targetY = (event.clientY / window.innerHeight - 0.5) * 0.45;
  }, { passive: true });

  window.addEventListener("scroll", () => {
    const heroHeight = Math.max(host.parentElement?.offsetHeight || window.innerHeight, 1);
    scrollProgress = Math.min(window.scrollY / heroHeight, 1);
  }, { passive: true });

  function resize() {
    const width = host.clientWidth || window.innerWidth;
    const height = host.clientHeight || window.innerHeight;
    camera.aspect = width / height;
    camera.position.z = width < 700 ? 11 : 9;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
  }
  window.addEventListener("resize", resize);

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    pointer.x += (pointer.targetX - pointer.x) * 0.035;
    pointer.y += (pointer.targetY - pointer.y) * 0.035;

    heroObject.rotation.x = 0.35 + Math.sin(t * 0.22) * 0.12 + pointer.y * 0.55;
    heroObject.rotation.y += 0.0025 + pointer.x * 0.0015;
    heroObject.rotation.z = -0.25 + pointer.x * 0.35;
    group.position.x = pointer.x * 0.34;
    group.position.y = -scrollProgress * 0.45 + pointer.y * 0.25;
    group.scale.setScalar(1 - scrollProgress * 0.12);
    particles.rotation.y = t * 0.012;
    particles.rotation.x = Math.sin(t * 0.08) * 0.025;

    camera.position.x += (pointer.x * 0.28 - camera.position.x) * 0.025;
    camera.position.y += (-pointer.y * 0.2 - camera.position.y) * 0.025;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  animate();

  // 섹션 1을 벗어나면 렌더링 부하를 줄임
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    host.dataset.visible = entry.isIntersecting ? "true" : "false";
  }, { threshold: 0.01 });
  visibilityObserver.observe(host);
}
