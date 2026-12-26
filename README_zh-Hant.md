# gassan

[English](./README.md) · [日本語](./README_ja.md) · [简体中文](./README_zh.md) · **繁體中文** · [한국어](./README_ko.md) · [ไทย](./README_th.md)

以原生 `<dialog>` 為基礎、為 SaaS 打造的 React UI 函式庫。

從 modal、表單元件、UI 元件、快顯通知、命令面板，到登入、錯誤、價格頁面，以及內含設定、成員、帳單的應用程式外框，每一樣都只要放一個元件。
焦點陷阱、Esc、讓背景變成 inert、top layer，**這裡一行都沒有實作**。全部交給瀏覽器。
日文、中文、韓文的換行與無障礙，都寫進了規格，並以測試驗證。

- **Modal** — 五種類型。啟用閘門（不用 `disabled`，做出「讀到最後」或「勾選之後」才能按的按鈕）。始終保持無障礙名稱（accessible name）完整的標題截斷。8 種 `CloseReason`（拒絕關閉時一定會回傳原因）。依停駐點停靠的底部面板。不再寫死 60% 的黑色、依意圖區分的四個遮罩層（scrim）token
- **表單元件** — 文字、密碼、搜尋、數字、驗證碼、核取方塊、單選按鈕、分段控制、評分、開關、標籤組（chips）、滑桿、下拉選單、組合框、具備日本國定假日與期間選擇的月曆、時間選擇、標籤、密碼強度、檔案。內部維持原生元素，只重新繪製外框與記號，顏色跟隨主題的強調色。清單與月曆顯示在 top layer，所以不會被 modal 裁切。`Field` 也可以把標籤放進輸入框裡，聚焦或輸入後縮小並移到左上角（`labelPlacement="floating"`）
- **UI 元件** — 按鈕、徽章、頭像、進度、骨架屏、卡片、數值摘要、空狀態、名稱與值的清單、時間軸、通知橫幅、頁籤、摺疊面板、工具提示、彈出框、選單、麵包屑、分頁、步驟條、頁面標題列、資料表格（排序、選取列、批次操作）、命令面板（⌘K）
- **快顯通知** — 以計時條顯示訊息消失前的剩餘時間。指標停在上方或焦點位於其中時會暫停，滑動或手動都能關閉
- **頁面範本** — 登入、建立帳號、兩步驟驗證、重設密碼、驗證電子郵件、登出、IANA 登記的全部 40 個 4xx / 5xx 與離線時的錯誤、維護、條款與隱私權政策、常見問題、價格、聯絡我們、更新紀錄。以及應用程式外框，和其中的設定、成員、方案與帳單、初始設定、接受邀請頁面
- **日文、中文、韓文的換行** — 無論是按鈕、標題、表格儲存格還是圖表摘要，文字都不會在詞的中間斷開。日文在文節邊界斷行（是「プロフィールを｜編集」，絕不會是「プロフィールを編｜集」），中文在詞的邊界，韓文只在空格處。泰文和英文交給瀏覽器處理，因為瀏覽器原本就能正確斷行
- **動態效果與主題** — 可從 4 個等級的動態效果中選擇（始終遵從「減少動態效果」的設定）。淺色與深色，以及任意主色。無論選哪個顏色，文字與填色都會經過推算，以符合 WCAG 的對比度要求

