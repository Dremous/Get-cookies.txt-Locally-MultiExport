# Microsoft Edge Add-ons 发布

`.github/workflows/publish-edge.yml` 用 Edge Add-ons Update REST API v1.1 上传并发布已存在的商店产品。它和 AMO 工作流一样：先跑完整测试，再构建 Chrome 包，上传草稿，轮询上传结果，提交发布，轮询发布结果。

## 前置条件

Edge 的 API 只能更新已经存在的产品，不能创建新产品，也不能修改商店元数据。首次上架必须在 Partner Center 手动完成；产品创建后拿到 Product ID，后续版本才能走工作流。

1. 在 [Partner Center](https://partner.microsoft.com/dashboard) 的 Microsoft Edge 程序下完成开发者注册并创建扩展产品。
2. 打开 **Publish API** 页面，启用 v1.1 体验，点击 **Create API credentials**。
3. 记下 **Client ID** 和 **API key**。API key 只在创建时显示一次；丢失后只能重新生成。
4. 在扩展概览页或地址栏 `microsoftedge/<Product ID>/packages` 中复制 **Product ID**（GUID）。

## 仓库 Secrets

| Secret | 内容 |
| --- | --- |
| `EDGE_API_KEY` | Partner Center 生成的 API key |
| `EDGE_CLIENT_ID` | 同一页面生成的 Client ID |
| `EDGE_PRODUCT_ID` | `pkfhjbingbjbnbgaddjphpapocegddbo`（本复刻版的商店产品 ID） |

本复刻版的 Edge 商店产品已存在：[Get cookies.txt LOCALLY (Multi-Site)](https://microsoftedge.microsoft.com/addons/detail/get-cookiestxt-locally-/pkfhjbingbjbnbgaddjphpapocegddbo)，仓库已配置上述三个 secret。`0.8.14` 已提交，认证在 Microsoft 侧进行。

## 发布步骤

1. 确认 `package.json`、`src/manifest.json`、`package-lock.json` 都是目标版本，且 `v<version>` tag 已指向当前 HEAD。
2. Actions → **Publish Edge add-on** → Run workflow，`version` 填目标版本，例如 `0.8.14`。
3. 工作流会：
   - 复用 `test.yml` 跑完整单测、Chrome E2E、Firefox E2E；
   - `npm run build:chrome` 生成 `dist/get-cookies.txt-locally_v<version>_chrome.zip`；
   - `POST /v1/products/<productID>/submissions/draft/package` 上传包；
   - 轮询 `/submissions/draft/package/operations/<id>` 直到 `Succeeded`；
   - `POST /v1/products/<productID>/submissions` 提交认证；
   - 轮询 `/submissions/operations/<id>` 直到 `Succeeded`。

工作流 success 只代表提交被接受，认证仍由 Microsoft 侧完成，和 AMO 一样不会立即上架。

## 约束与排错

- 版本号必须高于商店当前版本；重复版本会被拒绝。
- 上传包必须是 Chrome MV3 构建产物，扩展的商店截图、描述等元数据沿用 Partner Center 里的现有设置。
- `401/403`：API key 过期或 Client ID 不匹配，重新生成凭证并更新 secret。
- `404`：`EDGE_PRODUCT_ID` 不存在或不是该账号下的产品。
- `400` 且提示版本已存在：先提升版本号并重新打 tag。
- 上传成功但发布失败：草稿包已更新，可在 Partner Center 手动点击发布，或修复后重跑工作流的发布步骤。
