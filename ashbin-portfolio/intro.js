(() => {
  const key = "ashbin-intro-seen";
  const section = location.hash;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Keep the homepage usable when browser storage is unavailable.
    return;
  }
  if (!section || section === "#main") {
    const page = document.documentElement;
    page.classList.add("play-intro");

    function dismissIntro() {
      page.classList.remove("play-intro");
    }

    document.addEventListener("click", (event) => {
      if (event.target.closest('a[href^="#"]')) dismissIntro();
    }, true);
    addEventListener("hashchange", dismissIntro);
    addEventListener("pagehide", dismissIntro);
  }
})();