**文件網站：<https://hiroki-abe-58.github.io/gassan/#/zh-Hant>**
— 以類似 Material Design 3 指南的形式，整理了設計理念（modal 存在的理由、四層模型、五種類型、無障礙）、樣式（遮罩層、色彩與對比、主題、尺寸、換行、動態效果）、
每個元件與表單元件可實際操作的示範與 API、頁面範本，以及 393 項行為的規格。
網站提供 [English](https://hiroki-abe-58.github.io/gassan/#/en)、[日本語](https://hiroki-abe-58.github.io/gassan/)、[简体中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hans)、繁體中文、[한국어](https://hiroki-abe-58.github.io/gassan/#/ko) 與 [ไทย](https://hiroki-abe-58.github.io/gassan/#/th) 版本（用頂端列的地球圖示按鈕切換）。
網站可切換淺色 / 深色主題與主色；無論選哪個顏色，文字與填色都會經過推算，以符合 WCAG 的對比度要求。
網站上所有的表格、數量與 API 說明，都是在建置時從規格書與型別定義自動產生，沒有任何手寫的數字。

完整的設計寫在 [`modal.skill.md`](./modal.skill.md)（393 項行為表、決策矩陣、品質評分準則）。
用 AI 助理寫程式時，請把這個檔案放進上下文（context）。

| 文件 | 內容 |
|---|---|
| [`docs/traceability.md`](./docs/traceability.md) | `modal.skill.md` 的 393 項行為分別由哪些測試、哪些 CSS 滿足的對照表。由 `npm run check:trace` 自動驗證 |
| [`docs/requirements-audit.md`](./docs/requirements-audit.md) | 將原始需求逐項拆解，每項一列，標示已實作 / 透過組合達成 / 列入路線圖 |
| [`docs/control-recipes.md`](./docs/control-recipes.md) | 在 modal 中放入 gassan 表單元件的最小範例，以及從其他函式庫包裝 gassan 沒有的元件時的注意事項 |
| [`docs/library-landscape.md`](./docs/library-landscape.md) | 原生 `<dialog>`、Base UI、React Aria、Radix 的比較（截至 2026-09-29，僅引用第一手資料） |

規格書（`modal.skill.md`）與 `docs/` 中的檔案以日文撰寫。
文件網站的說明文字已翻譯成全部六種語言；引自規格書的段落（行為的名稱與摘要、實作備註、API 說明）則保留日文原文。

---

## 安裝

已在 npm 上發布為 [`@genelab/gassan`](https://www.npmjs.com/package/@genelab/gassan)。

```bash
npm install @genelab/gassan
```

```tsx
import { Modal } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
```

peer dependency 為 React 18.2 以上（19 也能用）。bundle 已帶有 `"use client"`，可以直接從 Next.js App Router import。

內建字串（螢幕閱讀器的朗讀內容、按鈕標籤）預設為日文。
要改成英文，請用 `<GassanProvider labels={englishLabels}>` 包住整個應用程式；兩者都由套件匯出。
其他語言則把自己的字串傳給 `labels`（只指定部分項目也可以）。文件網站的中文、韓文、泰文字串
（[`site/i18n/<lang>/`](https://github.com/hiroki-abe-58/gassan/tree/main/site/i18n) 底下的 `gassan.ts`）可以拿來當作起點。
月曆的月份名稱、星期與檔案大小，由 `labels.locale`（BCP 47，預設為 `ja-JP`）透過 `Intl` 產生。

---

## 最小範例

```tsx
function Example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>開啟</button>

      <Modal.Root kind="form" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Controls end={<Modal.Close />} />
          <Modal.Title>編輯個人資料</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Modal.Field label="顯示名稱" required>
            {(control) => <Modal.Input {...control} />}
          </Modal.Field>
        </Modal.Body>

        <Modal.Footer>
          <Modal.Button variant="tertiary" closeOnClick="close-button">取消</Modal.Button>
          <Modal.Button variant="primary" onAction={save}>儲存</Modal.Button>
        </Modal.Footer>
      </Modal.Root>
    </>
  );
}
```

**請讓 modal 始終保持掛載。** 不要寫成 `{open && <Modal.Root .../>}`。
改成條件式掛載的話，關閉動畫從根本上就畫不出來。

---

## 頁面範本

在應用程式的根部放一個 `SiteProvider`（產品名稱、標誌、各個連結目的地、路由器的連結元件），每個頁面只要放一個元件。
範本的外觀在 `templates.css` 中，請在 `styles.css` 之後載入。

```tsx
import { SiteProvider, SignInPage } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
import '@genelab/gassan/templates.css';

export function SignIn() {
  return (
    <SiteProvider name="Atlas" links={{ home: '/', signUp: '/signup', forgotPassword: '/forgot' }}>
      <SignInPage
        onSubmit={async ({ email, password }) => {
          const ok = await signIn(email, password);
          // 失敗時顯示預設的訊息（不透露是哪一項錯誤）
          if (!ok) return { error: true };
        }}
      />
    </SiteProvider>
  );
}
```

登入之後，由 `AppShell` 提供左側的導覽列、頂端列，以及窄螢幕時的導覽面板，其中的內容則以 `SettingsPage`、`MembersPage`、`BillingPage`、`OnboardingPage`、`InviteAcceptPage`、`ChatPage`、`AssistantPage`、`MailboxPage`、`ApiKeysPage`、`AuditLogPage`、`NotificationSettingsPage`、`ResourceListPage`、`ResourceDetailPage`、`ResourceFormPage`、`DashboardPage`、`FileManagerPage`、`ImportPage` 填入。
只需傳入資料與處理函式。處理函式回傳 `{ error }` 時會朗讀這段訊息，也不會重複送出。
日期與時間依 `SiteProvider` 的 `timeZone` 繪製。沒有指定時依瀏覽者所在的時區繪製，在 hydration 完成之前以 UTC 繪製，因此伺服器端與瀏覽器的文字不會不一致。

---

## 五種類型

選定 `kind`，遮罩層、關閉方式與擺放位置的預設值就隨之決定。如果一個 modal 同時符合多種類型，它其實是應該拆開的兩個 modal。

| kind | 用途 | 遮罩層 | Esc | 點擊背景 |
|---|---|---|:-:|:-:|
| `confirm` | 確認無法復原的操作 | default | ○ | ○ |
| `form` | 輸入 | default | ○ | **×** |
| `view` | 檢視、放大 | default | ○ | ○ |
| `consent` | 同意、必須確認的事項 | strong | **×** | **×** |
| `flow` | 多個步驟 | default | ○ | **×** |

即使設定為不可關閉，也不會默默忽略關閉的操作。面板會晃動，並朗讀原因。

---

## 啟用閘門

這是 gassan 與其他函式庫差異最大的地方。

```tsx
<Modal.Body readGate="read">
  {/* 很長的服務條款 */}
  <Modal.Consent gate="terms">我同意上述條款</Modal.Consent>
  <Modal.GateStatus />
</Modal.Body>

<Modal.Footer>
  <Modal.Button variant="primary" gate>同意並繼續</Modal.Button>
</Modal.Footer>
```

**不使用 `disabled`。** 按鈕改用 `aria-disabled`。
`disabled` 的按鈕無法取得焦點，使用者也就失去了唯一能查明「為什麼按不下去」的途徑。
按下按鈕時，gassan 會朗讀原因，並把焦點移到使用者卡住的地方。

**「已讀到最後」以邏輯 OR 判定。**

1. 內容末端的哨兵元素（sentinel）進入可視範圍（滑鼠、觸控）
2. 焦點到達內容結尾的標記（鍵盤、螢幕閱讀器）
3. 內容本來就不需要捲動

若只看捲動位置來判定，就會把用虛擬游標閱讀的人擋在門外：他們不會觸發 scroll 事件，按鈕永遠按不下去。

其他任何條件都可以用 `Modal.Gate` 註冊。

```tsx
<Modal.Gate
  name="min-3"
  satisfied={selected.length >= 3}
  reason="請至少選擇三項"
  focus={() => listRef.current?.focus()}
/>
```

**在註冊完成之前，閘門保持關閉。**

閘門是在子元件的 effect 中註冊的。effect 不會在伺服器端執行，在用戶端的首次渲染時也還沒執行。
這段期間註冊表是空的，但這代表的是「還不知道」，而不是「沒有條件」。
帶有 `gate` 的按鈕，即使在伺服器端輸出的標記中也是 `aria-disabled="true"`，
掛載後才切換為實際的條件。如果一個閘門都沒有，就在那時變成可以按。

| 寫法 | 註冊前 | 意義 |
|---|---|---|
| `gate` / `gate={true}` | 關閉 | 要檢查的條件集合尚未確定 |
| `gate={['terms']}` | 關閉 | 未註冊的名稱視為未滿足 |
| `gate={[]}` | 開啟 | 已確定沒有任何條件，無需等待 |

伺服器端的標記與用戶端的首次渲染一致，因此不會發生 hydration mismatch。
原因文字可以用 `GassanProvider` 的 `unresolvedReason` 替換。

---

## 換行（日文、中文、韓文）

交給瀏覽器處理時，日文可以在任意兩個字元之間換行，於是窄按鈕會顯示成「プロフィールを編｜集」。
中文（「编辑个人资｜料」）和韓文（「프로필 편｜집」）也同樣會在詞的中間斷開。
gassan 絕不在詞的中間換行——標題、說明、按鈕、欄位標籤、表格儲存格、圖表摘要，以及元件繪製文字的所有地方都一樣。

| 語言 | 交給瀏覽器 | gassan |
|---|---|---|
| 日文 | 可在任意兩個字元之間斷開 | 只在文節邊界斷行：「プロフィールを｜編集」 |
| 中文（簡體、繁體） | 在詞的中間斷開：「编辑个人资｜料」 | 只在詞的邊界斷行：「编辑个人｜资料」 |
| 韓文 | 在詞的中間斷開：「프로필 편｜집」 | 只在空格處斷行：「프로필｜편집」 |
| 泰文、寮文、高棉文、緬甸文 | 用字典找出詞的邊界（本來就正確） | 不介入 |
| 英文及其他以空格分詞的語言 | 在空格處斷行（本來就正確） | 不介入 |

這些規則是逐一語言在 Chrome 中把文字放進窄框、實際量測換行位置後決定的。
刻意不碰泰文等語言，是因為對它們套用 `word-break: keep-all` 會壓掉瀏覽器自己依字典找出的斷點，反而在詞的中間斷開。

```tsx
// gassan 的元件內部預設已啟用。自己的 UI 請使用 Phrase
const edit = (
  <button type="button">
    <Phrase>プロフィールを編集</Phrase>
  </button>
);

// 把換行交還給瀏覽器（預設為 'phrase'）
const plain = <GassanProvider lineBreak="browser">{edit}</GassanProvider>;
```

- 語言由字串中的字元決定：含假名就是日文，含韓文字母就是韓文，兩者皆無但含漢字則是中文。沒有加 `lang` 屬性也不影響結果。
- 邊界由 `Intl.Segmenter` 加上字元類別規則決定（不新增相依套件），並以 `<wbr aria-hidden="true">` 標記。文字套用 `word-break: keep-all`，比容器還長的文節仍會換行，不會溢出。韓文不需要標記：光靠 `keep-all` 就只會在空格處斷行。
- 不會在文字中加入任何字元，因此無障礙名稱、複製的文字和搜尋都不受影響。在 Chrome 中，單純的 `<wbr>` 會讓無障礙名稱多出空格；`aria-hidden` 可以避免這個問題。
- 伺服器端與用戶端產生相同的標記。

---

## 元件

| 名稱 | 職責 |
|---|---|
| `Modal.Root` | 第 1–3 層：`<dialog>` / 遮罩層 / 面板 / live region |
| `Modal.Header` `Modal.Controls` | 標頭及其三個插槽（1fr auto 1fr） |
| `Modal.Back` `Modal.Close` `Modal.Indicator` | 返回 / 關閉 / 目前步驟 |
| `Modal.Title` `Modal.Description` | 名稱與說明（自動關聯到 aria） |
| `Modal.Body` `Modal.Section` | 唯一的捲動區域及其子區段 |
| `Modal.Footer` `Modal.Button` | 按鈕層級、閘門、防止重複送出 |
| `Modal.Gate` `Modal.Consent` `Modal.GateStatus` | 啟用閘門 |
| `Modal.Media` `Modal.Gallery` | 圖片、影片、音訊、輪播 |
| `Modal.Field` `Modal.Fieldset` | 為單一欄位與選項群組關聯名稱、說明文字與錯誤 |
| `Modal.Input` `Modal.PasswordInput` `Modal.SearchInput` `Modal.Textarea` `Modal.NumberField` `Modal.CodeInput` | 文字輸入 |
| `Modal.Checkbox` `Modal.CheckboxGroup` `Modal.RadioGroup` `Modal.Segmented` `Modal.Rating` `Modal.Switch` `Modal.Chips` | 選項 |
| `Modal.Slider` `Modal.RangeSlider` | 滑桿（把手與填色使用主題的顏色） |
| `Modal.Select` `Modal.Combobox` `Modal.DatePicker` | 將清單與月曆顯示在 top layer 的元件 |
| `Modal.FileDrop` | 檔案的放置區（拖放時也套用 `accept`） |
| `Modal.Table` `Modal.Alert` | 可橫向捲動的表格、送出結果的摘要 |
| `Modal.Chart` | 用於你帶來的圖表（任何函式庫，或自己寫的 SVG、canvas）的容器。關聯名稱（`label`）與趨勢的替代文字（`summary`），並以 `<details>` 呈現原始資料 |
| `Modal.Handle` | 底部面板（sheet）的拖曳把手。有停駐點（detent）時是 `role="slider"` 的控制項；沒有時只是裝飾性的抓取區域 |
| `ModalHost` `useModals` | 命令式 API（`await confirm()`） |
| `Modal.Calendar` `Modal.RangeCalendar` `Modal.DateRangePicker` `Modal.TimePicker` `Modal.ColorPicker` | 具備日本國定假日與期間選擇的月曆，以及依主題繪製的時間選擇與顏色選擇 |
| `Modal.TagInput` `Modal.PasswordStrength` | 標籤（支援貼上與輸入法）與新密碼的強度 |
| `Modal.NativeSelect` `Modal.EmailInput` `AddressFields` `NameFields` `BirthDateInput` `BankAccountFields` | 日本表單輸入。在接收端統一全形與半形、連字號與假名（`Input` 的 `normalize` 以及 `toHalfWidth` 等函式），依郵遞區號填入地址，依輸入法轉換前的讀音填入注音假名。支援瀏覽器自動填入的原生 select、電子郵件網域拼錯時的建議、附日本年號的出生日期，以及把郵儲銀行的記號與號碼換算為轉帳資訊的銀行帳戶 |
| `Modal.MultiSelect` `Modal.DateTimePicker` `InlineEdit` `PaymentCardFields` | 第二批輸入元件。把已選項目以標籤排列、選取後不關閉清單的多選下拉；把日期與時間合成一個值（`YYYY-MM-DDTHH:mm`）的欄位；以文字顯示值、按下後就地變成欄位的編輯（Enter 儲存、Esc 取消，儲存失敗時保留已輸入的文字）；以及分隔卡號、辨識卡片品牌、支援瀏覽器付款卡自動填入的付款卡欄位（不會送往任何地方；`isCardNumber` 等函式也可用於伺服器端驗證） |
| `RichTextEditor` `RichTextContent` `sanitizeRichText` | 富文字。可以用粗體、標題、項目符號清單、引用、程式碼與連結來書寫的欄位，值是只含固定元素的 HTML。貼上的 HTML 會先經過淨化再放入，復原由欄位自己記錄。`RichTextContent` 不直接注入已儲存的 HTML，而是把它繪製成 React 元素；`sanitizeRichText` 不使用 DOM，所以伺服器也能在儲存前做同樣的檢查 |
| `VideoPlayer` `AudioPlayer` | 影片與音訊播放器。不使用瀏覽器內建的 controls：播放、播放位置、靜音、音量、播放速度、字幕和全螢幕都用 gassan 的按鈕、滑桿和選單來繪製，名稱與按鍵（`k` / 空白鍵、方向鍵、`m`、`f`，只在焦點位於播放器內時有效）在任何瀏覽器和語言下都相同。控制列一律顯示在畫面下方，不會疊在畫面上再隱藏。播放位置的滑桿會用文字讀出位置（「1 分 23 秒，共 4 分 56 秒」）。不提供自動播放和循環播放 |
| `ImageZoom` `ImageViewer` `ImageCompare` | 可放大的圖片、圖片檢視器與前後比較。放大只改變圖片的大小，移動則交給瀏覽器的捲動（手指、滾輪、按鍵、捲軸都照常有效）。可以用按鈕、`+` / `-` / `0`、Ctrl（⌘）加滾輪、雙指捏合、按兩下來放大，不論哪一種，指標下方的圖片都不會移動。檢視器是佔滿整個視窗的模態視窗，用「上一項」「下一項」、方向鍵或手指滑動來切換；只載入目前這一張與相鄰的兩張，開啟之前不會載入任何圖片。前後比較的分隔線是疊在圖片上的滑桿，會用文字讀出位置（「前 40%，後 60%」） |
| `Price` `RatingStars` `ProductCard` `ProductGrid` `RadioCards` | 用在銷售畫面的元件。價格（折扣不只靠刪除線，也會用「現在價格」「原價」的文字來傳達）、評分的星星（朗讀為一句話）、商品卡片與其排列（把名稱連結的可點按範圍擴大到整張卡片，連結仍然只有一個）、卡片樣式的選項（仍然是 radio，可以帶說明、價格與色塊） |
| `toast` `ToastHost` | 附剩餘時間計時條的快顯通知 |
| `Button` `ButtonLink` `IconButton` `CopyButton` `Badge` `Avatar` `AvatarGroup` `Kbd` `Divider` | 在頁面上（modal 之外）使用的按鈕與記號 |
| `Card` `Stat` `EmptyState` `DescriptionList` `Timeline` `Progress` `Spinner` `Skeleton` `Banner` | 容器、數值、進度與通知 |
| `Tabs` `Accordion` `Tooltip` `Popover` `Menu` `ContextMenu` `Breadcrumbs` `Pagination` `Steps` | 導覽類元件，以及顯示在觸發元素旁或按右鍵位置的元件 |
| `PageHeader` `DataTable` `CommandPalette` | 頁面標題列、資料表格（排序、選取列、批次操作）、命令面板（⌘K） |
| `LineChart` `BarChart` `DonutChart` `Sparkline` `BarList` `Gauge` | 不依賴其他函式庫、以 SVG 與 HTML 繪製的圖表。可以用鍵盤逐一瀏覽資料點並朗讀數值，原始資料可展開為表格，顏色跟隨主題 |
| `ScatterChart` `RadarChart` `Heatmap` `WaterfallChart` `ParetoChart` `FunnelChart` `FishboneDiagram` `GanttChart` | 分析用的圖表：散佈圖與泡泡圖、雷達圖、熱力圖（可用方向鍵逐格瀏覽的表格）、瀑布圖、柏拉圖、漏斗圖、魚骨圖（因果圖）與甘特圖（標出週末、假日與今天）。每個圖都有名稱與說明，並會朗讀數值 |
| `Carousel` | 可以用手指滑動，也可以用上一項、下一項與圓點切換的輪播。自動播放時把停止按鈕放在最前面，指標或焦點停留時暫停 |
| `ChatThread` `ChatComposer` `TypingIndicator` `ChatSuggestions` | 人與人之間的聊天以及與 AI 的對話。往上閱讀時不移動位置，輸入法組字中的 Enter 不會傳送，邊生成邊顯示的回答在寫完後才朗讀 |
| `Tour` | 逐一指出畫面上的元件、依序介紹用法的功能導覽。在遮罩上開一個洞露出目標，把面板放在目標旁邊，每換一步都會朗讀。建立在互動視窗之上，所以開啟期間頁面會停止回應，焦點只在導覽內部循環 |
| `QrCode` | 把字串（URL、驗證器應用程式的設定、票券的編號等）當場產生 QR 碼圖片。沒有相依套件，內容不會傳送到外部服務。支援版本 1〜40、4 個錯誤修正等級。不論是深色模式還是強制色彩模式，顏色都維持白底黑色（反色的 QR 碼，有些掃描器讀不出來）。`qrMatrix` 會傳回深色模組的陣列（想自己畫到 canvas 或 PDF 時使用） |
| `Barcode` | 把編號或字串當場轉成一維條碼的圖片（SVG）（商品條碼 EAN / JAN、訂單編號、會員證、票券）。沒有相依套件。支援 EAN-13、EAN-8（JAN）與 Code 128。EAN 會補上或驗證檢查碼。Code 128 會把連續的數字壓縮，讓條碼變短。在線條下方以文字顯示相同的內容。顏色維持白底黑色（不論是深色模式還是強制色彩模式）。`barcodeBars` 會傳回線條的排列（想自己繪製或確認值時使用） |
| `DiffView` | 逐行顯示兩個字串的差異（確認條款或設定的變更、文件的變更紀錄、稽核紀錄的變更前後）。沒有相依套件。新增的行和刪除的行，以底色、符號（+ / −）和朗讀的文字來表示，行內有變更的詞也會塗上較深的顏色。離變更較遠的行會省略，可以用按鈕全部顯示。`diffLines` 會傳回行的陣列（想自己繪製時使用） |
| `SignaturePad` | 在框內用手指、筆或滑鼠描畫來簽名的欄位（電子合約、簽收的簽名、同意）。沒有相依套件。值是以相對於框的比例保存的筆畫陣列，不受畫面大小影響。用鍵盤也能書寫（方向鍵與 Space）。可以一次退回 1 條筆畫，也可以全部清除。`signatureSvg` 會把筆畫轉成 1 張 SVG 的字串（在伺服器上也能執行） |
| `Countdown` | 每秒計算一次距離結束時刻的剩餘時間（特賣的結束、預約時段的保留、重新傳送之前的等待時間）。每個單位一格，或是可以放在句子之中的時鐘形式（9:59）。格子的數量即使剩餘時間減少也不會改變。不會每秒朗讀，只通知關鍵時間點（剩餘 10 分鐘、1 分鐘等）與結束。變成 0 時會呼叫 `onComplete`。在伺服器端也能繪製，hydration 不會出現差異 |
| `SeatMap` | 把電影院、表演廳或交通工具的座位，依照實際的排列顯示出來讓人選擇（走道、已售出的座位、票價的分區、可選數量的上限）。以方向鍵移到相鄰的座位，以 Space 選取。分區不只依賴顏色，也會以文字與朗讀呈現。較寬的座位表可橫向捲動 |
| `Poll` | 顯示問題和選項，投票後同一個容器會換成結果（單選或複選、已結束的投票）。投票之前不顯示結果。每項結果以文字寫出名稱、票數和百分比，長條畫在文字下方。自己投的選項不只依賴顏色，也會以標記與朗讀呈現 |
| `TransferList` | 從大量項目中選出幾項，移到已選的一側。兩個清單加上中間的按鈕（權限、表格中顯示的欄位、發送對象）。每個清單只佔一個 Tab 停駐點，按 Space 勾選，按 Enter 或按鈕移動。無法移動的項目留在原來的一側，值的順序與 `items` 一致 |
| `Cascader` | 沿著層級（大分類 → 中分類 → 小分類）逐層選擇，最後選定一個末端選項。各層級以欄排開。焦點始終留在按鈕上，↑ ↓ 在欄內移動，→ ← 進入與返回層級。值是從根開始的 `value` 陣列，只有末端選項可以選定 |
| `CodeBlock` `TreeView` `NotificationCenter` `Checklist` | 附複製按鈕的程式碼區塊、可用方向鍵與輸入字元移動的樹狀檢視、從鈴鐺開啟的通知清單，以及完成一步後把焦點移到下一步的入門清單 |
| `ScrollArea` `PageScrollbar` | 自行繪製的捲軸，在各瀏覽器與作業系統中外觀一致（捲動本身仍交給瀏覽器）。互動視窗內文、清單、聊天、表格等元件內部的捲動也使用同樣的捲軸 |
| `Toolbar` `SplitPane` `BottomNav` `VirtualList` | 應用程式畫面的基礎：以方向鍵移動的工具列，可拖曳分隔線、用鍵盤調整或收合的分割窗格，手機上的底部導覽，以及無論有幾千筆都只繪製可見列的清單 |
| `SortableList` `KanbanBoard` | 由使用者決定順序的畫面：可透過拖曳把手、把手的選單或 Alt + 方向鍵調整順序的清單，以及在各欄之間移動卡片的看板。每次移動後都會朗讀新的位置 |
| `Scheduler` | 把行程排在日期與時間上的畫面：可切換月、週、日、清單 4 種檢視。行程可透過拖曳、拖曳下緣調整長度，或 Alt + 方向鍵移動；可選取空檔時段，每次移動後都會朗讀新的日期與時間 |
| `FileBrowser` `UploadList` | 與檔案有關的畫面：把同一批檔案與資料夾以表格或格狀顯示的檔案清單（資料夾排在前面；點選名稱即可開啟，可選取，每個項目都有操作選單；只在拖曳檔案期間疊加顯示放置區），以及上傳中的檔案清單（朗讀整體進度的摘要，顯示每個檔案的進度列，取消、重試、移除按鈕的名稱中帶有檔名） |
| `parseCsv` `toCsv` `decodeCsv` `readCsvFile` | CSV 的讀寫。讀取時能處理引號內的分隔符號與換行，並自動辨識分隔符號（逗號、Tab、分號）與字元編碼（UTF-8、Shift_JIS、UTF-16）；寫出時加上 BOM 與 CRLF，並防止看起來像公式的儲存格被試算表軟體當成公式執行 |
| `ChatWidget` | 網站右下角的聊天機器人。從圓形浮動按鈕開啟非強制回應的小視窗，可展開為右側面板；在手機寬度下會變成全螢幕的底部面板 |
| `SiteProvider` `SignInPage` `SignUpPage` `TwoFactorPage` `ForgotPasswordPage` `ResetPasswordPage` `VerifyEmailPage` `SignOutPage` | 登入與帳號相關的頁面（`templates.css`） |
| `AuthDialog` `EmailFirstPage` `MagicLinkPage` `PhoneSignInPage` `QuickSignUpPage` `RegistrationWizardPage` `PasskeyPromptPage` `AccountChooserPage` `ReauthDialog` `GuestAccountCard` | 登入與註冊入口的多種形式：從頁首開啟的對話框、先詢問電子郵件的登入、免密碼的電子郵件連結與簡訊驗證碼、只填電子郵件的暫時註冊與邊填邊儲存的分步正式註冊、密碼金鑰、帳號選擇、重新驗證與登入逾時、訪客購買後建立帳號 |
| `RegistrationPresetPage` `REGISTRATION_PRESETS` `OccupationField` `PurposeField` `PepsField` `TaxResidencyField` `UsPersonField` `DeclarationField` `MyNumberField` `CompanyFields` `IdentityMethodField` `GuardianFields` `MarketingConsentField` | 依產業的正式註冊。在只填電子郵件的暫時註冊之後，依 15 個產業（銀行、證券、加密資產、匯款、信用卡、網購、酒類、企業服務、收購、線上看診、交友配對、求職、租屋、票券、手機）組織日本法律在交易前要求的步驟與欄位，並以法律依據說明為何詢問。未成年人的法定代理人同意、年齡下限與身分驗證方式（隨施行日期切換）也依產業設定。為 2026 年 10 月時的參考，並非法律意見 |
| `OrderReviewPage` `CookieConsent` `ExternalTransmissionList` `CancelSubscriptionPage` | 購買與同意：日本《特定商業交易法》第 12 條之 6 要求的訂單最終確認頁面（每個須顯示的事項各占一個帶標題的小節）；Cookie 與外部傳送的同意橫幅，「全部允許」與「僅允許必要項目」分量相同，並可在視窗中依類別選擇；《電氣通信事業法》第 27 條之 12 要求公布的傳送對象清單；以及依原因、挽留方案（僅一次）、確認的順序進行、始終不隱藏出口的解約流程。為 2026 年 10 月時的參考，並非法律意見 |
| `ProductListPage` `ProductDetailPage` | 商品清單與商品詳細資料。清單依序是篩選（寬度不足時放在由「篩選」按鈕開啟的面板裡）、筆數、排序、商品的排列與分頁。詳細資料包含圖片（點按即開啟檢視器）、選項、數量、庫存、加入購物車、商品說明、規格、評價與相關商品。商品資料、篩選與排序的計算、購物車都留給使用端自行處理 |
| `CartPage` `CheckoutPage` `OrderDetailPage` | 購買用的頁面。購物車包含商品清單（數量、刪除）、金額、優惠券與前往結帳的按鈕。結帳頁在同一頁詢問聯絡方式、收件地址（可由郵遞區號查詢，也可從已儲存的地址中選擇）、配送方式與付款方式，持續顯示訂單內容，接著進入最終確認（`OrderReviewPage`）。訂單詳細資料以與最終確認相同的形式顯示訂單編號、狀態、配送進度（步驟與貨態追蹤）、商品與金額。購物車的內容、運費與折扣的計算、付款（頁面不接收卡號）、訂單的儲存都留給使用端自行處理 |
| `TimeSlots` `BookingPage` `BookingDetailPage` `toICalendar` | 預約用的元件與頁面。時段是從固定的時間選項中選一個的 radio 群組（值為 24 小時制的 `HH:mm`，顯示方式依語言的慣例；已額滿的時段不移除，保留為不可選）。預約頁在同一頁詢問服務項目、服務人員、日期（行事曆）、時間（時段）與顧客資料，並持續顯示預約內容。每次變更都會通知，由使用端重新傳入當天的時段。預約詳細資料顯示預約編號、狀態、日期與時間（附上時區名稱）、地點、變更與取消的規定，並可取得行事曆檔案（.ics）。`toICalendar` 會回傳其內容（RFC 5545）。可預約的時段、預約的儲存、確認信、付款都留給使用端自行處理 |
| `TableOfContents` `ArticleCard` `ArticleGrid` `ArticleListPage` `ArticlePage` `DocsPage` `richTextOutline` | 閱讀用的元件與頁面。目錄是把通往頁面內各標題的連結排在一起的導覽，以 `aria-current="location"` 標示目前閱讀的章節，按下連結後會把焦點移到標題（內文在容器中捲動時也會追蹤）。文章卡片把圖片、分類、標題、摘要、作者、發布日期與閱讀時間整合在一張卡片中，並把標題連結的可點按範圍擴大到整張卡片。文章清單顯示分類導覽、置頂的 1 篇、卡片的排列與分頁。文章在易讀行長的內文之外，附上目錄、標籤、作者介紹、上一篇與下一篇文章、相關文章。文件並排顯示側邊導覽、內文與目錄，依導覽的順序產生麵包屑與上一頁、下一頁，容器較窄時把導覽收進側邊面板。`richTextOutline` 會從富文字的內文取出標題，並以可作為目錄的形式回傳。文章資料、內文、分頁、搜尋都留給使用端自行處理 |
| `ReactionButton` `Post` `CommentThread` `FeedPage` `PostDetailPage` `ProfilePage` | 社群用的元件與頁面。附數字的切換按鈕用於讚、轉發與收藏，以 `aria-pressed` 傳達狀態，並以顏色、圖示的填滿與數字的粗細表示按下的狀態。貼文把作者、時間（「5 分鐘前」）、內文、圖片，以及只有你傳入的操作按鈕整合在一起。留言串把回覆做成巢狀清單，在回覆欄開啟、送出、關閉的過程中交接焦點。動態不會擅自插入新貼文，後續內容以按鈕載入。貼文詳細頁顯示貼文與留言。在個人檔案頁，追蹤按鈕會用文字說明按下後會發生的事。貼文資料、儲存、通知都留給使用端自行處理 |
| `HeroSection` `FeatureSection` `TestimonialSection` `CtaSection` `WaitlistForm` `WaitlistPage` | 到達頁面的區塊與候補名單。主視覺依閱讀順序放置短語、頁面的 `h1`、說明、一個主要按鈕、註記與圖片，在寬的容器裡圖片會移到文字旁邊。功能區塊是清單，標題本身就是連結（不重複「瞭解更多」）。案例區塊以 `figure` 與 `blockquote` 書寫客戶的話，並把標誌做成以公司名稱為替代文字的清單。只有行動呼籲區塊有底色。候補名單只詢問電子郵件地址，登記成功後，表單會換成結果（若有回傳，還有順位）並接收焦點。沒有會動的東西、自動切換的東西或往上跳的數字。文案、圖片、登記的儲存都留給使用端自行處理 |
| `ArticleFeedback` `NpsSurvey` `HelpCenterPage` `TicketListPage` `TicketDetailPage` | 支援用的元件與頁面。「有幫助嗎」的提問是一個以問題為名稱的群組，裡面是「有」和「沒有」；回答後會換成感謝的話並接收焦點（只有在回答「沒有」之後，才可以顯示前往詢問的連結）。問卷是 0〜10 的 11 個單選按鈕，一開始不選取任何一個，也不依分數上色。說明中心由搜尋、分類清單、熱門文章和前往詢問的引導組成。詢問清單不只用顏色，還用文字寫出狀態，並以標記提示未讀的回覆。詳細頁把往來內容做成 `article` 的清單，回覆送出失敗時保留寫好的內容。「標示為已解決」和「重新開啟詢問」是同一位置上會變化的一個按鈕。回答與詢問的儲存、統計都留給使用端自行處理 |
| `ImageCropper` `renderImage` `cropPixels` | 圖片的裁切、旋轉與翻轉。拖曳圖片上的裁切框來移動，用四角和四邊的把手改變大小。裁切框和把手都是按鈕，也可以用方向鍵移動（按住 Shift 移動得更多）。作為不用拖曳的操作方式，提供位置與大小的數值輸入欄。`aspect` 固定長寬比，`shape="round"` 顯示為圓形。旋轉每次 90 度。值是相對於旋轉、翻轉之後的圖片的比例，所以不受圖片像素數和畫面上顯示大小的影響。`renderImage` 以 Canvas 2D 把裁切、旋轉、翻轉套用到像素上並回傳 `Blob`，`cropPixels` 回傳像素範圍（在伺服器端裁切時使用）。沒有增加相依套件 |
| `ImageAdjustPanel` `ImageFilterPicker` `ImagePreview` `ImageHistogram` | 照片的色彩調整與濾鏡。`ImageAdjustPanel` 是亮度、對比、飽和度、色溫、色調、褪色、懷舊的滑桿（原生 range）。`ImageFilterPicker` 把正在編輯的圖片套上各個濾鏡後的縮圖排列出來（原生 radio。內建 7 個濾鏡，也可以加入自己的濾鏡）。`ImagePreview` 不重新產生像素，就地顯示裁切、旋轉、翻轉、調整與濾鏡的效果。`ImageHistogram` 繪製亮度的分布，由 `readImageHistogram` 統計。調整只使用逐像素的一次式（色彩矩陣），畫面（SVG 濾鏡）與匯出（`renderImage` 的 `adjustments` / `filter`）使用同一個矩陣，所以看到的就是匯出的。沒有增加相依套件 |
| `LayerPanel` `MaskPainter` | 照片的圖層與遮罩。`LayerPanel` 可以選取圖層、切換顯示、鎖定、調整順序（拖曳、選單或 Alt + 方向鍵）、就地變更名稱、變更不透明度。值由使用端保存，每次變更時，都會告知變更後的排列以及變更了什麼。`MaskPainter` 用筆刷在圖片上描畫，來塗抹範圍（用於生成式 AI 的局部重繪，決定要修改的地方）。提供筆刷與橡皮擦、粗細、復原、重做、全部清除，只用方向鍵與 Space / Enter 也能塗抹。值是以相對於圖片的比例保存的筆畫陣列，所以不受圖片的像素數影響。疊合後的圖片以 `flattenLayers` 匯出，遮罩以 `renderMask` 匯出（塗抹處為白色，其餘為黑色；也可以選擇反轉或透明）。沒有增加相依套件（Canvas 2D） |
| `PhotoEditorPage` | 照片編輯頁面。以頁籤切換裁切（旋轉、翻轉）、色彩調整與濾鏡，套用到 1 張照片上。編輯以值（`PhotoEdits`）保存，只在儲存時才產生像素，所以看到的圖片就是儲存的圖片。內建復原與重做：連續拖動同一個滑桿或裁切框的部分，一次復原就能回去；選擇比例會和因此改變的裁切框一起復原。「查看原本的顏色」會在保留裁切的情況下，與套用調整和濾鏡之前的圖片比較。儲存時，把匯出的圖片（`Blob`）和編輯的值交給 `onSave`。如果傳回 `error` 或圖片無法匯出，會在頁面上方顯示原因，並保留編輯 |
| `GenerationQueue` `ThumbnailGrid` | 生成式 AI 創作介面的元件。`GenerationQueue` 是把送出的生成逐列列出的佇列。顯示名稱、補充說明、階段（等待中、百分比、完成、失敗）與進度條，並朗讀整體摘要（「剩餘 2 個，1 個失敗」）。取消、重新生成、移除按鈕的名稱裡帶有該列的名稱。元件本身不生成（內容與進度由使用端傳入）。`ThumbnailGrid` 把圖片排成格狀。格子的數量由容器的寬度決定，說明與每張圖片的操作放在圖片下方。傳入 `onOpen` 後，圖片會變成可以按下的按鈕。操作讓圖片消失時，焦點會移到同一位置的圖片 |
| `GenerationStudioPage` | 圖片生成頁面。把提示詞與設定（尺寸、張數、種子、不希望出現的內容）的表單、佇列與結果清單合在一個頁面裡。頁面本身不生成（不帶 API）。按「生成」時把值交給 `onGenerate`，佇列（`jobs`）與結果（`results`）由使用端傳入。提示詞為空時不會送出，而是回到輸入欄。提示詞與設定在送出後仍然保留。按下結果圖片，可以在檢視器裡放大查看。每張圖片的操作透過 `resultActions` 傳入 |
| `InpaintPage` | 重繪圖片局部的頁面（局部重繪）。在圖片上塗抹範圍，寫下提示詞，然後按「重繪」。頁面本身不生成（不持有 API）。它把提示詞與塗抹的範圍交給 `onGenerate`，重繪後的圖片（`result`）由使用端傳入。沒有塗抹範圍，或（預設情況下）提示詞為空時，不會送出。`result` 到來後，頁面會切換為前後對比，以及「使用這張圖片」與「返回修改」。返回後，塗抹的範圍與提示詞仍然保留 |
| `VideoEditorPage` | 影片編輯頁面。把預覽、素材與字幕面板、時間軸、字幕編輯，用一個值（`VideoProject`：軌道與片段、字幕、標記）和復原記錄組織在一起。頁面本身不合成影片。這個值是一張「用哪個素材、從哪裡到哪裡、在什麼時候出現」的表，儲存時交給 `onSave`（匯出成影片由使用端完成）。可以移動、分割、新增、刪除片段，在時間軸上移動字幕，新增並修改標記，以及復原和重做。已知素材的片段不能拉長到素材之外。預覽上會疊加正在編輯的字幕 |
| `AudioEditorPage` | 音訊編輯頁面。把時間軸、混音器、素材清單，用一個值（`AudioProject`：軌道與片段、每條軌道的音量、聲像、靜音、獨奏、整體音量、標記）和復原記錄組織在一起。頁面本身不播放聲音。這個值是一張「用哪個素材、從哪裡到哪裡、在什麼時候、以多大的音量播放」的表，儲存時交給 `onSave`（播放聲音和匯出由使用端完成）。播放位置（`currentTime`）、是否正在播放（`playing`）、電平表的音量大小（`levels`）由使用端傳入。可以移動、分割、新增、刪除片段，調整音量的平衡，新增並修改標記，以及復原和重做。素材帶有音訊的峰值時，會在片段上畫出波形 |
| `TwoFactorSetupPage` | 設定兩步驟驗證的頁面（驗證器應用程式）。把設定（`otpauth://` 的 URI）當場畫成 QR 碼，金鑰不會傳送到外部服務。為了無法掃描的人，同樣的金鑰也以文字顯示，並提供在同一部裝置的應用程式中開啟的連結。驗證碼通過後，顯示備用驗證碼（可複製，也可儲存為檔案） |
| `InvoicePage` | 閱讀一張請款單的頁面。列出編號與日期、請款對象與開立者（登錄號碼）、明細，以及各稅率的課稅金額與稅額。頁面不計算稅額，而是原樣寫出開立者算好的數值。減輕稅率在該列的稅率旁以文字寫明。傳入的值可以滿足日本合格發票（適格請求書）的記載事項 |
| `Waveform` `readAudioPeaks` | 音訊的波形與選取範圍。`Waveform` 把峰值（`peaks`，0 到 1 的數字陣列）畫成直條，並在上面疊上播放位置與選取範圍。傳入 `onSeek` 後，整個波形會成為播放位置的滑桿；傳入 `selection` 或 `onSelectionChange` 後，會出現選取範圍的 2 個把手（都可以用鍵盤移動，並朗讀時間）。元件本身不播放音訊，也不解碼（位置與峰值由使用端傳入）。`readAudioPeaks` 在瀏覽器裡解碼音訊檔，回傳峰值與長度 |
| `MediaTimeline` | 多軌道的時間軸（影片與音訊的編輯）。每條軌道（`tracks`）是一個清單，片段依時間順序排列。傳入什麼，就能做什麼：傳入 `onSelect` 可以選取片段；傳入 `onClipChange` 可以移動（拖曳、移到別的軌道、Alt + 方向鍵），並用所選片段兩端的把手改變長度；傳入 `onClipSplit` 可以在播放位置分割；傳入 `onSeek` 後，刻度列會成為播放位置的滑桿。附有放大與縮小的按鈕。同一條軌道上的片段不會重疊（會靠到最近的空位）。傳入 `markers` 後，刻度列的下方會出現標記列（傳入 `onMarkerSelect` 後可以按下，傳入 `onMarkerChange` 後可以移動，傳入 `onMarkerAdd` 後可以在播放位置新增）。對片段加上音訊的峰值（`peaks`）後，會在名稱的下方畫出波形。元件不改寫 `tracks` 與 `markers`，只通知結果（不播放，也不匯出） |
| `Mixer` | 混音器。把聲道（`channels`）橫向排開，每個聲道帶音量（縱向推桿）、聲像、靜音、獨奏和電平表。只顯示傳入了值的操作（`pan`、`muted`、`solo`、`level`）。每次變更都透過 `onChannelsChange(next, { id, kind })` 通知。元件不保存值，也不發聲。`mixerGain(channel, channels)` 會回傳考慮了靜音與獨奏之後的音量 |
| `LevelMeter` | 電平表（`role="meter"`）。把振幅（`level`，0～1）換算成 dB（-60～0），作為長條的長度和朗讀的值。1 以上讀作「削波」，並改變顏色。傳入兩個值時畫左右兩條。也可以縱向放置 |
| `CaptionEditor` | 字幕編輯。在清單裡修改帶時間的列（`cues`：開始、結束、內文）。時間欄以「1:23.4」的形式顯示，在失去焦點或按 Enter 時讀取，用 ↑↓ 移動一個間隔。結束不晚於開始的列視為錯誤，與上一列重疊的列只給出提示。替 `currentTime` 所在的列加上標記，傳入 `onSeek` 後顯示「跳到此處」。每次變更都透過 `onCuesChange(next, { id, kind })` 通知。`parseCaptions(text)` 與 `formatCaptions(cues, format)` 讀寫 WebVTT 與 SRT |
| `ErrorPage` `MaintenancePage` `ServiceStatusPage` `DocumentPage` `FaqPage` `PricingPage` `ContactPage` `ChangelogPage` `SearchPage` | 錯誤、維護與公開頁面 |
| `AppShell` `SettingsPage` `MembersPage` `BillingPage` `OnboardingPage` `InviteAcceptPage` `ChatPage` `AssistantPage` `MailboxPage` `ApiKeysPage` `AuditLogPage` `NotificationSettingsPage` `ResourceListPage` `ResourceDetailPage` `ResourceFormPage` `DashboardPage` `FileManagerPage` `ImportPage` | 應用程式外框及其中的頁面 |
| `GassanProvider` | 替換 UI 字串（預設為日文，內附 `englishLabels`），並切換換行方式（`lineBreak`） |
| `Phrase` `splitPhrases` | 讓自己 UI 中的日文、中文、韓文套用同樣的換行規則（gassan 的元件內部預設已啟用） |

表單元件也有不加 `Modal` 的中性名稱（`Field`、`Input`、`Select`、`Calendar` …），在頁面上也能直接使用。
表單元件的內部是原生元素，直接展開 `Modal.Field` 的 render prop 來接收。
選項群組（單選按鈕、多個核取方塊、評分、雙把手滑桿）要用 `Modal.Fieldset`（`fieldset` / `legend`）命名，而不是 `label`。
清單與月曆以 popover API 顯示在 top layer，開啟時按 Esc 只會關閉清單。
gassan 沒有的元件（例如可多選的組合框），請用同樣的方式包住其他函式庫的元件。範例見 [`docs/control-recipes.md`](./docs/control-recipes.md)。

```tsx
<Modal.Field label="配送方式">
  {(control) => <Modal.Select {...control} value={shipping} onValueChange={setShipping} options={SHIPPING} />}
</Modal.Field>

<Modal.Fieldset label="價格區間">
  <Modal.RangeSlider value={price} onValueChange={setPrice} min={0} max={10000} step={500} showValue />
</Modal.Fieldset>
```

```tsx
<Modal.Chart
  label="每月營收（萬元）"
  summary="3 月最高，達 120 萬元。4 月起大致持平，維持在 100 萬元左右。"
  data={<Modal.Table label="原始資料"><table>{/* … */}</table></Modal.Table>}
>
  <MyBarChart />  {/* SVG / canvas / 任何函式庫皆可。預設為 aria-hidden */}
</Modal.Chart>
```

```tsx
import { LineChart } from '@genelab/gassan';

<LineChart
  label="每月營收"
  description="營收在 3 月最高。"
  data={[
    { month: '1月', revenue: 1180, cost: 820 },
    { month: '2月', revenue: 1240, cost: 850 },
    { month: '3月', revenue: 1520, cost: 900 },
  ]}
  x="month"
  series={[
    { key: 'revenue', label: '營收' },
    { key: 'cost', label: '費用' },
  ]}
  area
  table
/>
```

---

## 原樣傳遞 `data-*`

所有元件都會把 `data-*` 原樣傳給宿主元素，可直接當作 E2E 測試的選擇器。

```tsx
<Modal.Root data-testid="confirm" open={open} onOpenChange={setOpen}>
  <Modal.Footer>
    <Modal.Button variant="primary" data-testid="confirm-ok">OK</Modal.Button>
  </Modal.Footer>
</Modal.Root>
```

只有兩類不會傳遞，而且兩者都**不會被默默丟掉，開發時會發出警告**。

| 傳入的內容 | 結果 | 改用 |
|---|---|---|
| `data-kind` 等 gassan 內部使用的名稱 | 被忽略（否則會破壞內部狀態） | 換個名稱 |
| `aria-label` 等 `data-` 以外帶連字號的 prop | 被忽略 | 名稱用 `label` 或 `Modal.Title`，說明用 `aria-describedby` |

TypeScript 會把帶連字號的 JSX 屬性名稱排除在多餘屬性檢查（excess property check）之外，
所以**這些都不會是型別錯誤。** 既然型別攔不住，執行階段就不能保持沉默。

---

## 底部面板與停駐點（detent）

`placement="sheet"` 會讓面板從底部滑上來。傳入 `detents` 後，面板會停在那些高度。

```tsx
<Modal.Root
  open={open}
  onOpenChange={setOpen}
  placement="sheet"
  swipeToDismiss
  detents={['peek', 'half', 'full']}
  defaultDetent="half"
  onDetentChange={(d) => console.log(d)}
>
  <Modal.Handle />
  <Modal.Header>
    <Modal.Title>路線</Modal.Title>
  </Modal.Header>
  <Modal.Body>{/* … */}</Modal.Body>
</Modal.Root>
```

有三條規則。

1. **快速往下滑不會關閉面板，而是降一個停駐點。** 有停駐點時，使用者往下滑的意思是「縮小一點」。
   只有在最低的停駐點再往下滑時才會關閉。
2. **把手不只能拖曳。** 有停駐點時它會成為 `role="slider"`，
   方向鍵、Home / End 和點擊也都能在停駐點之間移動。無法拖曳的人不會因此無路可走。
3. **沒有停駐點時，面板高度和以往一樣隨內容而定。** 把手退回成裝飾（`aria-hidden`）。
   不能操作的東西，絕不會被當成控制項朗讀出來。

吸附到哪個停駐點的邏輯，已抽離成純函式 `resolveDetents` / `snapToDetent`（可單獨 import）。

---

## 命令式 API

```tsx
const modals = useModals();
const ok = await modals.confirm({ title: '確定要刪除嗎？', tone: 'danger' });
```

在應用程式的根部放一個 `<ModalHost />`。即使同時要求兩個 confirm，也會一次只顯示一個，依序出現。

---

## 瀏覽器需求

gassan 使用了 `<dialog>` `showModal()` `@starting-style` `transition-behavior: allow-discrete` `:has()` `@container`。
全部都已是 Baseline（`<dialog>` 自 2022 年起，其餘自 2023–2024 年起）。

只有退場動畫用到的 CSS `overlay` 屬性，在 **MDN 上是 Limited availability（不屬於 Baseline）**。
因此 gassan 內建 JS 備援機制（fallback）：收到關閉要求時加上 `data-exiting`，在 dialog 仍開啟的狀態下繪製退場狀態，
等待 `--g-dur-out` 後再呼叫 `close()`（在 `prefers-reduced-motion` 下則立即呼叫）。
`onExited`、重設內容、還原焦點與解除捲動鎖定，全部在 `close()` 之後進行。

`requestClose()` 是 Baseline 2025，`closedby` 是 Limited availability。gassan 兩者都不用，
而是攔下 `cancel`，全部交由自己的 `requestClose(reason)` 處理（詳見 [`docs/library-landscape.md`](./docs/library-landscape.md)）。

在較舊的環境中只會降級為「沒有動畫的 modal」，開啟、關閉與無障礙功能都會保留。

---

## 開發

```bash
npm install
npm run dev              # examples/react 的示範（Vite），實機檢查用的測試台
npm run site:dev         # 在本機開啟文件網站（http://localhost:5180）
npm run site:build       # 將網站輸出到 site/dist（用 npm run site:preview 檢查）
npm run verify           # typecheck → lint → test → trace → docs → build → dist / SSR / pack 檢查
npm run check:consumer   # 實際安裝 tarball，從外部驗證（需要網路）
```

文件網站位於 `site/`。建置時會讀取規格書、追溯表、驗證報告與 `src` 中的型別定義，
組出表格與 API 參考文件（`site/plugins/gassan-data.ts`）。
每個示範所顯示的程式碼就是示範檔案本身（`?raw`），因此範例與程式碼不會脫節。
推送到 `main` 後，GitHub Actions 會建置網站並發布到 GitHub Pages。

`examples/css-check.html` 可以直接用瀏覽器開啟。
這個頁面用來目視檢查 jsdom 驗證不了的部分：top layer、退場動畫、遮罩層的濃度等。

哪些已經驗證、哪些還沒有，分開寫在 [`VERIFICATION.md`](./VERIFICATION.md) 中。
**「測試全綠」和「有保證」是兩回事**，
因此只能在真實瀏覽器中確認的 18 個項目，另外整理在該檔案的第 3 節。

變更紀錄見 [`CHANGELOG.md`](./CHANGELOG.md)，到 v1.0 為止的發布計畫見 [`ROADMAP.md`](./ROADMAP.md)。

---

## 授權

MIT。全文見 [`LICENSE`](./LICENSE)。
