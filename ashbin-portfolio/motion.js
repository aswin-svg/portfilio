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
const searchTimeline = window.anime?.createTimeline({ autoplay: false, onUpdate: renderSearch })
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
    if (selectedScene === "1" && searchTimeline) {
      if (reduceMotion.matches) finishSearch();
      else searchTimeline.restart();
    } else {
      searchTimeline?.pause();
    }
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
  preview.querySelectorAll(".scene").forEach((scene, index) => {
    scene.setAttribute("aria-hidden", String(index !== Number(active.dataset.step)));
  });
  sceneButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.pickScene === active.dataset.step));
  });
  steps.forEach((step) => step.classList.toggle("current", step === active));

  if (active.dataset.step === "1" && searchTimeline && selectedScene === undefined) {
    const bounds = active.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (threshold - bounds.top) / Math.max(1, bounds.height * .82)));
    searchTimeline.seek(searchTimeline.duration * (reduceMotion.matches ? 1 : progress));
    renderSearch();
  }
}

function renderSearch() {
  searchQuery.textContent = searchTerm.slice(0, Math.round(searchState.letters));
  otherResults.forEach((result) => {
    result.style.opacity = 1 - searchState.filter;
    result.toggleAttribute("inert", searchState.filter >= .99);
  });
  searchMatch.style.setProperty("--result-focus", searchState.focus);
}

function finishSearch() {
  searchTimeline.pause();
  searchTimeline.seek(searchTimeline.duration);
  renderSearch();
}

function scheduleScene() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateScene);
}

addEventListener("scroll", scheduleScene, { passive: true });
addEventListener("resize", scheduleScene);
reduceMotion.addEventListener("change", () => {
  if (reduceMotion.matches && selectedScene === "1" && searchTimeline) finishSearch();
  scheduleScene();
});
scheduleScene();

const viewer = document.querySelector("#photo");
const viewerImage = viewer.querySelector("img");
const viewerTitle = viewer.querySelector("h3");
const prints = [...document.querySelectorAll(".contact-sheet button")];
const cover = document.querySelector(".journal-cover");
const photoFrame = viewer.querySelector(".photo-frame");
const photoCount = viewer.querySelector(".photo-count");
let photoAnimation;
let currentPhoto = 0;
let swipe;

function showPhoto(index) {
  currentPhoto = index;
  const print = prints[index];
  const image = print.querySelector("img");
  viewerImage.src = image.currentSrc || image.src;
  viewerImage.alt = image.alt;
  viewerTitle.textContent = print.querySelector("span").textContent;
  photoCount.textContent = (index + 1) + " of " + prints.length;
}

function movePhoto(direction) {
  photoAnimation?.cancel();
  showPhoto((currentPhoto + direction + prints.length) % prints.length);
  if (!reduceMotion.matches) {
    photoAnimation = viewerImage.animate([
      { opacity: .45, transform: "translateX(" + (direction * 16) + "px)" },
      { opacity: 1, transform: "none" },
    ], { duration: 240, easing: "ease-out" });
  }
}

viewer.querySelectorAll("[data-photo-direction]").forEach((button) => {
  button.addEventListener("click", () => movePhoto(Number(button.dataset.photoDirection)));
});

viewer.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    movePhoto(event.key === "ArrowLeft" ? -1 : 1);
  }
});

photoFrame.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  photoFrame.setPointerCapture(event.pointerId);
});
photoFrame.addEventListener("pointerup", (event) => {
  if (swipe?.id !== event.pointerId) return;
  const x = event.clientX - swipe.x;
  const y = event.clientY - swipe.y;
  swipe = undefined;
  if (Math.abs(x) >= 40 && Math.abs(x) > Math.abs(y) * 1.25) movePhoto(x < 0 ? 1 : -1);
});
photoFrame.addEventListener("lostpointercapture", () => { swipe = undefined; });

function openPhoto(index, source) {
  const origin = source.getBoundingClientRect();
  showPhoto(index);
  const shouldAnimate = !reduceMotion.matches;
  viewer.classList.toggle("photo-from-print", shouldAnimate);
  viewer.showModal();
  if (shouldAnimate) {
    const destination = viewerImage.getBoundingClientRect();
    if (!destination.width || !destination.height) return;
    const offset = [origin.left - destination.left, origin.top - destination.top];
    const scale = [origin.width / destination.width, origin.height / destination.height];
    photoAnimation = viewerImage.animate([
      { transformOrigin: "top left", transform: "translate(" + offset.join("px, ") + "px) scale(" + scale.join(", ") + ")" },
      { transformOrigin: "top left", transform: "none" },
    ], { duration: 390, easing: "cubic-bezier(.2,.75,.25,1)" });
  }
}

