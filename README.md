# PDF Page Marker

Firefox extension for manually bookmarking a page number in a PDF (opened in
Firefox's built-in viewer, or anywhere else) and jumping back to it later.

## Why manual, not automatic

An earlier version of this extension tried to auto-detect and auto-restore
the current page via a content script hooked into pdf.js's
`PDFViewerApplication`. This does not work: Firefox does not allow content
scripts to run in its built-in PDF viewer under any permission or match
pattern. It's treated as a privileged internal browser page
([Bugzilla #1454760](https://bugzilla.mozilla.org/show_bug.cgi?id=1454760)).
The viewer also doesn't reflect the current page in the URL bar as you
scroll, so there is no way to observe your position from outside the viewer
either.

The workaround that actually gets full read/write access is to bundle a
copy of pdf.js as the extension's own page and redirect PDFs to open there
instead of Firefox's internal viewer. This is a much bigger undertaking 
(vendoring pdf.js, request interception, fetching remote PDFs from the 
extension). This version instead takes the lightweight path: you tell it what 
page you're on.

## How it works

Click the toolbar icon while viewing a PDF:

- Type the page number you're currently on and click **Save this page**. It's
  stored in `browser.storage.local`, keyed by the PDF's URL.
- Click **Jump to saved page** later to navigate the tab to
  `<pdf-url>#page=N`. Firefox's built-in viewer honors that URL fragment and
  jumps straight there — this part needs no special access, since it's just
  standard PDF.js URL-fragment behavior that Firefox's own code handles.
- **Forget saved page** clears just this PDF; **Clear all saved pages**
  wipes everything.

No content scripts, no host permissions beyond `activeTab` (only used when
you click the toolbar icon).

## Load it in Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on…**
3. Select `manifest.json` in this folder

This loads it until Firefox restarts, since it's an unsigned, unpacked
temporary add-on. To install it permanently you'd need to sign it via
[addons.mozilla.org](https://addons.mozilla.org).

## Known limitations

- You have to type in the page number yourself; nothing is captured
  automatically.
- For local `file:///` PDFs, Firefox hard-blocks extensions from navigating
  a tab to a `file://` URL via `tabs.update`/`tabs.create`. No permission
  unlocks this ([Bugzilla #1401121](https://bugzilla.mozilla.org/show_bug.cgi?id=1401121),
  still open). So for local files, "Jump to saved page" copies the target
  URL to your clipboard instead of navigating directly; paste it into the
  address bar and press Enter. Web-hosted (`http(s)://`) PDFs jump directly
  with one click.
- Jumping won't work for PDFs your browser fetched via a POST request or
  similar non-reloadable request.
