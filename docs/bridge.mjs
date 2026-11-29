const allowedKeys = new Set(["vault", "name", "file", "content", "mode", "clipboard"]);
const invalidPathCharacter = /[\\:\x00-\x1f\x7f]/u;

// A warning, because the browser, ChatGPT and the OS have different limits.
const longLinkLength = 8_000;

function decode(value) {
  return decodeURIComponent(value.replaceAll("+", " "));
}

function encode(value) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) =>
    "%" + char.charCodeAt(0).toString(16).toUpperCase());
}

function parseFragment(fragment) {
  const query = fragment.startsWith("#") ? fragment.slice(1) : fragment;
  if (!query) {
    throw new Error("Open a bridge link that includes a note.");
  }

  const params = new Map();
  for (const pair of query.split("&")) {
    const separator = pair.indexOf("=");
    if (separator < 1) {
      throw new Error("This link has a malformed parameter.");
    }

    let key;
    let value;
    try {
      key = decode(pair.slice(0, separator));
      value = decode(pair.slice(separator + 1));
    } catch {
      throw new Error("This link contains invalid URL encoding.");
    }
    if (!allowedKeys.has(key)) {
      throw new Error("This link contains an unsupported parameter.");
    }
    if (params.has(key)) {
      throw new Error("This link repeats a parameter.");
    }
    params.set(key, value);
  }
  return params;
}

function validSegment(segment) {
  return Boolean(segment.trim()) &&
    segment !== "." && segment !== ".." && !invalidPathCharacter.test(segment);
}

export function buildNote(fragment) {
  const params = parseFragment(fragment);
  const mode = params.get("mode") ?? "create";
  const vault = params.get("vault");
  const file = params.get("file");
  const name = params.get("name");
  const content = params.get("content");
  const clipboard = params.get("clipboard") === "true";

  if (mode !== "create" && mode !== "append") {
    throw new Error("Mode must be create or append.");
  }
  if (vault !== undefined && (!vault.trim() || /[\x00-\x1f\x7f]/u.test(vault))) {
    throw new Error("Use a valid vault name.");
  }
  if (params.has("clipboard") && !clipboard) {
    throw new Error("Clipboard mode requires clipboard=true.");
  }
  if (clipboard && content !== undefined) {
    throw new Error("Use either clipboard=true or content.");
  }
  if (!clipboard && (content === undefined || content.includes("\0"))) {
    throw new Error("Provide valid note content. Use content= for an empty note.");
  }

  let title;
  if (file !== undefined) {
    const segments = file.split("/");
    if (!segments.every(validSegment)) {
      throw new Error("Use a vault-relative file path, such as Inbox/Example.md.");
    }
    title = segments.at(-1).replace(/\.md$/iu, "");
  } else {
    if (!name || !validSegment(name) || name.includes("/")) {
      throw new Error("Provide a note name or a vault-relative file path.");
    }
    title = name.replace(/\.md$/iu, "");
  }
  if (!title.trim() || title === "." || title === "..") {
    throw new Error("Provide a note title.");
  }

  const destination = file === undefined ? ["name", name] : ["file", file];
  const source = clipboard ? ["clipboard", "true"] : ["content", content];
  const uriParams = [destination, source];
  if (vault !== undefined) uriParams.unshift(["vault", vault]);
  if (mode === "append") uriParams.push(["append", "true"]);

  const query = uriParams.map(([key, value]) => key + "=" + encode(value)).join("&");
  const uri = "obsidian://new?" + query;
  return {
    title,
    vault,
    file,
    mode,
    clipboard,
    content,
    uri,
    isLong: Math.max(fragment.length, uri.length) > longLinkLength,
  };
}
