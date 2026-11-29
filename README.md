# Obsidian URI Bridge

Create or append a Markdown note from an ordinary ChatGPT conversation on iPhone.

**ChatGPT HTTPS link → GitHub Pages → `obsidian://new` → Obsidian → iCloud Sync**

[Open the demo note](https://chuongle-katalon.github.io/obsidian-bridge/#name=Obsidian%20Bridge%20Demo&content=Hello%20from%20ChatGPT)

## Use it on iPhone

1. Open Obsidian once and select your iCloud vault. Use `vault` in the link if you want to target that vault explicitly.
2. Tap a bridge link in a regular ChatGPT conversation. The page attempts to open Obsidian. iOS may ask you to confirm.
3. If the page stays open, tap **Open in Obsidian**. If the in-app browser blocks the handoff, open the bridge page in Safari and use the button there.
4. For a link with inline content, you can also tap **Copy Obsidian URI** and paste the URI into Safari’s address bar. If clipboard access is blocked, the page selects the URI for manual copying.

The bridge asks the browser to close its page if it goes into the background shortly after an open attempt. Safari or the ChatGPT in-app browser may keep the page open.

Open the resulting note in Obsidian and wait for iCloud to sync it. On the Mac, check the same vault and file path. ChatGPT needs no vault integration.

## Use a short clipboard link

1. Copy the Markdown text on your iPhone. For diagrams, include the Mermaid code fences.
2. Open the short link in Safari. The bridge attempts to open Obsidian. Tap **Open in Obsidian** if the bridge stays visible.
3. Allow Obsidian to paste if iOS asks. Check the note in Obsidian.

[Try creating a note from the clipboard](https://chuongle-katalon.github.io/obsidian-bridge/#name=Obsidian%20Clipboard%20Demo&clipboard=true)

The bridge leaves your clipboard alone and hides the preview and URI copy button. Obsidian reads the clipboard at handoff. Keep the Markdown on your clipboard until the note opens.

## Link format

```text
https://chuongle-katalon.github.io/obsidian-bridge/#name=Demo&content=Hello%20from%20ChatGPT
obsidian://new?name=Demo&content=Hello%20from%20ChatGPT
```

| Parameter | Meaning |
| --- | --- |
| `vault` | Optional. Exact vault name on the device. Omit to use the current or last-opened vault. |
| `name` | Note name. Obsidian chooses the folder using its new-note settings. |
| `file` | Optional vault-relative file path, such as `Inbox/Note.md`. Takes precedence over `name`. |
| `content` | Inline Markdown. Use `content=` for an empty note. |
| `clipboard` | Set `clipboard=true` to have Obsidian use the current clipboard. Omit `content`. |
| `mode` | `create` by default. Use `append` to add content to an existing file. |

Provide `name` or `file`. Put every parameter after `#`. Encode each value as UTF-8 with `encodeURIComponent` or an equivalent. Use `%20` for spaces, `%0A` for line endings, and `%26`, `%23`, `%25`, `%2B` for literal `&`, `#`, `%`, `+`. A raw `+` is read as a space.

- Create in a folder: `#vault=Demo%20Vault&file=Inbox%2FNote.md&content=%23%20Heading%0AHello`
- Append to a file: `#vault=Demo%20Vault&file=Inbox%2FLog.md&mode=append&content=New%20entry`
- Create from the clipboard: `#file=Kaijan%2FNote.md&clipboard=true` → `obsidian://new?file=Kaijan%2FNote.md&clipboard=true`
- Append from the clipboard: `#file=Kaijan%2FNote.md&clipboard=true&mode=append`
- Create omits `overwrite` and `append`. Append adds `append=true` and uses [Obsidian’s native append behavior](https://obsidian.md/help/uri#create-note), including creating the target if it is missing. Append once. Each launch or reload can add another copy.

## Privacy and limits

- The browser keeps the fragment out of HTTP requests, including the request to GitHub Pages. The bridge parses it locally and uses a fixed `obsidian://new` destination. The preview shows Markdown as plain text.
- The page has no backend, analytics or third-party requests. GitHub Pages still receives normal requests for the page and its static assets.
- Inline content links contain readable note text. Clipboard links contain only the destination and options. Chat histories, browser histories and shared URLs can retain those details.
- ChatGPT, browsers and the OS can have different URL limits. The page warns when the encoded fragment or Obsidian URI exceeds 8,000 characters. This is a warning threshold, not a supported maximum. If a long link fails or truncates, use a shorter note or paste the Markdown into Obsidian.

## Local tests and deployment

Node.js is needed only for the tests. No installation or site build is required.

```sh
node --test
python3 -m http.server 8000 --directory docs
```

Open `http://localhost:8000/#name=Demo&content=Hello` while the server is running. The automated tests check inline and clipboard URI construction, exact Markdown, Unicode, reserved characters, folders, append, unsafe or malformed parameters, and long links. Use a physical iPhone to verify the Safari handoff and Obsidian’s paste permission prompt.

GitHub Pages publishes the `main` branch from `/docs`. To enable it on a new repository you administer, push `main` and select **Settings → Pages → Deploy from a branch → main → /docs**. Check the workflow result in **Actions** and open the HTTPS site. `.nojekyll` publishes the files as-is.

## Troubleshooting

- **Obsidian stays closed:** Try the Open button, then Safari. Check that Obsidian is installed and has been opened on this device.
- **Wrong vault or folder:** Specify the vault name as it appears on the iPhone and use `file` for an exact vault-relative path. Check that the target folder exists.
- **Nothing appears on the Mac:** First check that the note exists in the iPhone vault. Confirm that the Mac and iPhone use the same iCloud vault and that iCloud Drive has finished syncing.
- **Malformed link:** Regenerate it with all fields after `#` and each value percent-encoded. Use `content` for inline Markdown or `clipboard=true` for a short link.

## Reusable ChatGPT instruction

```text
When I ask you to save a note in Obsidian, return one clickable Markdown link labeled Open in Obsidian.
Use this base URL:
https://chuongle-katalon.github.io/obsidian-bridge/
Put all note fields after # and separate them with &. Percent-encode each value as UTF-8.
Use name for the note title, or file for a vault-relative path. Put the full Markdown in content.
Omit vault unless I specify its name. Omit mode unless I explicitly ask to append, then set mode=append.
Encode newlines as %0A, spaces as %20, and literal &, #, %, and + as %26, %23, %25, and %2B. Also encode parentheses as %28 and %29 so the Markdown link stays clickable.
For a long note, give me the Markdown in a copyable code block and use clipboard=true in the link. Omit content from that link.
```
