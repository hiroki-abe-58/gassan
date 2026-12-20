import type ja from '../ja/uiProduct';

export default {
  lead: 'Price、RatingStars、ProductCard、ProductGrid 與 RadioCards 是用在銷售畫面的元件。適合用在商品清單、商品頁面，以及選擇方案或配送方式的欄位這類要呈現價格與選項的畫面。',
  price: {
    title: '價格與評分',
    intro:
      '`Price` 顯示金額，`RatingStars` 顯示評分的平均。兩者都是只用來顯示的元件，不能按。要讓人輸入評分的欄位，請使用 `Modal.Rating`。',
    exampleTitle: '價格與星星',
    exampleDescription: '折扣前的金額，會加上刪除線附在一旁。朗讀時會以「現在價格」「原價」區分。',
  },
  card: {
    title: '商品卡片與排列',
    intro:
      '`ProductCard` 把圖片、徽章、名稱、評分與價格整合在一張卡片中。放進 `ProductGrid` 後，會依容器的寬度排成 2〜4 欄。徽章傳入 `Badge`，評分傳入 `RatingStars`，價格傳入 `Price`。',
    exampleTitle: '商品的排列',
    exampleDescription: '按下卡片的任何位置，都會前往商品頁面。最後一張卡片的「加入購物車」，可以作為卡片內的操作按下。',
  },
  tiles: {
    title: '卡片形式的選項',
    intro:
      '`RadioCards` 把只能選一個的選項，以卡片的形式排列。像配送方式或方案這樣，除了名稱還想顯示補充說明或價格時，適合用卡片的形式；像顏色或尺寸這樣的簡短字詞，則適合用 `variant="chip"`。群組的名稱以 `Modal.Fieldset` 提供。',
    exampleTitle: '配送方式、顏色與尺寸',
    exampleDescription: '按下卡片的任何位置都能選取。使用鍵盤時，以 Tab 進入群組，以方向鍵在選項之間移動。',
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '金額的寫法由介面文字的語言與貨幣決定。千分位、貨幣符號與小數位數，都不必自己組合。',
      '折扣不靠顏色，而是以粗細與刪除線表示。刪除線不會被朗讀，所以用看不見的文字說明哪一個是現在的價格。',
      '星星整體會被當成一張圖片朗讀。像「5 分中的 4.2 分（128 則評分）」這樣，以一句話傳達滿分、評分與評分數量。',
      '星星的填色寬度由評分的比例決定。4.2 的話，5 顆星中有 84% 會填色，不會取整成半顆或四分之一顆。',
      '商品卡片的連結只放在名稱上。可點按的範圍擴大到整張卡片，所以按圖片或價格也能前往。Tab 的停留點，每張卡片只有一個。',
      '圖片在接近畫面時才載入。會先依比例（`ratio`）預留位置，所以載入時排列不會跳動。',
      '選項卡片的內部是瀏覽器的單選按鈕。以方向鍵移動、隨表單送出、必填的檢查，都由瀏覽器照常進行。',
      '選取的卡片以框線的粗細與勾號表示。勾號的位置一開始就預留好了，所以選取後裡面的文字不會移動。',
      '色塊只是裝飾，不會被朗讀。顏色的名稱務必寫在 `label` 中。',
      '要用路由的連結（Next.js 的 `Link` 等）切換頁面時，以 `ProductCard` 的 `renderLink` 傳入繪製方式。',
    ],
  },
  codeCaption: '用法',
  code: "import { Badge, Modal, Price, ProductCard, ProductGrid, RadioCards, RatingStars } from '@genelab/gassan';\n\n<ProductGrid aria-label=\"新上架的商品\">\n  {products.map((product) => (\n    <ProductCard\n      key={product.id}\n      name={product.name}\n      href={`/products/${product.id}`}\n      image={{ src: product.image, alt: '' }}\n      badges={product.isNew ? <Badge tone=\"accent\">新品</Badge> : undefined}\n      rating={<RatingStars value={product.rating} count={product.reviews} size=\"sm\" />}\n      price={<Price amount={product.price} compareAt={product.listPrice} note=\"含稅\" size=\"sm\" />}\n    />\n  ))}\n</ProductGrid>\n\n<Modal.Fieldset label=\"配送方式\" required>\n  <RadioCards\n    name=\"shipping\"\n    value={shipping}\n    onValueChange={setShipping}\n    options={[\n      { value: 'standard', label: '一般配送', description: '3〜5 天送達', end: '¥500' },\n      { value: 'express', label: '快速配送', description: '明天上午送達', end: '¥900' },\n    ]}\n  />\n</Modal.Fieldset>",
  a11yCaption: '商品展示元件的行為',
} satisfies typeof ja;
