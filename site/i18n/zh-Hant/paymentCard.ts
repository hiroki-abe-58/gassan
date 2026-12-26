import type ja from '../ja/paymentCard';

export default {
  lead: 'PaymentCardFields 是付款卡的卡號、有效期限、安全碼、持卡人姓名這一組欄位。卡號每 4 位分隔，從開頭的數字辨識卡片品牌，並支援瀏覽器的卡片自動填入。值不會傳送到任何地方。',
  form: {
    title: '範例',
    intro: '輸入卡號後，欄位的下方會顯示卡片品牌的名稱。American Express 的卡號（以 37 開頭），分隔方式與安全碼的位數會不同。',
    exampleTitle: '刷卡付款',
    exampleDescription: '按下「付款」後，會確認卡號的位數與檢查碼、有效期限，以及安全碼的位數。',
  },
  functions: {
    title: '卡號與有效期限的函式',
    intro: '欄位所用的函式也可以單獨使用。這些函式都不帶畫面，所以伺服器端的驗證也能使用相同的函式。',
    tableCaption: '付款卡卡號與有效期限的函式',
    head: { name: '函式', does: '作用' },
    rows: [
      { name: 'cardBrand(number)', does: '從卡號開頭辨識卡片品牌（Visa、Mastercard、American Express、JCB、Diners Club、Discover、UnionPay）。無法辨識時為 `null`' },
      { name: 'formatCardNumber(value)', does: '只留下數字，並每 4 位分隔。American Express 為 4-6-5，Diners Club 的 14 位為 4-6-4' },
      { name: 'isCardNumber(value)', does: '位數與檢查碼（Luhn）是否正確' },
      { name: 'formatCardExpiry(value)', does: '統一為「月/年」（`08/29`）。`8` 轉成 `08`，`08/2029` 轉成 `08/29`' },
      { name: 'isCardExpiry(value, now?)', does: '格式是否正確，且尚未過期。到所寫月份的月底為止都算有效' },
      { name: 'cardCodeLength(brand)', does: '安全碼的位數（American Express 為 4，其他為 3）' },
    ],
    body: [
      '`isCardNumber` 能找出的只有輸入錯誤。那張卡能不能用，要向金流服務商查詢後才知道。',
      '各品牌的卡號範圍可能會增加。無法辨識的卡號也不視為錯誤，只要位數（12〜19 位）與檢查碼正確就通過。',
    ],
  },
  security: {
    title: '處理卡號時',
    callout:
      '處理卡號的應用程式要遵循 PCI DSS。多數應用程式會讓使用者在金流服務商提供的欄位（iframe）中輸入卡號，只把傳回的 token 送到伺服器。這樣卡號既不經過自己的頁面，也不經過自己的伺服器，需要防護與稽核的範圍最小。會用這個元件自行繪製欄位的，是因故無法使用服務商欄位的情況，以及像公司內部的商務應用程式那樣，已經在該範圍內運作的情況。',
    body: [
      '傳入 `name` 後，值會隨原生的表單送出一起傳送。若要先把卡號換成 token 再送出，就不要傳入 `name`。',
      '安全碼不要儲存（PCI DSS 禁止在授權之後繼續保留）。也不要讓它流入記錄檔或分析工具。',
      '欄位已加上 `autocomplete="cc-number"` 等屬性。使用者可以從瀏覽器或裝置儲存的卡片中選擇並填入。',
    ],
  },
  a11yCaption: '付款卡欄位滿足的規格',
} satisfies typeof ja;
