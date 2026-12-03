# Get cookies.txt LOCALLY (multi-site fork)

[中文说明](README.zh-CN.md)

Forked from [kairi003/Get-cookies.txt-Locally](https://github.com/kairi003/Get-cookies.txt-Locally). Upstream exports the current site, or dumps the whole cookie store in one go. The main change here is the middle option: a site list where you can pick several domains and export them together.

It still reads cookies with `chrome.cookies` and writes the files locally. The extension makes no network requests.

<p>
  <a href="https://addons.mozilla.org/en-US/firefox/addon/ecbd82ebbeb846bf8e87/"><img src="docs/store-firefox.svg" alt="Get the add-on for Firefox" height="60"></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/get-cookiestxt-locally-/pkfhjbingbjbnbgaddjphpapocegddbo"><img src="docs/store-edge.png" alt="Get it from Microsoft Edge" height="60"></a>
</p>

![Multiple Sites tab](docs/screenshot-multi.png)

## What's different

Everything new is in **Multiple Sites**; the single-site tab is untouched.

- lists every site that has cookies in the current store, grouped by registrable domain
- search, select all, invert, and restore the last selection next time
- export selected sites as one merged file, a ZIP with one file per site, or separate downloads
- Netscape and JSON for batch export; Header stays single-site, since one header can't represent several domains

Domains are grouped the way a browser sees them: `example.com`, `www.example.com` and `api.example.com` all become `example.com`. The full [Public Suffix List](https://publicsuffix.org/list/) is bundled, so `co.uk`, `com.cn` and `github.io` are handled correctly. Run `npm run update-psl` to refresh it.

If you only export one site at a time, upstream is enough; the extra UI is for batch work.

## Install

### From GitHub Releases

The Release workflow builds Chrome and Firefox ZIPs and attaches them to [GitHub Releases](https://github.com/Dremous/Get-cookies.txt-Locally-MultiExport/releases) whenever a `v*.*.*` tag is pushed. Store builds can lag behind while a version is in review.

### Load unpacked (Chrome, Edge and other Chromium browsers)

1. Download or clone this repository.
2. Open `chrome://extensions/` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `src` folder.

### Firefox

The Firefox manifest needs a small merge step. Build the bundle, then load it temporarily:

```bash
npm install
npm run build:firefox
```

Unzip `dist/get-cookies.txt-locally_v*_firefox.zip` and pick its `manifest.json` in `about:debugging#/runtime/this-firefox` via **Load Temporary Add-on**.

Firefox 140+ is required on desktop (Android 142+), because the manifest uses `browser_specific_settings.gecko.data_collection_permissions`.

If the site list is empty after loading the add-on, open `about:addons`, go to the extension's **Permissions**, and enable **Access your data for all websites**. The `chrome.cookies` API needs that permission to read the cookie store.

## Usage

### Current site

The **Current Site** tab is the upstream UI: a table of the active tab's cookies, with **Export**, **Export As**, **Copy** and **Export All Cookies**, in Netscape, JSON or Header String format.

Reading the current site works with `activeTab` (Chrome's "on click" site access) or a host grant for that site. Batch export is different: it reads the whole cookie store, so it needs access to all sites.

### Multiple sites

1. Open **Multiple Sites**. The list shows every site with cookies, the cookie count, and a `current` badge on the active site.
2. Tick the sites you want, or use **All / None / Invert** with the filter box.
3. Choose a format and output mode:
   - **Single merged file** (default): one file for all selected sites.
   - **ZIP, one file per site**: a ZIP with one cookie file per site and a `_sites.txt` index.
   - **Separate downloads**: one download per site.
4. Click **Export merged file**, or **Copy merged** to copy the merged text.

Merged files are named like `cookies_all_3sites_20261203.txt` (or `.json`); ZIPs look like `cookies_3sites_20261203.zip`.

## Formats

- **Netscape**: the `cookies.txt` format used by `wget --load-cookies`, `curl -b`, Python's `MozillaCookieJar` and yt-dlp. `HttpOnly` cookies get the `#HttpOnly_` prefix. Netscape has no field for a CHIPS partition key, so when two variants share domain/path/name, the unpartitioned one wins and partitioned-only duplicates are collapsed. Firefox `firstPartyDomain` variants are collapsed the same way; use JSON if you need all of them.
- **JSON**: the raw `chrome.cookies.Cookie` objects, including `partitionKey` and every CHIPS variant.
- **Header String**: `name=value; name=value;`, ready for a `Cookie` request header. It is single-site only; the batch panel doesn't offer it because one header can't describe several domains. **Export All Cookies** is disabled for Header when the store has more than one site. It also can't encode a partition key, so the same collapse rule applies.

## Permissions

The extension asks for:

- `activeTab`: read the current tab's URL and cookies after you click the extension. Enough for **Current Site**, not for batch export.
- `clipboardWrite`: copy exported text.
- `cookies`: read and export cookies. It never writes or sends them.
- `downloads`: save the generated files.
- `notifications`: show update notices.
- `<all_urls>` host access: read the whole cookie store for **Multiple Sites** and **Export All Cookies**.

## Development

```bash
npm install
npm test              # unit tests: grouping, ZIP writer, batch export
npm run check         # Biome + version sync
npm run build         # dist/*_chrome.zip and dist/*_firefox.zip
xvfb-run -a npm run test:chrome
                      # Chrome E2E; set CHROME_BIN if Chrome isn't on PATH
FIREFOX_BIN=/path/to/firefox npm run test:firefox
                      # Firefox E2E; needs Firefox 140+
```

The main pieces:

- `src/popup.mjs`: single-site and batch UI
- `src/modules/site_group.mjs`: registrable-domain grouping
- `src/modules/batch_export.mjs`: merged, ZIP and separate payloads
- `src/modules/cookie_format.mjs`: Netscape, JSON and Header serializers
- `scripts/firefox-e2e.mjs`: Firefox save-path test

## Known limits

- Cookies come from the current cookie store. Partitioned cookies for the active tab are included, but partitioned cookies belonging to other top-level sites can't be listed through the API. On Chrome 132+, the active tab's key comes from `chrome.cookies.getPartitionKey`; older versions use the tab's schemeful site.
- Netscape and Header can't store a partition key. Use JSON if you need every CHIPS variant.
- Separate downloads trigger one download per site. Chrome may ask once whether the extension can download multiple files.
- The ZIP writer stores files uncompressed. Cookie files are small, and this keeps the writer dependency-free.

## For maintainers

Chrome Web Store copy and review notes live in [`CHROMEWEBSTORE.md`](CHROMEWEBSTORE.md). The Edge publishing workflow and API details are in [`EDGEWEBSTORE.md`](EDGEWEBSTORE.md); it uploads a Chrome build to the existing Edge product.

## License

MIT, same as upstream. Original work © 2023 [kairi](https://github.com/kairi003). See [LICENSE](LICENSE). The bundled Public Suffix List is MPL 2.0; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`LICENSES/MPL-2.0.txt`](LICENSES/MPL-2.0.txt).
