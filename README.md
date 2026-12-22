# 崇華班・每日讀經五分鐘打卡系統

以 React、Vite、Tailwind CSS 與 Firebase 建置的班級讀經打卡系統。班員可登記每日讀經與額外加分；管理員通過 Google 帳號與人工核准後，可依日期範圍、組別與姓名查詢歷史紀錄。建置產物為單一 `public/index.html`，亦可直接用 `file://` 開啟作為本機練習與驗收。

## 功能特色

### 班員打卡頁
- 選擇組別與班員姓名（名單內建於前端 `src/constants.js`）。
- 5 分鐘靜心讀經計時器，時間到播放引磬提示音。
- 填寫閱讀經典（可自由輸入或點選常用經典）與一句話心得（選填）。
- 每日打卡防重複送出；送出後即時寫入 Firestore。
- 額外加分任務：開口成全、渡眾、讀誦經典五分鐘、合唱團練唱五分鐘；任務內容與加分紀錄皆在前端，紀錄儲存在瀏覽器 localStorage，不向 Firestore 讀寫；可選擇登記日期（不可晚於今日），每日任務有限一次。
- 頁面顯示雲端連線狀態；`file://` 模式則以本機練習模式運作。

### 管理員專區
- 使用已驗證的 Google Gmail 帳號登入。
- 需由專案管理員在 Firestore 建立 `adminApprovals/{UID}` 人工核准；未核准時顯示登入 Gmail、UID 與管理員聯絡資訊。
- 「檢視」頁提供：
  - 日期範圍查詢：起始與結束日期預設皆為今日，另有「今日」、「本週至今」、「本月至今」與「重設為今日」。
  - 組別篩選：所有組別、第一組～第八組、馬來區、印尼區。
  - 姓名篩選：所有人或特定班員（含歷史班員）。
  - 按下「搜尋／重新搜尋」後才向 Firestore 伺服器讀取打卡紀錄；加分紀錄只讀取前端本機資料。
  - 查詢摘要（打卡筆數、參與人數、加分合計）與打卡／加分趨勢圖（超過 62 天改以逐月統計）。
  - 查詢範圍內的打卡紀錄列表，可刪除誤打紀錄。
  - 查詢範圍內的加分紀錄列表，可撤銷加分。
- 班員名單直接維護於前端 `src/constants.js` 的 `DEFAULT_ROSTER`，修改後需重新建置並部署。

## 技術棧
- React 19
- Vite 8（`vite-plugin-singlefile` 將 JS/CSS 內嵌為單一 HTML）
- Tailwind CSS 3
- Firebase Web SDK 13（Firestore、Authentication、Hosting）
- Tone.js 15（計時提示音）

## 專案結構

```text
.
├─ index.html                     # Vite HTML 入口樣板（只掛載 /src/main.jsx）
├─ src/                           # 所有前端原始碼
│  ├─ main.jsx                    # React 進入點
│  ├─ App.jsx                     # 頁面切換（班員打卡／管理員驗證／管理員檢視）
│  ├─ index.css                   # Tailwind 與全域樣式
│  ├─ constants.js                # APP_ID、組別、班員名單、經典、加分任務
│  ├─ pages/
│  │  ├─ CheckinPage.jsx          # 班員打卡頁
│  │  ├─ AdminGatePage.jsx        # 管理員登入與驗證狀態頁
│  │  └─ DashboardPage.jsx        # 管理員檢視頁外框
│  ├─ components/
│  │  ├─ Header.jsx / Footer.jsx / TimerCard.jsx / BonusPanel.jsx
│  │  ├─ DeleteModal.jsx / Toast.jsx
│  │  └─ dashboard/               # 管理員資料檢視、趨勢圖、紀錄列表
│  ├─ context/AppContext.jsx      # 全域狀態、Firestore/Auth 邏輯、查詢與所有操作
│  ├─ services/firebase.js        # Firebase 初始化、Hosting 設定與模擬器連線
│  └─ utils/                      # 日期、名單、加分、報表工具
├─ public/index.html              # 建置產物（Firebase Hosting 發佈目錄）
├─ firebase.json                  # Hosting 與 Firestore 規則設定
├─ firestore.rules                # Firestore 安全規則
├─ .firebaserc                    # 預設 Firebase 專案 learning-check-in-system
├─ update.cmd                     # 重新登入並部署 Hosting 與 Firestore 規則
├─ AcceptanceInspection.cmd       # 以預設瀏覽器開啟 public/index.html（file://）
├─ vite.config.js / tailwind.config.js / postcss.config.js
└─ package.json / package-lock.json
```

