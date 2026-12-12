// Everything interactive on the page. Plain DOM APIs, no dependencies.
// Loaded with `defer`, so the document is already parsed when this runs.
// The initial theme is applied earlier by theme-init.js.
"use strict";

const root = document.documentElement;

function $(selector, scope = document) {
  return scope.querySelector(selector);
}

function $$(selector, scope = document) {
  return Array.from(scope.querySelectorAll(selector));
}

// ---------- theme ----------

const THEME_COLORS = { dark: "#131519", light: "#F5F3EF" };
const themeToggle = $("#theme-toggle");
const themeColorMeta = $('meta[name="theme-color"]');
const systemPrefersLight = window.matchMedia("(prefers-color-scheme: light)");

function savedTheme() {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : null;
  } catch (err) {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  if (themeColorMeta) themeColorMeta.content = THEME_COLORS[theme];
  themeToggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
  );
}

applyTheme(root.dataset.theme === "light" ? "light" : "dark");

themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch (err) {
    // can't save it; the choice just won't survive a reload
  }
});

// until a theme has been picked by hand, keep following the system setting
systemPrefersLight.addEventListener("change", (event) => {
  if (!savedTheme()) applyTheme(event.matches ? "light" : "dark");
});

// ---------- field notes: search + filters ----------

const notes = $$(".notes .note");
const filterButtons = $$(".filter");
const searchBox = $("#note-search");
const notesCount = $("#notes-count");
const notesEmpty = $("#notes-empty");
const expandButton = $("#toggle-notes");

// Read the text now, before the "#" links and copy buttons get added to it.
const noteText = notes.map((note) => note.textContent.toLowerCase());

let activeTag = "all";
let openBeforeSearch = null; // which notes were open before a search forced them open

function visibleNotes() {
  return notes.filter((note) => !note.hidden);
}

function updateExpandButton() {
  const visible = visibleNotes();
  const allOpen = visible.length > 0 && visible.every((note) => note.open);
  expandButton.textContent = allOpen ? "Collapse all" : "Expand all";
  expandButton.disabled = visible.length === 0;
}

function applyFilters() {
  const query = searchBox.value.trim().toLowerCase();

  // remember what was open when a search starts, put it back when it ends
  if (query && !openBeforeSearch) {
    openBeforeSearch = notes.map((note) => note.open);
  } else if (!query && openBeforeSearch) {
    notes.forEach((note, i) => {
      note.open = openBeforeSearch[i];
    });
    openBeforeSearch = null;
  }

  notes.forEach((note, i) => {
    const tagMatches = activeTag === "all" || note.dataset.tag === activeTag;
    const textMatches = !query || noteText[i].includes(query);
    note.hidden = !(tagMatches && textMatches);

    // open the matches so you can see what matched
    if (query && !note.hidden) note.open = true;
  });

  const shown = visibleNotes().length;
  notesCount.textContent =
    shown === notes.length ? `${notes.length} notes` : `${shown} of ${notes.length} notes`;
  notesEmpty.hidden = shown > 0;
  updateExpandButton();
}

function setTag(tag) {
  activeTag = tag;
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === tag;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  applyFilters();
}

function resetFilters() {
  searchBox.value = "";
  setTag("all");
}

filterButtons.forEach((button) => {
  const tag = button.dataset.filter;
  const count = tag === "all"
    ? notes.length
    : notes.filter((note) => note.dataset.tag === tag).length;

  const badge = document.createElement("span");
  badge.className = "count";
  badge.textContent = `(${count})`;
  button.append(" ", badge);

  button.addEventListener("click", () => setTag(tag));
});

searchBox.addEventListener("input", applyFilters);

searchBox.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && searchBox.value) {
    event.preventDefault();
    searchBox.value = "";
    applyFilters();
  }
});

$("#notes-reset").addEventListener("click", () => {
  resetFilters();
  searchBox.focus();
});

// "/" jumps to the search box, unless you're already typing somewhere
document.addEventListener("keydown", (event) => {
  if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.closest("input, textarea, select, [contenteditable]")) return;
  if (lightbox.open) return;

  event.preventDefault();
  searchBox.focus();
});

expandButton.addEventListener("click", () => {
  const visible = visibleNotes();
  const open = !visible.every((note) => note.open);
  visible.forEach((note) => {
    note.open = open;
  });
  updateExpandButton();
});

// keeps the button label right when notes are opened or closed one by one
notes.forEach((note) => note.addEventListener("toggle", updateExpandButton));

// ---------- copying ----------

const canCopy = Boolean(navigator.clipboard && navigator.clipboard.writeText); // https or localhost only

// copy some text, then swap the element's label for a moment as confirmation
function copyText(text, element, doneLabel) {
  const label = element.textContent;

  navigator.clipboard.writeText(text)
    .then(() => {
      element.textContent = doneLabel;
      setTimeout(() => {
        element.textContent = label;
      }, 1500);
    })
    .catch((err) => console.warn("Copy failed:", err));
}

// "#" next to each note title: puts the note in the address bar and copies the link
notes.forEach((note) => {
  if (!note.id) return;

  const link = document.createElement("a");
  link.className = "permalink";
  link.href = `#${note.id}`;
  link.textContent = "#";
  link.setAttribute("aria-label", "Copy link to this note");

  link.addEventListener("click", (event) => {
    event.preventDefault(); // don't jump, and don't toggle the note
    history.replaceState(null, "", link.href);
    if (canCopy && link.textContent === "#") copyText(link.href, link, "copied");
  });

  $("summary", note).append(link);
});

