// Portfolio Site Interactions and 3D Background
// - Hero: Three.js animated background (points + wireframe icosahedron)
// - Portfolio: 3 interactive 3D preview cards (rotating shapes)
// - UX: tilt on hover, smooth anchor scrolling, GSAP entrances
// - Performance: cap pixel ratio, clean up on resize

// ===== Utilities =====
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
// Footer year
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Social links placeholders — replace with your real links
const social = {
  linkedin: "#",
  github: "#",
  x: "#",
};
const linkMap = { linkLinkedIn: "linkedin", linkGitHub: "github", linkX: "x" };
Object.entries(linkMap).forEach(([id, key]) => {
  const a = document.getElementById(id);
  if (a) a.href = social[key];
});

// Smooth scroll offset for fixed navbar
$$('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const href = a.getAttribute("href");
    if (!href || href === "#" || href.length < 2) return;
    const target = $(href);
    if (!target) return;
    e.preventDefault();
    const offset = 70; // navbar height approx
    const top = Math.max(
      0,
      target.getBoundingClientRect().top + window.scrollY - offset
    );
    window.scrollTo({ top, behavior: "smooth" });
  });
});

// Contact form
const contactForm = $("#contactForm");
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    const action = (contactForm.getAttribute("action") || "").toLowerCase();
    const isFormSubmit = action.includes("formsubmit.co");
    // Allow native submission when using FormSubmit
    if (!isFormSubmit) {
      e.preventDefault();
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const orig = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "Sent ";
      setTimeout(() => {
        submitBtn.disabled = false;
        submitBtn.textContent = orig;
        contactForm.reset();
      }, 1500);
    }
  });
}

// ===== Hero Three.js Background =====
let heroRenderer, heroScene, heroCamera, heroAnimId;
const heroCanvas = document.getElementById("heroCanvas");
if (heroCanvas && window.THREE) {
  heroRenderer = new THREE.WebGLRenderer({
    canvas: heroCanvas,
    antialias: true,
    alpha: true,
  });
  heroRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  heroRenderer.setSize(window.innerWidth, window.innerHeight);

  heroScene = new THREE.Scene();
  heroCamera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  heroCamera.position.set(0, 0, 6);

  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  heroScene.add(ambient);
  const dir = new THREE.DirectionalLight(0x9b8cff, 0.7);
  dir.position.set(2, 3, 4);
  heroScene.add(dir);

  // Wireframe icosahedron
  const icoGeo = new THREE.IcosahedronGeometry(1.2, 1);
  const icoMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7ff,
    wireframe: true,
    metalness: 0.2,
    roughness: 0.4,
  });
  const ico = new THREE.Mesh(icoGeo, icoMat);
  heroScene.add(ico);

  // Particles
  const count = 800;
  const pGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 8 * Math.random() + 2;
    const a = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 6;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(a) * r;
  }
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x9b8cff,
    size: 0.02,
    transparent: true,
    opacity: 0.85,
  });
  const points = new THREE.Points(pGeo, pMat);
  heroScene.add(points);

  // Mouse parallax
  const mouse = { x: 0, y: 0 };
  window.addEventListener("mousemove", (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    mouse.x = nx;
    mouse.y = ny;
  });

  const clock = new THREE.Clock();
  function animateHero() {
    heroAnimId = requestAnimationFrame(animateHero);
    const t = clock.getElapsedTime();
    ico.rotation.x = t * 0.25;
    ico.rotation.y = t * 0.35;
    heroCamera.position.x += (mouse.x * 0.6 - heroCamera.position.x) * 0.03;
    heroCamera.position.y += (-mouse.y * 0.4 - heroCamera.position.y) * 0.03;
    heroCamera.lookAt(0, 0, 0);
    // subtle particles sway
    const arr = points.geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i += 3) {
      const baseY = arr[i + 1];
      arr[i + 1] = baseY + Math.sin(t + i * 0.0007) * 0.0008; // tiny vertical drift
    }
    points.geometry.attributes.position.needsUpdate = true;
    heroRenderer.render(heroScene, heroCamera);
  }
  animateHero();

  // Resize handling
  window.addEventListener("resize", () => {
    heroCamera.aspect = window.innerWidth / window.innerHeight;
    heroCamera.updateProjectionMatrix();
    heroRenderer.setSize(window.innerWidth, window.innerHeight);
    heroRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  });
}

// ===== Portfolio Mini 3D Cards =====
const cardCanvases = $$(".project-card .project-canvas");
const cardScenes = [];
if (cardCanvases.length && window.THREE) {
  cardCanvases.forEach((container, idx) => {
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 180;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(width, height);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 3.2);
    const light = new THREE.DirectionalLight(0xffffff, 0.9);
    light.position.set(2, 3, 4);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));

    // Simple shape varies per card
    let mesh;
    if (idx === 0)
      mesh = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.7, 0.22, 100, 12),
        new THREE.MeshStandardMaterial({
          color: 0x6ee7ff,
          metalness: 0.4,
          roughness: 0.3,
        })
      );
    else if (idx === 1)
      mesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.9, 0),
        new THREE.MeshStandardMaterial({ color: 0x9b8cff, wireframe: true })
      );
    else
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 0.7, 0.7),
        new THREE.MeshStandardMaterial({
          color: 0x7ee787,
          metalness: 0.2,
          roughness: 0.5,
        })
      );
    scene.add(mesh);

    const clock = new THREE.Clock();
    function tick() {
      const t = clock.getElapsedTime();
      mesh.rotation.x = t * 0.4;
      mesh.rotation.y = t * 0.5;
      renderer.render(scene, camera);
      requestAnimationFrame(tick);
    }
    tick();

    cardScenes.push({ container, renderer, scene, camera });
  });

  // Resize cards on window resize
  window.addEventListener("resize", () => {
    cardScenes.forEach(({ container, renderer, camera }) => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w && h) {
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    });
  });
}

// ===== Tilt/parallax for project cards =====
const tiltCards = $$(".tilt");
tiltCards.forEach((card) => {
  const strength = 10; // degrees
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width; // 0..1
    const py = (e.clientY - r.top) / r.height; // 0..1
    const rotY = (px - 0.5) * strength; // left/right
    const rotX = -(py - 0.5) * strength; // up/down
    card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-2px)`;
  });
  card.addEventListener("mouseenter", () => {
    card.style.transition = "transform .08s ease-out";
  });
  card.addEventListener("mouseleave", () => {
    card.style.transition = "transform .3s ease";
    card.style.transform = "perspective(800px) rotateX(0) rotateY(0)";
  });
});

// ===== GSAP entrances (optional if GSAP present) =====
if (window.gsap) {
  gsap.from("#hero .display-4", {
    y: 20,
    opacity: 0,
    duration: 0.8,
    ease: "power2.out",
  });
  gsap.from("#hero .lead", {
    y: 16,
    opacity: 0,
    duration: 0.8,
    delay: 0.1,
    ease: "power2.out",
  });
  gsap.from("#hero .btn", {
    y: 12,
    opacity: 0,
    duration: 0.7,
    delay: 0.2,
    stagger: 0.08,
    ease: "power2.out",
  });

  const revealSections = ["#about", "#portfolio", "#skills", "#contact"];
  revealSections.forEach((sel, i) => {
    const el = $(sel);
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            gsap.fromTo(
              entry.target,
              { y: 24, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.7, ease: "power2.out" }
            );
            obs.disconnect();
          }
        });
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
  });
}