前端頁面與元件均集中於 `src/`；根目錄 `index.html` 僅為 Vite 所需的入口樣板，`public/index.html` 為建置產物，請勿手動編輯。本專案以 Node.js／npm 維護，不需要 Python。

## 安裝與開發

需求：Node.js（建議 20 以上）與 npm。

```powershell
npm install
npm run dev
```

可用指令：

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 啟動 Vite 開發伺服器 |
| `npm run build` | 建置單一檔案 `public/index.html` |
| `npm run preview` | 預覽建置結果 |

> 正式 Firebase 設定由 Firebase Hosting 的 `/__/firebase/init.json` 提供，因此 `npm run dev` 直接連線時需改用下方模擬器模式，或建置後部署至 Firebase Hosting 測試。

### 本機 Firebase Emulator 模式
`src/services/firebase.js` 支援以環境變數切換至本機模擬器：

- `VITE_USE_FIREBASE_EMULATOR=1`：使用示範專案 `demo-chonghua-local`，連線 Auth `127.0.0.1:9199`、Firestore `127.0.0.1:9080`。
- `VITE_LOCAL_PREVIEW=1`：將班員名單換成「測試班員」名單，適合本機示範。

PowerShell 範例：

```powershell
$env:VITE_USE_FIREBASE_EMULATOR = '1'
npm run dev
```

使用模擬器時，請先啟動 Firebase Auth／Firestore Emulator（連接埠需對應 9199／9080），並自行準備測試用的打卡與 `adminApprovals/{UID}` 資料；班員名單與加分紀錄皆來自前端。

## 建置與離線驗收

```powershell
npm run build
```

建置完成後只會產生 `public/index.html`（JS 與 CSS 已內嵌，沒有外部 assets 資料夾）。

- 直接雙擊 `public/index.html`，或執行 `AcceptanceInspection.cmd`，即可用 `file://` 開啟。
- `file://` 模式不會連線 Firebase，不提供管理員登入；打卡操作僅存在當次瀏覽階段，重新整理即重設，加分紀錄則儲存在瀏覽器 localStorage，適合驗收版面與流程。
- 正式網站請使用 Firebase Hosting 網址，勿以 `file://` 取代。

## Firebase 設定與部署

### 服務需求
1. Firebase 專案：`learning-check-in-system`
2. 啟用 Firebase Authentication 的 Google 登入提供者，並把正式 Hosting 網域加入授權網域。
3. 建立 Firestore 資料庫，規則由 `firestore.rules` 部署。
4. Hosting 發佈目錄為 `public`。

### 管理員人工核准
1. 管理員候選人以 Gmail 經 Google 登入，頁面會顯示 Gmail 與 UID。
2. 專案管理員在 Firebase Console 建立文件：
   - 路徑：`adminApprovals/{UID}`
   - 欄位：
     - `approved`：布林值 `true`
     - `email`：與登入 Gmail 相同的字串
3. 重新整理或重新登入後，管理員即可進入檢視頁。安全規則不允許使用者自行建立或列出核准文件。

### Firestore 資料路徑
- 打卡紀錄：`artifacts/chonghua-class-default/public/data/checkins/{checkinId}`
- 管理員核准：`adminApprovals/{uid}`

班員名單內建於前端 `src/constants.js`；加分任務內容定義於 `src/constants.js` 的 `BONUS_TASKS`，加分紀錄儲存於瀏覽器 localStorage，不存放於 Firestore。

`firestore.rules` 限制公開端只能以有界查詢讀取打卡紀錄及新增合法格式的打卡資料；刪除打卡等管理操作僅限已核准的 Gmail 管理員。

### 部署正式網站
先確認已安裝 Firebase CLI 並登入，以及已執行 `npm run build`：

```powershell
.\update.cmd
```

`update.cmd` 會依序：
1. `firebase login --reauth`
2. 以 `--dry-run` 檢查 `firestore:rules`
3. 部署 `hosting` 與 `firestore:rules` 至專案 `learning-check-in-system`

也可直接執行：

```powershell
firebase deploy --only hosting,firestore:rules --project learning-check-in-system
```
