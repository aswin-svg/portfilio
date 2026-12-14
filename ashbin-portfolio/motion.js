const portrait = document.querySelector("[data-light]");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

portrait.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch" || reduceMotion.matches) return;
  const bounds = portrait.getBoundingClientRect();
  portrait.style.setProperty("--x", ((event.clientX - bounds.left) / bounds.width) * 100 + "%");
  portrait.style.setProperty("--y", ((event.clientY - bounds.top) / bounds.height) * 100 + "%");
  portrait.classList.add("active");
});
function clearSpotlight() {
  portrait.classList.remove("active");
}
portrait.addEventListener("pointerleave", clearSpotlight);
portrait.addEventListener("pointercancel", clearSpotlight);
reduceMotion.addEventListener("change", clearSpotlight);

const preview = document.querySelector(".preview");
const backToTop = document.querySelector(".back-to-top");
const steps = [...document.querySelectorAll("[data-step]")];
const archiveStep = preview.querySelector(".scene-archive");
const searchQuery = archiveStep.querySelector("[data-search-query]");
const searchMatch = archiveStep.querySelector("[data-search-match]");
const otherResults = archiveStep.querySelectorAll("[data-search-other]");
const searchTerm = searchQuery.textContent;
const searchState = { letters: 0, filter: 0, focus: 0 };
const searchTimeline = window.anime?.createTimeline({ autoplay: false })
  .add(searchState, { letters: searchTerm.length, duration: 440, ease: "linear" }, 0)
  .add(searchState, { filter: 1, duration: 220, ease: "outQuad" }, 420)
  .add(searchState, { focus: 1, duration: 260, ease: "outQuad" }, 620);
const sceneControls = document.querySelector(".scene-controls");
const sceneButtons = [...sceneControls.querySelectorAll("button")];
const compactWalkthrough = matchMedia("(max-width: 700px)");
let selectedScene;
let scheduled = false;

sceneControls.hidden = false;
sceneButtons.forEach((button) => {
  button.addEventListener("click", () => {
    selectedScene = button.dataset.pickScene;
    updateScene();
  });
});

function updateScene() {
  scheduled = false;
  backToTop.hidden = scrollY < 400;
  const threshold = innerHeight * 0.78;
  let active = steps[0];
  for (const step of steps) {
    if (step.getBoundingClientRect().top <= threshold) active = step;
  }
  // Explicit selections take priority over scroll position.
  if (selectedScene !== undefined || compactWalkthrough.matches) {
    active = steps[Number(selectedScene ?? "0")];
  }
  preview.dataset.scene = active.dataset.step;
  sceneButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.pickScene === active.dataset.step));
  });
  steps.forEach((step) => step.classList.toggle("current", step === active));

  if (active.dataset.step === "1" && searchTimeline) {
    const bounds = active.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (threshold - bounds.top) / Math.max(1, bounds.height * .82)));
    searchTimeline.seek(searchTimeline.duration * (reduceMotion.matches || selectedScene !== undefined || compactWalkthrough.matches ? 1 : progress));
    searchQuery.textContent = searchTerm.slice(0, Math.round(searchState.letters));
    otherResults.forEach((result) => { result.style.opacity = 1 - searchState.filter; });
    searchMatch.style.setProperty("--result-focus", searchState.focus);
  }
}

function scheduleScene() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScene);
}

addEventListener("scroll", scheduleScene, { passive: true });
addEventListener("resize", scheduleScene);
reduceMotion.addEventListener("change", scheduleScene);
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

const fileDemo = document.querySelector(".fileroom-demo");
const fileChoices = [...fileDemo.querySelectorAll("[data-file-scene]")];
fileDemo.querySelector(".scene-controls").hidden = false;
fileChoices.forEach((choice) => {
  choice.addEventListener("click", () => {
    fileChoices.forEach((button) => {
      const selected = button === choice;
      button.setAttribute("aria-pressed", String(selected));
      document.getElementById(button.dataset.fileScene).hidden = !selected;
    });
  });
});
fileDemo.querySelector("[data-run-merge]").addEventListener("click", (event) => {
  event.currentTarget.closest("section").querySelector(".file-result").textContent =
    "Demo result: trip-packet.pdf combines the two sample files in order.";
});
fileDemo.querySelector(".file-resize-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const width = Number(event.currentTarget.elements.width.value);
  event.currentTarget.closest("section").querySelector(".file-result").textContent =
    "Preview: " + width + " × " + (width * .75) + " px. The 4:3 proportions are preserved.";
});
