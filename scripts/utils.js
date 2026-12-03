let hd_utils = {
  "mh": {},
  "idb": {}
};

// Reads the mh-assets version and file name out of a stylesheet URL such as
// https://cdn.jsdelivr.net/npm/mh-assets@1.2.9/stylesheets/main.css
// Returns null for any other URL.
hd_utils.parseAssetUrl = function (src) {
  const match = /mh-assets@(\d+)\.(\d+)\.(\d+)\/stylesheets\/([^?#]+)/.exec(src || "");

  if (!match) {
    return null;
  }

  return {
    version: [Number(match[1]), Number(match[2]), Number(match[3])],
    file: match[4]
  };
};

// Returns a negative number if a < b, positive if a > b and 0 if they are equal.
hd_utils.compareVersions = function (a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) {
      return a[i] - b[i];
    }
  }

  return 0;
};

// Adds a stylesheet to the page. Scripts run in separate scopes, so the page's own <link>
// elements are the only state they share. For mh-assets stylesheets:
//   - a same or newer version of the same file is already loaded: skip it.
//   - an older version of the same file is loaded: replace it with this one.
hd_utils.addStyleElement = function (src) {
  const asset = hd_utils.parseAssetUrl(src);

  if (asset) {
    for (const link of document.querySelectorAll("link[rel='stylesheet']")) {
      const existing = hd_utils.parseAssetUrl(link.href);

      if (!existing || existing.file !== asset.file) {
        continue;
      }

      if (hd_utils.compareVersions(existing.version, asset.version) >= 0) {
        return;
      }

      link.remove();
    }
  }

  const styleElement = document.createElement("link");
  styleElement.rel = "stylesheet";
  styleElement.type = "text/css";
  styleElement.href = src;
  document.head.appendChild(styleElement);

  if (asset && asset.file === "main.css") {
    hd_utils.guardSharedStylesheet();
  }
};

// Older scripts (or scripts without this guard) may add an outdated main.css after ours.
// Watch <head> and drop any main.css that is older than one already on the page.
hd_utils.guardSharedStylesheet = function () {
  if (hd_utils.sharedStylesheetGuard || !document.head) {
    return;
  }

  hd_utils.sharedStylesheetGuard = new MutationObserver(function (mutations) {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeName !== "LINK") {
          continue;
        }

        const added = hd_utils.parseAssetUrl(node.href);

        if (!added || added.file !== "main.css") {
          continue;
        }

        for (const link of document.querySelectorAll("link[rel='stylesheet']")) {
          const other = link === node ? null : hd_utils.parseAssetUrl(link.href);

          if (other && other.file === "main.css" && hd_utils.compareVersions(other.version, added.version) > 0) {
            node.remove();
            break;
          }
        }
      }
    }
  });

  hd_utils.sharedStylesheetGuard.observe(document.head, { childList: true });
};

hd_utils.readJson = function (src, callback) {
  const xmlhttp = new XMLHttpRequest();

  xmlhttp.onreadystatechange = function () {
    if (this.readyState == 4) {
      if (this.status == 200) {
        const jsonObject = JSON.parse(this.responseText);
        callback(jsonObject);
      } else {
        console.log(`Couldn't read JSON from ${src}. Try refreshing.`);
      }
    }
  };

  xmlhttp.open("GET", src, true);
  xmlhttp.send();
};

hd_utils.dragElement = function (elmnt, dragEl) {
  var pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  dragEl.onmousedown = dragMouseDown;

  function dragMouseDown(e) {
    e = e || window.event;
    e.preventDefault();
    // get the mouse cursor position at startup:
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    // call a function whenever the cursor moves:
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e = e || window.event;
    e.preventDefault();

    // calculate the new cursor position:
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;

    // set the element's new position:
    elmnt.style.top = (elmnt.offsetTop - pos2) + "px";
    elmnt.style.left = (elmnt.offsetLeft - pos1) + "px";
  }

  function closeDragElement() {
    // stop moving when mouse button is released:
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

hd_utils.idb.asyncRequestWrapper = function (request) {
  return new Promise(function (resolve, reject) {
    request.onsuccess = r => resolve(r.target.result ?? undefined);
    request.onerror = reject;
  });
}

hd_utils.mh.isOwnJournal = function () {
  const ownJournal = document.querySelector(`#journalContainer[data-owner="${user.user_id}"] .content`);

  if (!ownJournal) {
    return false;
  }

  return true;
}