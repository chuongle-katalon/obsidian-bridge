import { buildNote } from "./bridge.mjs";

const title = document.querySelector("#title");
const destination = document.querySelector("#destination");
const notice = document.querySelector("#notice");
const note = document.querySelector("#note");
const openButton = document.querySelector("#open");
const copyButton = document.querySelector("#copy");
const copyField = document.querySelector("#uri");
const warning = document.querySelector("#length-warning");
const preview = document.querySelector("#preview");
const content = document.querySelector("#content");
let launchTimer;
let currentNote;

function launchHint(mode) {
  return mode === "append"
    ? "If Obsidian opened, check the note before tapping again. Each launch can append a copy."
    : "If Obsidian stays closed, tap Open in Obsidian.";
}

function render(autoLaunch) {
  clearTimeout(launchTimer);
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

  const { title: noteTitle, vault, file, mode, uri, isLong } = currentNote;
  title.textContent = noteTitle;
  const locationLabel = vault ?? "Current or last opened vault";
  destination.textContent = [
    mode === "append" ? "Append" : "Create",
    locationLabel,
    file,
  ].filter(Boolean).join(" · ");
  destination.hidden = false;
  content.textContent = currentNote.content || "(Empty note)";
  openButton.href = uri;
  warning.hidden = !isLong;
  notice.textContent = launchHint(mode);
  note.hidden = false;

  if (autoLaunch) {
    launchTimer = setTimeout(() => {
      try {
        location.assign(uri);
      } catch {
        notice.textContent = "Tap Open in Obsidian or copy the URI and paste it into Safari.";
      }
    }, 120);
  }
}

openButton.addEventListener("click", () => {
  clearTimeout(launchTimer);
  if (currentNote) notice.textContent = launchHint(currentNote.mode);
});

copyButton.addEventListener("click", async () => {
  if (!currentNote) return;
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
