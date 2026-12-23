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
