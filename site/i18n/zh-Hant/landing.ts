import type ja from '../ja/landing';

export default {
  lead: '主視覺、功能、案例與行動呼籲這幾個區塊，是介紹產品的頁面（到達頁面）的元件。候補名單則是在正式推出之前或邀請制期間，只收集電子郵件地址的頁面。它們都放在公開頁面的外框（`SiteLayout`）裡。',
  sections: {
    title: '到達頁面的區塊',
    intro:
      '把 `HeroSection`、`FeatureSection`、`TestimonialSection`、`CtaSection` 在 `SiteLayout` 裡由上而下排開。區塊相鄰時，之間的間距會自動留出。內容（文案、目的地、圖片）透過 props 傳入。範例裡的按鈕會連到其他範例（註冊、價格、聯絡我們）。',
    code: `import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection } from '@genelab/gassan';

<SiteLayout current="/">
  <HeroSection
    variant="split"
    eyebrow="新功能：預約頁面上線了"
    title="把團隊的工作放在同一個地方"
    description="在同一個畫面處理客戶、預約與帳單。"
    primary={{ label: '免費開始', href: '/sign-up' }}
    secondary={{ label: '查看價格', href: '/pricing' }}
    note="不需要信用卡"
    media={<img src="/screenshot.png" alt="客戶清單的畫面" />}
  />
  <FeatureSection
    title="讓每天的工作更輕鬆"
    features={[
      { icon: <UsersIcon />, title: '客戶管理', description: '把聯絡方式與往來紀錄整理在一起。', href: '/features/customers' },
      { icon: <CalendarIcon />, title: '預約', description: '從查看空檔到確認，都在同一個頁面完成。' },
    ]}
  />
  <TestimonialSection
    title="客戶的聲音"
    logos={[{ name: 'Borealis', src: '/logos/borealis.svg' }]}
    testimonials={[
      {
        quote: '註冊途中離開的人明顯變少了。',
        name: '佐藤葵',
        role: '設計負責人，Borealis',
        link: { label: '閱讀 Borealis 的案例', href: '/cases/borealis' },
      },
    ]}
  />
  <CtaSection
    title="先免費試用"
    description="5 分鐘就能開始使用。"
    primary={{ label: '免費開始', href: '/sign-up' }}
    secondary={{ label: '洽詢業務', href: '/contact' }}
  />
</SiteLayout>`,
  },
  soon: {
    title: '主視覺裡的候補名單',
    intro:
      '在推出前的頁面上，可以用候補名單的表單（`WaitlistForm`）取代主視覺的按鈕。`HeroSection` 與 `CtaSection` 會把作為子元素傳入的內容放在按鈕下方、附註上方。在範例中，任何地址都可以登記。',
    code: `import { HeroSection, WaitlistForm } from '@genelab/gassan';

<HeroSection
  eyebrow="即將推出"
  title="不錯過任何一筆預約"
  description="推出的準備就緒後，我們會依登記的先後順序邀請你。"
  note="登記免費。除了通知之外，我們不會寄送其他郵件。"
>
  <WaitlistForm
    count={waiting}
    onSubmit={async ({ email }) => {
      const result = await joinWaitlist(email);
      if (!result.ok) return { error: result.message };
      return { position: result.position };
    }}
  />
</HeroSection>`,
  },
  waitlist: {
    title: '候補名單',
    intro:
      '`WaitlistPage` 是只有標題、說明與登記表單的頁面。登記成功後，表單會換成結果（通知的信箱，以及已知時的順位）。在範例中，輸入以「taken」開頭的地址，可以看到登記失敗時的樣子。',
    code: `import { WaitlistPage } from '@genelab/gassan';

<WaitlistPage
  count={waiting}
  sender="no-reply@example.com"
  onSubmit={async ({ email }) => {
    const result = await joinWaitlist(email);
    if (!result.ok) return { error: result.message };
    return { position: result.position };
  }}
  done={<a href={shareUrl}>告訴朋友</a>}
/>`,
  },
  behavior: {
    title: '設計的想法',
    body: [
      '區塊是只接收內容並加以排列的元件。看到的順序與閱讀的順序一致（短語 → 標題 → 說明 → 按鈕 → 附註 → 圖片），不用 CSS 調換順序。',
      '強調按鈕（primary）在一個區塊裡只有一個。按鈕會繪製成通往目的地的連結（經過 `SiteProvider` 的 `linkComponent`）。',
      '主視覺的標題就是頁面的標題（`h1`）。頁面另有標題時，設為 `headingLevel={2}`。功能、案例與行動呼籲區塊，是以標題為名稱的區塊（`section`）。',
      '功能的標題比區塊標題低一層。有詳細頁面時，標題本身就是連結。如果依功能的數量重複「瞭解詳情」，螢幕報讀器讀到的就是一串同名的連結。',
      '功能的圖示是裝飾，不會被朗讀。不要只靠圖示傳達意思（務必寫上標題與說明）。',
      '客戶的聲音是 `figure`，話語是 `blockquote`，說話的人是 `figcaption`。頭像是裝飾（名字就顯示在旁邊）。通往案例的連結，要用「閱讀 Borealis 的案例」這樣能看出是哪個案例的文字。',
      '標誌是有名稱的清單。圖片的替代文字是公司名稱。不傳圖片時，以文字顯示名稱。標誌圖片的顏色（在深色模式下的顯示）由傳入的一方準備。',
      '版面由區塊自身的寬度決定，而不是螢幕。`variant="split"` 的主視覺在窄的地方，圖片也會移到文字下方。功能依 1 欄 → 2 欄 → 傳入的欄數（`columns`）變化；客戶的聲音則由卡片的最小寬度決定欄數。',
      '只有行動呼籲區塊用底色包住。聲音的卡片只用 1px 的線與表面的顏色。',
      '候補名單只詢問電子郵件地址（以及對條款與隱私權政策的同意）。登記成功後，把表單換成結果，並把焦點移到結果上。`onSubmit` 回傳 `{ position }` 時顯示順位，回傳 `{ error }` 時顯示原因。',
      '不提供會動的背景、自動切換的客戶聲音，以及數字遞增的效果。',
    ],
  },
  a11yCaption: '到達頁面的區塊與候補名單的行為',
  samples: {
    hero: {
      eyebrow: '新功能：預約頁面上線了',
      title: '把團隊的工作放在同一個地方',
      description: '在同一個畫面處理客戶、預約與帳單。輸入更少，下一步該做什麼隨時看得見。',
      primary: '免費開始',
      secondary: '查看價格',
      note: '不需要信用卡。14 天內可試用所有功能。',
    },
    features: {
      eyebrow: '功能',
      title: '讓每天的工作更輕鬆',
      description: '常用的東西，做成不必猶豫的樣子。',
      items: {
        customers: { title: '客戶管理', description: '把聯絡方式與往來紀錄依人整理。搜尋、篩選、匯出都在同一張表裡完成。' },
        booking: { title: '預約', description: '從查看空檔到確認，都在同一個頁面完成。已額滿的時段也不會消失，不容易按錯。' },
        billing: { title: '價格與帳單', description: '事先顯示下次扣款的金額與日期。增加席次之前，就能知道費用會變多少。' },
        chat: { title: '聊天', description: '團隊的對話就在工作旁邊。可以從上次讀到的地方接著讀。' },
        files: { title: '檔案', description: '用資料夾分類存放資料。看得到上傳進度與失敗的原因。' },
        audit: { title: '稽核記錄', description: '記錄誰在什麼時候做了什麼。可依期間與人員篩選，並匯出為 CSV。' },
      },
    },
    voices: {
      eyebrow: '案例',
      title: '客戶的聲音',
      description: '從小團隊到數百人的公司。',
      items: {
        sato: {
          quote: '註冊途中離開的人明顯變少了。沒想到只是少問幾項，變化會這麼大。',
          name: '佐藤葵',
          role: '設計負責人，Borealis',
          link: '閱讀 Borealis 的案例',
        },
        mori: {
          quote: '過去有一半的詢問是「接下來該做什麼」。現在畫面會先把它說出來。',
          name: '森陽斗',
          role: '客戶支援，Lumina',
          link: '閱讀 Lumina 的案例',
        },
        hayashi: {
          quote: '只用鍵盤就能用到最後，所以我們可以把同一個工具交給公司裡的每個人。',
          name: '林澪',
          role: '資訊系統，Kanata',
          link: '閱讀 Kanata 的案例',
        },
      },
    },
    cta: {
      title: '先免費試用',
      description: '5 分鐘就能開始使用。團隊人數增加，也只依實際使用的席次付費。',
      primary: '免費開始',
      secondary: '洽詢業務',
      note: '14 天免費。中途停用也不會產生費用。',
    },
    soon: {
      eyebrow: '即將推出',
      title: '不錯過任何一筆預約',
      description: '從查看空檔到確認，都在同一個頁面完成。推出的準備就緒後，我們會依登記的先後順序邀請你。',
      note: '登記免費。除了通知之外，我們不會寄送其他郵件。',
      features: {
        title: '推出時可以使用的功能',
        items: {
          slots: { title: '時段', description: '已額滿的時段也保留顯示。空位數量用時段上方的一行文字說明。' },
          calendar: { title: '行事曆檔案', description: '可以把已確認的預約加入自己的行事曆。' },
          reminder: { title: '前一天提醒', description: '在預約的前一天以電子郵件提醒。' },
        },
      },
    },
    waitlist: {
      taken: '這個地址已經登記過了。',
      share: '這個範例沒有推薦頁面',
      shareLink: '告訴朋友',
    },
  },
} satisfies typeof ja;
