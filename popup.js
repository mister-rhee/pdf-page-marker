const STORAGE_KEY_PREFIX = "pdfPage:";

function baseUrlOf(url) {
  return url.split("#")[0];
}

function keyForUrl(url) {
  return STORAGE_KEY_PREFIX + baseUrlOf(url);
}

function pageFromHash(url) {
  const match = url.match(/[#&]page=(\d+)/);
  return match ? Number(match[1]) : null;
}

async function init() {
  const urlLabel = document.getElementById("urlLabel");
  const hint = document.getElementById("hint");
  const pageInput = document.getElementById("pageInput");
  const saveBtn = document.getElementById("saveBtn");
  const status = document.getElementById("status");
  const jumpBtn = document.getElementById("jumpBtn");
  const forgetBtn = document.getElementById("forgetBtn");
  const clearAllBtn = document.getElementById("clearAllBtn");

  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  const url = tab && tab.url;

  if (!url) {
    urlLabel.textContent = "No active tab.";
    saveBtn.disabled = true;
    pageInput.disabled = true;
    return;
  }

  const base = baseUrlOf(url);
  const key = keyForUrl(url);
  const filename = decodeURIComponent(base.split("/").pop() || base);
  urlLabel.textContent = filename;

  if (!/\.pdf$/i.test(base)) {
    hint.textContent = "This doesn't look like a PDF, but you can still save a page for it.";
  }

  const hashPage = pageFromHash(url);
  if (hashPage) {
    pageInput.value = hashPage;
  }

  const refreshFromStorage = async () => {
    const stored = await browser.storage.local.get(key);
    const savedPage = stored[key];
    if (savedPage) {
      status.textContent = `Saved page: ${savedPage}`;
      jumpBtn.disabled = false;
      forgetBtn.disabled = false;
      if (!hashPage) pageInput.value = savedPage;
    } else {
      status.textContent = "No saved page yet.";
      jumpBtn.disabled = true;
      forgetBtn.disabled = true;
    }
  };
  await refreshFromStorage();

  const savePage = async () => {
    const pageNumber = parseInt(pageInput.value, 10);
    if (!pageNumber || pageNumber < 1) {
      status.textContent = "Enter a valid page number first.";
      return;
    }
    await browser.storage.local.set({ [key]: pageNumber });
    await refreshFromStorage();
  };

  saveBtn.addEventListener("click", savePage);
  pageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") savePage();
  });

  jumpBtn.addEventListener("click", async () => {
    const stored = await browser.storage.local.get(key);
    const savedPage = stored[key];
    if (!savedPage) return;
    const target = `${base}#page=${savedPage}`;

    if (base.startsWith("file://")) {
      // Firefox hard-blocks tabs.update()/tabs.create() to file:// URLs from
      // extensions (no permission unlocks this - see Mozilla bug 1401121),
      // so the best we can do is hand the user the URL to paste themselves.
      try {
        await navigator.clipboard.writeText(target);
        status.textContent = `Firefox blocks extensions from opening local files directly. Copied the URL - paste it into the address bar and press Enter.`;
      } catch (err) {
        console.error("[PDF Page Marker] clipboard write failed", err);
        status.textContent = `Firefox blocks extensions from opening local files directly. Copy this URL into the address bar: ${target}`;
      }
      return;
    }

    try {
      status.textContent = `Jumping to page ${savedPage}...`;
      await browser.tabs.update(tab.id, { url: target });
      status.textContent = `Jumped to page ${savedPage}.`;
    } catch (err) {
      console.error("[PDF Page Marker] tabs.update failed", err);
      status.textContent = `Error jumping: ${err.message}`;
    }
  });

  forgetBtn.addEventListener("click", async () => {
    await browser.storage.local.remove(key);
    await refreshFromStorage();
  });

  clearAllBtn.addEventListener("click", async () => {
    const all = await browser.storage.local.get(null);
    const keys = Object.keys(all).filter((k) => k.startsWith(STORAGE_KEY_PREFIX));
    await browser.storage.local.remove(keys);
    await refreshFromStorage();
  });
}

init();