cover.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openPhoto(0, cover.querySelector("img"));
});
viewer.addEventListener("close", () => photoAnimation?.cancel());
prints.forEach((button, index) => {
  const image = button.querySelector("img");
  let pointer;
  let dragged = false;

  button.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || reduceMotion.matches) return;
    pointer = { id: event.pointerId, x: event.clientX };
    dragged = false;
  });

  button.addEventListener("pointermove", (event) => {
    if (pointer?.id !== event.pointerId) return;
    const distance = event.clientX - pointer.x;
    if (!dragged && Math.abs(distance) < 7) return;
    if (!dragged) button.setPointerCapture(event.pointerId);
    dragged = true;
    button.classList.add("dragging");
    button.style.setProperty("--drag-x", Math.max(-18, Math.min(18, distance * .32)) + "px");
    button.style.setProperty("--drag-tilt", Math.max(-7, Math.min(7, distance * .15)) + "deg");
  });

  function release(event) {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    button.classList.remove("dragging");
  }

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("pointerleave", (event) => {
    if (!dragged) release(event);
  });

  button.addEventListener("click", (event) => {
    if (event.detail && dragged) {
      dragged = false;
      return;
    }
    openPhoto(index, image);
  });
});

const fileDemo = document.querySelector(".fileroom-demo");
const fileChoices = [...fileDemo.querySelectorAll("[data-file-scene]")];
const mergeStage = fileDemo.querySelector(".merge-stage");
const mergeButton = fileDemo.querySelector("[data-run-merge]");
const mergeResult = fileDemo.querySelector("#file-merge .file-result");
let mergeAnimations = [];

function resetMerge() {
  mergeAnimations.forEach((animation) => animation.cancel());
  mergeAnimations = [];
  mergeStage.classList.remove("merged");
  mergeResult.textContent = "";
  mergeButton.textContent = "Simulate merge";
}

fileDemo.querySelector(".scene-controls").hidden = false;
fileChoices.forEach((choice) => {
  choice.addEventListener("click", () => {
    const enteringMerge = choice.dataset.fileScene === "file-merge" && choice.getAttribute("aria-pressed") === "false";
    if (choice.dataset.fileScene !== "file-merge") resetMerge();
    fileChoices.forEach((button) => {
      const selected = button === choice;
      button.setAttribute("aria-pressed", String(selected));
      document.getElementById(button.dataset.fileScene).hidden = !selected;
    });
    if (enteringMerge) mergeButton.click();
  });
});
mergeButton.addEventListener("click", async () => {
  resetMerge();
  if (!reduceMotion.matches) {
    const inputs = [...mergeStage.querySelectorAll(".merge-input")];
    const output = mergeStage.querySelector(".merge-output");
    const target = output.getBoundingClientRect();
    const center = target.left + target.width / 2;
    const motion = { duration: 600, easing: "cubic-bezier(.3,.02,.2,1)" };
    const running = inputs.map((input, index) => {
      const bounds = input.getBoundingClientRect();
      const shift = center - bounds.left - bounds.width / 2;
      return input.animate([
        { transform: "none", opacity: 1 },
        { transform: `translateX(${index === 0 ? -5 : 5}px) rotate(${index === 0 ? -3 : 3}deg)`, opacity: 1, offset: .24 },
        { transform: `translateX(${shift}px) scale(.88)`, opacity: 0 },
      ], { ...motion, fill: "forwards" });
    });
    mergeAnimations = running;
    await Promise.allSettled(running.map((animation) => animation.finished));
    if (mergeAnimations !== running) return;
    mergeStage.classList.add("merged");
    running.forEach((animation) => animation.cancel());
    output.animate([
      { opacity: 0, transform: "translateY(5px) scale(.94)" },
      { opacity: 1, transform: "none" },
    ], { duration: 270, easing: "cubic-bezier(.2,.75,.25,1)" });
  }
  mergeStage.classList.add("merged");
  mergeButton.textContent = "Replay merge";
  mergeResult.textContent = "Demo result: trip-packet.pdf combines the two sample files in order.";
});
fileDemo.querySelector(".file-resize-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const width = Number(event.currentTarget.elements.width.value);
  event.currentTarget.closest("section").querySelector(".file-result").textContent =
    "Preview: " + width + " × " + (width * .75) + " px. The 4:3 proportions are preserved.";
});
