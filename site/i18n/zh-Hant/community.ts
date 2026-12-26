import type ja from '../ja/community';

export default {
  lead: '動態、貼文詳細頁與個人檔案，是用來閱讀別人寫的內容並做出回應的頁面。適合用在公司內部的社群、產品的社群、學習服務的討論區這類使用者彼此書寫交流的地方。放在應用程式外框之中。',
  feed: {
    title: '動態',
    intro:
      '`FeedPage` 由發文欄位與貼文清單組成。開啟之後才送達的貼文，不會自行插入（因為正在閱讀的位置會移動）。頁面會顯示告知則數的按鈕，按下之後再加進清單。後續的內容以「載入更多」按鈕載入。在範例中，可以試試發佈貼文、按讚、收藏、顯示新貼文與載入後續內容。',
    code: `import { FeedPage } from '@genelab/gassan';

<FeedPage
  currentUser={me}
  maxLength={280}
  onPost={async (text) => {
    const result = await createPost(text);
    if (!result.ok) return { error: result.message };
    setPosts((posts) => [result.post, ...posts]);
  }}
  views={[
    { value: 'for-you', label: '為你推薦' },
    { value: 'following', label: '追蹤中' },
  ]}
  view={view}
  onViewChange={setView}
  newCount={pending.length}
  onShowNew={showPending}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
  onLikeChange={(id, liked) => like(id, liked)}
  onBookmarkChange={(id, bookmarked) => bookmark(id, bookmarked)}
  menuFor={(post) => [
    { value: 'copy', label: '複製連結' },
    { value: 'report', label: '檢舉', tone: 'danger' },
  ]}
  onMenuSelect={(id, value) => run(id, value)}
/>`,
  },
  post: {
    title: '貼文詳細頁',
    intro:
      '`PostDetailPage` 是 1 則貼文與它的留言。包含留言欄位、留言串與載入後續內容的按鈕。在範例中，可以試試撰寫留言、回覆、按讚，以及載入其餘的回覆。',
    code: `import { PostDetailPage } from '@genelab/gassan';

<PostDetailPage
  backHref="/feed"
  post={post}
  comments={comments}
  commentCount={post.replyCount}
  currentUser={me}
  onComment={(text) => sendComment(post.id, text)}
  onReply={(parentId, text) => sendReply(parentId, text)}
  onCommentLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
  onLikeChange={(id, liked) => like(id, liked)}
/>`,
  },
  profile: {
    title: '個人檔案',
    intro:
      '`ProfilePage` 是個人的頁面。顯示頂端的封面圖片、頭像、名稱、自我介紹、各項數字，以及這個人的貼文。傳入 `onFollowChange` 後會顯示追蹤按鈕，傳入 `editHref` 後會顯示前往編輯的連結。貼文以外的內容（媒體等），放進 `children`。',
    code: `import { ProfilePage } from '@genelab/gassan';

<ProfilePage
  user={{ name: user.name, handle: user.handle, avatar: user.avatar, cover: user.cover, bio: user.bio }}
  details={[
    { label: '所在地', value: user.location },
    { label: '網站', value: 'example.com', href: 'https://example.com' },
  ]}
  stats={[
    { label: '貼文', value: user.postCount },
    { label: '追蹤者', value: user.followerCount, href: \`/users/\${user.handle}/followers\` },
  ]}
  following={user.following}
  onFollowChange={(following) => follow(user.id, following)}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
/>`,
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '值全都由使用端持有。頁面只會通知「按下了」「送出了」，不會自行改寫貼文或數字。如果想在按讚的瞬間就改變外觀，就先更改值再重新傳入，失敗時再改回來。',
      '發佈貼文、留言與追蹤，都可以回傳結果（`{ error: \'…\' }`，或什麼都不回傳）。送出成功後會清空欄位，並以頁面頂端的通知橫幅朗讀結果。送出失敗時，會保留已寫的文字並顯示原因。',
      '發文欄位也可以用 ⌘ / Ctrl + Enter 送出。只按 Enter 不會送出（會換行）。',
      '不會隨著捲動自行持續載入後續內容。因為那樣會讓鍵盤無法到達頁尾，朗讀時也無從得知哪裡是結尾。',
      '追蹤按鈕會用文字說明按下後會發生的事。追蹤之前的名稱是「追蹤」。追蹤之後的名稱是「追蹤中」，並把「按下即可取消追蹤」當作說明朗讀。',
      '個人檔案的名稱，就是頁面的標題（`h1`）。頂端的封面圖片與頭像都當作裝飾。',
      '在貼文詳細頁中，貼文的日期時間不做成連結（因為就是目前所在的頁面）。',
      '頁面的寬度，限制在易讀的寬度（42rem）以內。',
    ],
  },
  a11yCaption: '動態、貼文詳細頁與個人檔案的行為',
  samples: {
    nav: '社群',
    views: { forYou: '為你推薦', following: '追蹤中' },
    users: { aoi: '佐藤葵', haru: '森陽斗', mio: '林澪', ren: '小川蓮' },
    posts: {
      slots: '決定讓預約時段即使額滿也不移除，留在原位。\n一移除，正要按下的時段就會在手指底下變成另一個時間。',
      toast: '改成依字數決定快顯通知的顯示時間。文字越長，停留得越久。',
      contrast: '正在嘗試只傳入 1 個品牌色，文字與底色的對比能不能維持。不論深色還是淺色，目前都還讀得清楚。',
      release: '本週的版本會加入時段與預約頁面。詳情請參閱更新紀錄。',
      table: '改成不依畫面的寬度，而是依表格所在位置的寬度收合表格的欄。並排的 2 個表格，會各自依自己的寬度改變形式。',
      birth: '出生日期的欄位，最好不要讓人用日曆選。與其往回翻到幾十年前的月份，直接輸入數字還比較快。',
      fresh1: '用時段上方的一行文字傳達空位的數量，效果很好。朗讀時也能最先得知。',
      fresh2: '忘了加上「更換日期後取消已選的時間」，結果以沒有空位的時間直接送出了。已經修好。',
      old1: '改成以文節決定換行之後，標題就不會在詞的中間斷開了。',
      old2: '數了數模態視窗的關閉方式，共有 4 種。要保留哪幾種，取決於視窗的種類。',
    },
    imageAlt: '碎形圖案',
    menu: { copy: '複製連結', mute: '將這個人靜音', report: '檢舉' },
    copied: '已複製連結',
    muted: '已靜音',
    reported: '已收到檢舉',
    comments: {
      question: '加上刪除線，是為了不只依賴顏色嗎？',
      answer: '是的。只把顏色調淡的話，有些人會難以分辨。',
      thanks: '原來如此。朗讀時會怎麼讀呢？',
      more1: '因為是單選按鈕，所以會讀成「無法選擇」。',
      more2: '空位的數量，會由時段上方的一行文字先讀出來。',
      agree: '時段不會移動，按錯的情況變少了，幫了大忙。',
      kept: '對已刪除留言的回覆，會原樣保留。',
    },
    author: '作者',
    commentMenu: { copy: '複製連結', report: '檢舉' },
    profile: {
      bio: '設計工程師。負責表單與預約相關的設計。\n寫下邊做邊學到的事。',
      details: { location: '所在地', locationValue: '東京', web: '網站', joined: '加入時間', joinedValue: '2024年4月' },
      stats: { posts: '貼文', following: '追蹤中', followers: '追蹤者' },
      views: { posts: '貼文', media: '媒體' },
      pinned: '置頂',
      mediaEmpty: '還沒有媒體',
      message: '傳送訊息',
      messageSent: '本範例沒有訊息畫面',
    },
  },
} satisfies typeof ja;
