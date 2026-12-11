const reader = document.querySelector(".reader");

if (typeof reader.showModal === "function") {
  const sources = document.querySelector(".chapter-sources");
  const chapters = [...sources.querySelectorAll(".chapter-story")];
  const chapterLinks = [...document.querySelectorAll("[data-chapter]")];
  const page = reader.querySelector(".reader-page");
  const position = reader.querySelector(".reader-position");
  const previous = reader.querySelector('[data-turn="-1"]');
  const next = reader.querySelector('[data-turn="1"]');

  let current = 0;
  let opener;

  function showChapter(index) {
    if (page.firstElementChild) {
      sources.append(page.firstElementChild);
    }

    current = index;
    page.append(chapters[current]);
    position.textContent = `Chapter ${String(current + 1).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`;
    previous.disabled = current === 0;
    next.disabled = current === chapters.length - 1;
    reader.scrollTop = 0;
  }

  function openChapter(index, link) {
    if (index < 0) return;

    showChapter(index);
    if (!reader.open) {
      opener = link;
      reader.showModal();
    }
  }

  function turnChapter(direction) {
    const index = current + direction;
    if (index < 0 || index >= chapters.length) return;

    showChapter(index);
    const heading = page.querySelector("h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }

  chapterLinks.forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");

    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

      event.preventDefault();
      const index = chapters.findIndex((chapter) => chapter.id === link.dataset.chapter);
      openChapter(index, link);
    });
  });

  previous.addEventListener("click", () => turnChapter(-1));
  next.addEventListener("click", () => turnChapter(1));

  reader.addEventListener("keydown", (event) => {
    // Leave the arrow keys to the native radio group when choosing an anime.
    if (event.target.matches("input")) return;

    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (direction) {
      event.preventDefault();
      turnChapter(direction);
    }
  });

  reader.addEventListener("close", () => {
    sources.append(...chapters);
    opener?.focus();
  });

  function openLinkedChapter() {
    const index = chapters.findIndex((chapter) => `#${chapter.id}` === location.hash);
    if (index >= 0) {
      const link = chapterLinks.find(({ dataset }) => dataset.chapter === chapters[index].id);
      openChapter(index, link);
    }
  }

  sources.hidden = true;
  window.addEventListener("hashchange", openLinkedChapter);
  openLinkedChapter();
}
