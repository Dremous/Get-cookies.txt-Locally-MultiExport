# Get cookies.txt LOCALLY（多站点版）

[English](README.md)

这是 [kairi003/Get-cookies.txt-Locally](https://github.com/kairi003/Get-cookies.txt-Locally) 的 fork。上游只能导出当前站点，或者把整个 cookie store 一次性导出；这个版本补了中间选项：先列出站点，勾选几个再一起导出。

cookie 仍然只通过 `chrome.cookies` 读取，文件在本地生成，扩展不会发网络请求。

<p>
  <a href="https://addons.mozilla.org/zh-CN/firefox/addon/ecbd82ebbeb846bf8e87/"><img src="docs/store-firefox.svg" alt="获取 Firefox 附加组件" height="60"></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/get-cookiestxt-locally-/pkfhjbingbjbnbgaddjphpapocegddbo"><img src="docs/store-edge-zh.png" alt="从 Microsoft Edge 获取" height="60"></a>
</p>

![多站点面板](docs/screenshot-multi.png)

## 和上游的区别

改动都在「Multiple Sites」，「Current Site」和上游一样：

- 列出当前 cookie store 里所有有 cookie 的站点，并按基础域名聚合
- 支持搜索、全选、反选，下次打开会恢复上次的勾选
- 选中的站点可以导出成一个合并文件、每站一个文件的 ZIP，或者逐站分别下载
- 批量导出支持 Netscape 和 JSON；Header 仍然只做单站点，因为一个请求头放不下多个域名

站点按基础域名聚合，`example.com`、`www.example.com`、`api.example.com` 会归到 `example.com`。内置完整的 [Public Suffix List](https://publicsuffix.org/list/)，`co.uk`、`com.cn`、`github.io` 这类后缀也能正确处理。需要更新时运行 `npm run update-psl`。

如果每次只导一个站点，上游版本就够用；多出来的界面是给批量导出准备的。

## 安装

### 从 GitHub Releases 下载

每次推 `v*.*.*` 标签，Release workflow 会构建 Chrome 和 Firefox 包，并挂到 [GitHub Releases](https://github.com/Dremous/Get-cookies.txt-Locally-MultiExport/releases)。商店版本可能还在审核，会比 GitHub 发布慢一些。

### Chrome / Edge 等 Chromium 浏览器（加载已解压）

1. 下载或克隆本仓库。
2. 打开 `chrome://extensions/`，开启「开发者模式」。
3. 点「加载已解压的扩展程序」，选择 `src` 目录。

### Firefox

Firefox 的 manifest 需要先合并。构建后临时加载：

```bash
npm install
npm run build:firefox
```

把 `dist/get-cookies.txt-locally_v*_firefox.zip` 解压，在 `about:debugging#/runtime/this-firefox` 里点「临时载入附加组件」，选中解压目录里的 `manifest.json`。

桌面端需要 Firefox 140+（Android 142+），因为 manifest 用到了 `browser_specific_settings.gecko.data_collection_permissions`。

如果加载后站点列表是空的，打开 `about:addons`，进入本扩展的「权限」页，启用「访问所有网站的数据」。`chrome.cookies` 需要这个权限才能读到 cookie store。

## 使用

### 当前站点

「Current Site」就是上游的界面：表格显示当前标签页的 cookie，提供 **Export**、**Export As**、**Copy**、**Export All Cookies**，支持 Netscape、JSON 和 Header String。

当前站点靠 `activeTab`（Chrome 的「点击时」站点访问）或当前站点的 host 授权就能读。批量导出不一样，它要读整个 cookie store，所以需要全站访问权限。

### 多站点

1. 打开「Multiple Sites」。列表会显示所有有 cookie 的站点、cookie 数量，当前站点带 `current` 标记。
2. 勾选需要的站点，或者用 **All / None / Invert** 配合过滤框。
3. 选择格式和输出方式：
   - **Single merged file**（默认）：所有选中的站点写进一个文件。
   - **ZIP, one file per site**：每站一个 cookie 文件，外加一个 `_sites.txt` 清单。
   - **Separate downloads**：每站单独下载一个文件。
4. 点 **Export merged file**，或者 **Copy merged** 复制合并后的文本。

合并文件名类似 `cookies_all_3sites_20261203.txt`（JSON 则是 `.json`）；ZIP 类似 `cookies_3sites_20261203.zip`。

## 格式

- **Netscape**：`wget --load-cookies`、`curl -b`、Python 的 `MozillaCookieJar`、yt-dlp 都能用的 `cookies.txt`。`HttpOnly` cookie 会带 `#HttpOnly_` 前缀。Netscape 没有地方放 CHIPS 分区键，所以同一 domain/path/name 有多个变体时，优先保留未分区的那条，只有分区版本的会合并成一行。Firefox 的 `firstPartyDomain` 变体也会这样合并；要全部保留就用 JSON。
- **JSON**：`chrome.cookies.Cookie` 原始对象数组，带 `partitionKey` 和所有 CHIPS 变体。
- **Header String**：`name=value; name=value;`，可以直接粘到 `Cookie` 请求头。只支持单站点；批量面板不提供这个选项，因为一个请求头表示不了多个域名。cookie store 里有多个站点时，**Export All Cookies** 也会禁用 Header。它同样放不下分区键，合并规则和 Netscape 一样。

## 权限

扩展只申请这些权限：

- `activeTab`：点击扩展后读取当前标签页的 URL 和 cookie；够「Current Site」用，但不够批量导出。
- `clipboardWrite`：复制导出的文本。
- `cookies`：读取和导出 cookie，不写入、不上传。
- `downloads`：保存生成的文件。
- `notifications`：显示更新提示。
- `<all_urls>` host 权限：读取整个 cookie store，供「Multiple Sites」和「Export All Cookies」使用。

## 开发

```bash
npm install
npm test              # 单元测试：域名聚合、ZIP 写入、批量导出
npm run check         # Biome 检查和版本一致性
npm run build         # 生成 dist/*_chrome.zip 和 dist/*_firefox.zip
xvfb-run -a npm run test:chrome
                      # Chrome E2E；Chrome 不在 PATH 时设置 CHROME_BIN
FIREFOX_BIN=/path/to/firefox npm run test:firefox
                      # Firefox E2E；需要 Firefox 140+
```

主要文件：

- `src/popup.mjs`：单站点和批量界面
- `src/modules/site_group.mjs`：基础域名聚合
- `src/modules/batch_export.mjs`：合并、ZIP、逐站下载的载荷
- `src/modules/cookie_format.mjs`：Netscape、JSON、Header 序列化
- `scripts/firefox-e2e.mjs`：Firefox 保存链路测试

## 已知限制

- cookie 来自当前 cookie store。当前标签页所属顶级站点的分区 cookie 会包含，但其他顶级站点的分区 cookie 没法通过 API 枚举。Chrome 132+ 用 `chrome.cookies.getPartitionKey` 取当前标签页的键，旧版本按 schemeful site 计算。
- Netscape 和 Header 存不下分区键。需要完整 CHIPS 变体就用 JSON。
- Separate downloads 会逐站触发下载，Chrome 可能问一次是否允许下载多个文件。
- ZIP 是不压缩存储。cookie 文件很小，这样写入器不用引入依赖。

## 维护者说明

Chrome Web Store 的文案和审核笔记在 [`CHROMEWEBSTORE.md`](CHROMEWEBSTORE.md)。Edge 的发布 workflow 和 API 细节在 [`EDGEWEBSTORE.md`](EDGEWEBSTORE.md)，它会把 Chrome 构建上传到现有的 Edge 产品。

## 许可证

MIT，和上游一致。原始作品 © 2023 [kairi](https://github.com/kairi003)，详见 [LICENSE](LICENSE)。内置的 Public Suffix List 使用 MPL 2.0，详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) 和 [`LICENSES/MPL-2.0.txt`](LICENSES/MPL-2.0.txt)。
