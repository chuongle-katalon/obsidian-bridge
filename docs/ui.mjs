import { buildNote } from "./bridge.mjs";

const title = document.querySelector("#title");
const destination = document.querySelector("#destination");
const notice = document.querySelector("#notice");
const note = document.querySelector("#note");
const openButton = document.querySelector("#open");
const copyButton = document.querySelector("#copy");
const clipboardHint = document.querySelector("#clipboard-hint");
const copyField = document.querySelector("#uri");
const warning = document.querySelector("#length-warning");
const preview = document.querySelector("#preview");
const content = document.querySelector("#content");
const handoffWindowMs = 8_000;
let launchTimer;
let closeAfterHandoffUntil = 0;
let currentNote;

function expectHandoff() {
  closeAfterHandoffUntil = performance.now() + handoffWindowMs;
}

// Browsers expose the page becoming hidden, but provide no app-launch receipt.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  const recentlyLaunched = performance.now() < closeAfterHandoffUntil;
  closeAfterHandoffUntil = 0;
  if (recentlyLaunched) window.close();
});

function launchHint(mode) {
  return mode === "append"
    ? "If Obsidian opened, check the note before tapping again. Each launch can append a copy."
    : "If Obsidian stays closed, tap Open in Obsidian.";
}

function render(autoLaunch) {
  clearTimeout(launchTimer);
  closeAfterHandoffUntil = 0;
  copyField.hidden = true;
  copyField.value = "";
  preview.open = false;

  try {
    currentNote = buildNote(location.hash);
  } catch (error) {
    currentNote = undefined;
    note.hidden = true;
    destination.hidden = true;
    destination.textContent = "";
    content.textContent = "";
    warning.hidden = true;
    openButton.removeAttribute("href");
    title.textContent = "Open a note";
    notice.textContent = error.message;
    return;
  }

  const { title: noteTitle, vault, file, mode, clipboard, uri, isLong } = currentNote;
  title.textContent = noteTitle;
  const locationLabel = vault ?? "Current or last opened vault";
  destination.textContent = [
    mode === "append" ? "Append" : "Create",
    locationLabel,
    file,
  ].filter(Boolean).join(" · ");
  destination.hidden = false;
  clipboardHint.hidden = !clipboard;
  preview.hidden = clipboard;
  copyButton.hidden = clipboard;
  content.textContent = clipboard ? "" : currentNote.content || "(Empty note)";
  openButton.href = uri;
  warning.hidden = !isLong;
  notice.textContent = launchHint(mode);
  note.hidden = false;

  if (autoLaunch) {
    launchTimer = setTimeout(() => {
      if (document.hidden) return;
      try {
        expectHandoff();
        location.assign(uri);
      } catch {
        closeAfterHandoffUntil = 0;
        notice.textContent = clipboard
          ? "Open this bridge page in Safari, then tap Open in Obsidian."
          : "Tap Open in Obsidian or copy the URI and paste it into Safari.";
      }
    }, 120);
  }
}

openButton.addEventListener("click", () => {
  clearTimeout(launchTimer);
  if (currentNote) {
    expectHandoff();
    notice.textContent = launchHint(currentNote.mode);
  }
});

copyButton.addEventListener("click", async () => {
  if (!currentNote || currentNote.clipboard) return;
  clearTimeout(launchTimer);
  closeAfterHandoffUntil = 0;
  const selectedNote = currentNote;
  try {
    await navigator.clipboard.writeText(selectedNote.uri);
    if (currentNote !== selectedNote) return;
    copyField.hidden = true;
    notice.textContent = "URI copied. Paste it into Safari to open Obsidian.";
  } catch {
    if (currentNote !== selectedNote) return;
    copyField.value = selectedNote.uri;
    copyField.hidden = false;
    copyField.focus();
    copyField.select();
    notice.textContent = "Copy the selected URI and paste it into Safari.";
  }
});

render(true);
// Updating just the fragment shows the new note. Opening it takes a tap.
window.addEventListener("hashchange", () => render(false));