// copy button on every code block
if (canCopy) {
  $$("pre").forEach((pre) => {
    const code = pre.textContent.trim();

    const button = document.createElement("button");
    button.type = "button";
    button.className = "copy-btn";
    button.textContent = "Copy";
    button.addEventListener("click", () => {
      if (button.textContent === "Copy") copyText(code, button, "Copied");
    });

    pre.append(button);
  });
}

// ---------- opening a note from a link ----------

function openNoteFromHash() {
  let id;
  try {
    id = decodeURIComponent(location.hash.slice(1));
  } catch (err) {
    return; // malformed hash
  }
  if (!id) return;

  const note = document.getElementById(id);
  if (!note || !notes.includes(note)) return;

  resetFilters(); // the search or a filter might be hiding it
  note.open = true;
  note.scrollIntoView();
}

window.addEventListener("hashchange", openNoteFromHash);

// ---------- printing ----------
// Print with every note showing and opened up, then put things back.

let openBeforePrint = null;

window.addEventListener("beforeprint", () => {
  openBeforePrint = notes.map((note) => note.open);
  notes.forEach((note) => {
    note.hidden = false;
    note.open = true;
  });
});

window.addEventListener("afterprint", () => {
  if (!openBeforePrint) return;
  notes.forEach((note, i) => {
    note.open = openBeforePrint[i];
  });
  openBeforePrint = null;
  applyFilters();
});

// ---------- photos ----------

// If a photo marked data-fallback won't load, show its placeholder instead.
$$("img[data-fallback]").forEach((img) => {
  const useFallback = () => {
    const placeholder = $(".shot-placeholder", img.parentNode);
    if (placeholder) placeholder.hidden = false;
    img.remove();
  };

  // it may already have failed before this script ran
  if (img.complete && img.naturalWidth === 0) {
    useFallback();
  } else {
    img.addEventListener("error", useFallback);
  }
});

// Photo viewer: click (or Enter/Space) on any figure photo, arrow keys to page through.
const lightbox = $("#lightbox");
const lightboxImg = $("img", lightbox);
const lightboxCaption = $(".lightbox-caption", lightbox);
const lightboxCount = $(".lightbox-count", lightbox);
const lightboxPrev = $(".lightbox-prev", lightbox);
const lightboxNext = $(".lightbox-next", lightbox);
let currentPhoto = 0;

// looked up fresh each time, because a failed photo removes itself from the page
function photos() {
  return $$("figure img.zoomable");
}

function showPhoto(index) {
  const all = photos();
  if (all.length === 0) return;

  currentPhoto = (index + all.length) % all.length;
  const img = all[currentPhoto];
  const caption = $("figcaption", img.closest("figure"));

  // .src is the full-size file; the page itself may be showing a smaller srcset version
  lightboxImg.src = img.src;
  lightboxImg.alt = img.alt;
  lightboxCaption.textContent = caption ? caption.textContent : "";
  lightboxCount.textContent = `${currentPhoto + 1} / ${all.length}`;

  const single = all.length < 2;
  lightboxPrev.hidden = single;
  lightboxNext.hidden = single;
  lightboxCount.hidden = single;
}

if (typeof lightbox.showModal === "function") {
  $$("figure img").forEach((img) => {
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `View larger: ${img.alt}`);

    const open = () => {
      showPhoto(photos().indexOf(img));
      lightbox.showModal();
    };

    img.addEventListener("click", open);
    img.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });

  lightboxPrev.addEventListener("click", () => showPhoto(currentPhoto - 1));
  lightboxNext.addEventListener("click", () => showPhoto(currentPhoto + 1));
  $(".lightbox-close", lightbox).addEventListener("click", () => lightbox.close());

  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showPhoto(currentPhoto - 1);
    if (event.key === "ArrowRight") showPhoto(currentPhoto + 1);
  });

  // a click on the backdrop lands on the dialog element itself
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  // don't keep a big image around once it's closed
  lightbox.addEventListener("close", () => lightboxImg.removeAttribute("src"));
}

// ---------- nav: highlight the section you're reading ----------

const nav = $(".site-nav");
const navLinks = $$("a[href^='#']", nav);

function setActiveLink(id) {
  navLinks.forEach((link) => {
    const active = link.getAttribute("href") === `#${id}`;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "true");
      // on phones the links scroll sideways: keep the active one in view
      nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2;
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

if ("IntersectionObserver" in window) {
  // a section counts as "current" while it crosses a thin band a bit above mid-screen
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActiveLink(entry.target.id);
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );

  $$("main section[id]").forEach((section) => observer.observe(section));
}

// ---------- back to top ----------

const backToTop = $("#back-to-top");

window.addEventListener("scroll", () => {
  backToTop.classList.toggle("visible", window.scrollY > 400);
}, { passive: true });

backToTop.addEventListener("click", () => {
  window.scrollTo({ top: 0 }); // smooth or instant is decided by the CSS
});

// ---------- go ----------

applyFilters();
openNoteFromHash();
