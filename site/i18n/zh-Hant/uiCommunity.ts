import type ja from '../ja/uiCommunity';

export default {
  lead: 'ReactionButton、Post 與 CommentThread 是用在排列別人所寫內容之處的元件。適合用在動態的貼文、文章下方的留言、對產品評論的回覆這類需要呈現作者、日期時間、內文，以及對它的回應的地方。整頁做好的版本，放在範本的「動態與個人檔案」中。',
  reaction: {
    title: '帶數字的切換按鈕',
    intro:
      '`ReactionButton` 是在按下切換的按鈕上附加數字的元件。內建讚、轉發與收藏的圖示（`kind`）。值由使用端持有，按下時以 `onPressedChange` 通知相反的值。',
    exampleTitle: '讚、轉發與收藏',
    exampleDescription: '按下後，狀態與數字會改變。數字以簡短的方式寫出（1.2萬）。',
  },
  post: {
    title: '貼文',
    intro:
      '`Post` 把作者、日期時間、內文、圖片，以及回覆、轉發、讚與收藏整合在一起。按鈕只會依傳入的操作顯示。它沒有框線與底色，所以清單的分隔由放置的一方決定。',
    exampleTitle: '貼文',
    exampleDescription: '可以按讚與收藏。從右上角的按鈕可以開啟選單。日期時間是通往貼文頁面的連結。',
  },
  thread: {
    title: '留言串',
    intro:
      '`CommentThread` 是留言與其回覆所組成的樹狀結構。回覆會縮排排列在原留言的下方。按下回覆按鈕，會在該留言下方開啟輸入欄位。',
    exampleTitle: '有回覆的留言',
    exampleDescription: '按「回覆」可以開啟輸入欄位並送出。按「3 則回覆」可以收合。按「查看另外 2 則回覆」會載入其餘的回覆。',
  },
  poll: {
    title: '投票',
    intro:
      '`Poll` 會顯示問題與選項，投票之後，同一個容器會換成結果。適合用在附於貼文的問卷，或是在社群中詢問「接下來要談什麼」的地方。',
    exampleTitle: '選一個選項來投票',
    exampleDescription: '選好後按「投票」，就會換成結果。下方是已結束的投票（當時可複選）。',
    notes: [
      '投票之前不顯示結果。因為票數會左右大家的選擇。只會顯示總票數。',
      '結果依傳入的順序排列。若改依票數多寡重新排序，自己選的選項會換位置，容易找不到。',
      '結果以文字顯示名稱、票數與百分比。長條只是裝飾，畫在文字的下方。若疊在文字上，文字的底色會隨百分比改變，變得不易閱讀。',
      '自己投的選項，不只靠長條的顏色，也以標記與粗體字表示，並朗讀為「你投的選項」。',
      '投票送出成功後，結果會取得焦點。因為按下的按鈕會從頁面上消失。送出失敗時，會保留已選的選項並顯示原因。',
      '元件不持有票數。把 `onVote` 收到的 id 送到伺服器，再把新的票數重新傳給 `options`。對已經投過票的人傳入 `voted`，一開始就顯示結果。',
      '可複選的投票（`multiple`），總票數會比人數多。若要以人數作為百分比的分母，就傳入 `voters`。',
      '百分比會四捨五入為整數，所以加總後不一定是 100%。',
      '投票截止後傳入 `closed`。對還沒投票的人，也只顯示結果。距離截止還剩多久，寫在 `footer` 中（要逐秒倒數就用 `Countdown`）。',
      '不提供重新投票與取消投票、新增選項，以及誰投了票的清單。',
    ],
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '切換按鈕以 `aria-pressed` 傳達狀態。名稱（「讚」）不隨狀態改變。數字會接在名稱之後讀出（「讚 12」）。',
      '按下的狀態不只靠顏色，也以圖示的填色（轉發則是線條的粗細）與數字的粗細表示。',
      '元件不持有值。如果想在按下的瞬間就改變外觀，由使用端先更改值，失敗時再改回來。',
      '貼文是 `article`，名稱是作者與日期時間（「佐藤葵 5 分鐘前」）。頭像當作裝飾（因為名稱就顯示在旁邊）。',
      '日期時間使用 `time` 元素，寫成「5 分鐘前」「昨天」這樣的形式。超過 7 天的改以日期顯示，年份不同時也會寫出年份。絕對的日期時間放在 `title` 中。',
      '貼文整體不能按。因為裡面有連結與按鈕。要前往貼文的頁面，就從日期時間的連結前往。',
      '內文依書寫時的換行原樣顯示。較長的單字或 URL 會在中途斷行。',
      '留言是清單的項目，回覆則是項目中的清單。巢狀結構直接就是回覆的關係。縮排最多 3 層，更深的回覆會排在相同的位置（`maxDepth`）。',
      '回覆的輸入欄位開啟時會取得焦點。送出成功後會關閉欄位，把焦點移回回覆按鈕，並朗讀已送出。送出失敗時，會保留已寫的文字並顯示原因。',
      '收合回覆的按鈕，名稱（「3 則回覆」）不隨開合改變。開合以 `aria-expanded` 傳達。',
      '已刪除的留言，會寫成「此留言已刪除」，只保留回覆。',
    ],
  },
  codeCaption: '用法',
  code: `import { CommentThread, Post, ReactionButton } from '@genelab/gassan';

<Post
  author={{ name: post.author.name, handle: post.author.handle, href: \`/users/\${post.author.handle}\` }}
  date={post.createdAt}
  href={\`/posts/\${post.id}\`}
  replyHref={\`/posts/\${post.id}\`}
  replyCount={post.replyCount}
  liked={post.liked}
  likeCount={post.likeCount}
  onLikeChange={(liked) => like(post.id, liked)}
>
  {post.text}
</Post>

<CommentThread
  label="留言"
  comments={comments}
  onReply={async (parentId, text) => {
    const result = await sendReply(parentId, text);
    if (!result.ok) return { error: result.message };
  }}
  onLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
/>

<ReactionButton label="讚" pressed={liked} count={count} onPressedChange={setLiked} />`,
  a11yCaption: '帶數字的切換按鈕、貼文與留言串的行為',
} satisfies typeof ja;
