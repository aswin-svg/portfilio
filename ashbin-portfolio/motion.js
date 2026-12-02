const portrait = document.querySelector("[data-light]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

portrait.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || reduceMotion.matches) return;
  const bounds = portrait.getBoundingClientRect();
  portrait.style.setProperty("--x", ((event.clientX - bounds.left) / bounds.width) * 100 + "%");
  portrait.style.setProperty("--y", ((event.clientY - bounds.top) / bounds.height) * 100 + "%");
  portrait.classList.add("active");
});
portrait.addEventListener("pointerleave", () => portrait.classList.remove("active"));

const preview = document.querySelector(".preview");
const steps = [...document.querySelectorAll("[data-step]")];
let scheduled = false;

function updateScene() {
  scheduled = false;
  const threshold = innerHeight * 0.78;
  let active = steps[0];
  for (const step of steps) {
    if (step.getBoundingClientRect().top <= threshold) active = step;
  }
  preview.dataset.scene = active.dataset.step;
  steps.forEach((step) => step.classList.toggle("current", step === active));
}

function scheduleScene() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScene);
}

addEventListener("scroll", scheduleScene, { passive: true });
addEventListener("resize", scheduleScene);
scheduleScene();

const viewer = document.querySelector("#photo");
const viewerImage = viewer.querySelector("img");
const viewerTitle = viewer.querySelector("h3");
document.querySelectorAll(".contact-sheet button").forEach((button) => {
  button.addEventListener("click", () => {
    const image = button.querySelector("img");
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerTitle.textContent = button.querySelector("span").textContent;
    viewer.showModal();
  });
});
