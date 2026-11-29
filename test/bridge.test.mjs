import assert from "node:assert/strict";
import { test } from "node:test";
import { buildNote } from "../docs/bridge.mjs";

const fragment = (params) => "#" + Object.entries(params)
  .map(([key, value]) => key + "=" + encodeURIComponent(value)).join("&");
const from = (params) => buildNote(fragment(params));
const queryOf = (note) => new URL(note.uri).searchParams;

test("creates the expected Obsidian URI without overwrite or append", () => {
  const note = buildNote("#name=Demo&content=Hello%20from%20ChatGPT");
  assert.equal(note.uri, "obsidian://new?name=Demo&content=Hello%20from%20ChatGPT");
  assert.equal(note.title, "Demo");
  assert.equal(note.mode, "create");
});

test("preserves Vietnamese, other scripts, emoji and exact line endings", () => {
  const text = "Tiếng Việt 🧪\r\n日本語\nالعربية";
  const note = from({ name: "Ghi chú", content: text });
  assert.equal(note.title, "Ghi chú");
  assert.equal(queryOf(note).get("content"), text);
});

test("round-trips Markdown headings, tables and code fences", () => {
  const fence = String.fromCharCode(96).repeat(3);
  const markdown = ["# Heading", "", "| A | B |", "| --- | --- |", "| x | y |", "",
    fence + "js", "const value = 1 + 2;", fence, ""].join("\n");
  assert.equal(queryOf(from({ name: "Markdown", content: markdown })).get("content"), markdown);
});

test("does not treat encoded ampersand, hash, percent, equals or plus as syntax", () => {
  const text = "a & b #100% + c=d %20 &overwrite=true";
  const query = queryOf(from({ name: "A + B", content: text }));
  assert.equal(query.get("name"), "A + B");
  assert.equal(query.get("content"), text);
  assert.equal(query.has("overwrite"), false);
  assert.equal(buildNote("#name=Form+encoding&content=a%2Bb").title, "Form encoding");
});

test("selects an optional vault and exact folder path, with file taking precedence", () => {
  const note = from({ vault: "Example Vault", name: "Ignored", file: "Inbox/Team/Note.md", content: "Hi" });
  assert.equal(note.title, "Note");
  assert.match(note.uri, /^obsidian:\/\/new\?vault=Example%20Vault&file=Inbox%2FTeam%2FNote\.md&/);
  assert.equal(queryOf(note).has("name"), false);
});

test("supports file-only targeting and empty note content", () => {
  const note = from({ file: "Inbox/Empty", content: "" });
  assert.equal(note.title, "Empty");
  assert.equal(queryOf(note).get("content"), "");
});

test("append uses append=true and never sends overwrite", () => {
  const note = from({ file: "Inbox/Log.md", content: "\nNext entry", mode: "append" });
  const query = queryOf(note);
  assert.equal(note.mode, "append");
  assert.equal(query.get("append"), "true");
  assert.equal(query.has("overwrite"), false);
});

test("rejects missing destinations, missing content and malformed or duplicate fields", () => {
  for (const input of ["", "#", "#content=Text", "#name=Note", "#name=&content=x",
    "#name=Note&content=%", "#name=Note&content=%FF", "#name=Note&content=%00",
    "#name=Note&content=x&content=y", "#name=Note&content=x&mode", "#name=Note&content=x&mode=replace"]) {
    assert.throws(() => buildNote(input), Error, input);
  }
});

test("rejects unsupported commands, arbitrary redirects and path traversal", () => {
  for (const key of ["url", "path", "overwrite", "x-success", "command"]) {
    assert.throws(() => from({ name: "N", content: "X", [key]: "https://example.com" }));
  }
  for (const file of ["/etc/Note.md", "Inbox/../Note.md", "Inbox//Note.md", "C:\\Note.md", "Inbox/"]) {
    assert.throws(() => from({ file, content: "X" }));
  }
  assert.throws(() => from({ name: "../Note", content: "X" }));
  assert.throws(() => from({ name: ".md", content: "X" }));
});

test("keeps HTML and custom schemes as inert note text", () => {
  const text = "<img src=https://example.com onerror=alert(1)>\nobsidian://open";
  const note = from({ name: "<script>", content: text });
  assert.equal(new URL(note.uri).hostname, "new");
  assert.equal(queryOf(note).get("content"), text);
});

test("encodes characters that can break clickable Markdown URLs", () => {
  const body = "It's (a test)!";
  const note = from({ name: "Demo (QA)", content: body });
  assert.match(note.uri, /name=Demo%20%28QA%29&content=It%27s%20%28a%20test%29%21$/);
  assert.equal(queryOf(note).get("content"), body);
});

test("warns on long encoded links without silently truncating", () => {
  const text = "Một ghi chú có Unicode 📝\n".repeat(500);
  const note = from({ name: "Long", content: text });
  assert.equal(note.isLong, true);
  assert.equal(queryOf(note).get("content"), text);
  assert.equal(from({ name: "Short", content: "Hello" }).isLong, false);
});

test("creates a short clipboard URI without content", () => {
  const note = buildNote("#file=Kaijan%2FNote.md&clipboard=true");
  assert.equal(note.uri, "obsidian://new?file=Kaijan%2FNote.md&clipboard=true");
  assert.equal(note.title, "Note");
  assert.equal(note.clipboard, true);
  assert.equal(note.isLong, false);
  assert.equal(queryOf(note).has("content"), false);
});

test("clipboard mode preserves Unicode filenames, folders and vault names", () => {
  const file = "Ghi chú/Thiết kế + 日本語 🧪.md";
  const vault = "Công việc";
  const note = from({ vault, file, clipboard: "true" });
  assert.equal(note.title, "Thiết kế + 日本語 🧪");
  assert.equal(queryOf(note).get("file"), file);
  assert.equal(queryOf(note).get("vault"), vault);
  assert.equal(queryOf(note).get("clipboard"), "true");
});

test("clipboard mode supports explicit append without overwrite", () => {
  const note = buildNote("#file=Kaijan%2FNote.md&clipboard=true&mode=append");
  assert.equal(note.uri, "obsidian://new?file=Kaijan%2FNote.md&clipboard=true&append=true");
  assert.equal(note.mode, "append");
  assert.equal(queryOf(note).has("overwrite"), false);
});

test("rejects malformed clipboard links and mixed content sources", () => {
  for (const input of [
    "#file=Note.md&clipboard=false",
    "#file=Note.md&clipboard=1",
    "#file=Note.md&clipboard=",
    "#file=Note.md&clipboard=true&clipboard=true",
    "#file=Note.md&clipboard=true&content=",
    "#clipboard=true",
    "#file=%2FNote.md&clipboard=true",
    "#file=Kaijan%2F..%2FNote.md&clipboard=true",
    "#file=Kaijan%2FNote.md&clipboard=true&mode=overwrite",
  ]) {
    assert.throws(() => buildNote(input), Error, input);
  }
});

test("existing inline create and append links keep their exact URIs", () => {
  const note = buildNote("#name=Demo&content=Hello%20from%20ChatGPT");
  assert.equal(note.clipboard, false);
  assert.equal(note.uri, "obsidian://new?name=Demo&content=Hello%20from%20ChatGPT");
  const append = buildNote("#file=Kaijan%2FNote.md&content=Line%0A%23%20Heading&mode=append");
  assert.equal(append.uri, "obsidian://new?file=Kaijan%2FNote.md&content=Line%0A%23%20Heading&append=true");
});
