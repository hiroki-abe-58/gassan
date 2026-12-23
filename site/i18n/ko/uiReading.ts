import type ja from '../ja/uiReading';

export default {
  lead: 'TableOfContents, ArticleCard, ArticleGrid는 읽는 페이지를 위한 컴포넌트. 글이나 문서의 목차, 첫 페이지의 “새 글”, 제품 페이지의 “관련 글”처럼 글로 안내하는 곳에서 쓴다. 페이지째로 준비한 것은 템플릿의 “글과 문서”에 있다.',
  toc: {
    title: '목차',
    intro:
      '`TableOfContents`는 페이지 안의 제목으로 가는 링크를 늘어놓은 내비게이션. 제목의 id와 문구를 본문에 나오는 순서대로 `items`로 넘긴다. `level: 3`인 항목은 앞 항목의 아래에 들어간다. 지금 읽고 있는 절은 바탕색과 굵기로 나타낸다. 두는 곳(옆에서 따라오게 한다·본문 위에 둔다)은 사용하는 쪽의 컨테이너가 정한다.',
    exampleTitle: '본문과 목차',
    exampleDescription: '오른쪽(좁으면 아래)의 본문을 스크롤하면 목차의 현재 절이 옮겨 간다. 목차의 링크를 누르면 그 제목으로 이동한다.',
  },
  card: {
    title: '글 카드와 그리드',
    intro:
      '`ArticleCard`는 이미지·카테고리·제목·발췌문·글쓴이·게시일·읽는 시간을 한 장에 담는다. `ArticleGrid`에 넣으면 컨테이너의 너비에 들어가는 만큼의 열로 늘어선다. `orientation="horizontal"`인 카드는 자신의 너비가 넓으면 이미지를 옆에 둔다.',
    exampleTitle: '글 카드 그리드',
    exampleDescription: '첫 번째 글은 가로 방향. 아래의 세 편은 컨테이너의 너비에 들어가는 만큼의 열로 늘어선다. 카드의 어디를 눌러도 글로 이동한다.',
  },
  behavior: {
    title: '설계 방침',
    body: [
      '목차는 이름이 있는 내비게이션(`nav`). 이름은 목차의 제목(기본값은 “이 페이지의 내용”)에서 붙는다.',
      '지금 읽고 있는 절은 위쪽의 선(화면 위에서 3분의 1. 200px까지)을 넘은 마지막 제목으로 정한다. 끝까지 스크롤했으면 마지막 제목으로 한다. 짧은 절은 선까지 올라가지 못할 수 있기 때문이다.',
      '본문이 페이지가 아니라 컨테이너 안에서 스크롤될 때(앱 셸 안의 본문 등)는 선을 컨테이너의 위쪽 끝에서부터 잰다.',
      '목차의 링크를 누르면 제목으로 스크롤하고, 포커스도 제목으로 옮긴다. 키보드나 스크린 리더로 그곳에서부터 이어서 읽을 수 있다. 누른 절은 사용자가 직접 스크롤하기 시작할 때까지 현재 절로 나타낸 채로 둔다.',
      '현재 절의 링크에는 `aria-current="location"`이 붙는다. 색에만 기대지 않고 굵기로도 나타낸다.',
      '글 카드의 링크는 제목에만 둔다. 누를 수 있는 영역은 카드 전체로 넓혀 두었으므로 이미지나 발췌문을 눌러도 이동할 수 있다. Tab이 멈추는 곳은 카드 한 장에 하나.',
      '게시일은 `time` 요소로 쓴다. `\'2026-12-01\'` 같은 날짜만 있는 문자열은 시간대 때문에 앞뒤 날짜로 어긋나지 않도록 그 날짜 그대로 쓴다.',
      '발췌문은 3줄에서 자른다. 이미지는 비율(`ratio`. 기본값은 16:9)로 자리를 먼저 확보하므로, 불러올 때 배치가 움직이지 않는다.',
      '라우터의 링크(Next.js의 `Link` 등)로 페이지를 이동할 때는 `ArticleCard`의 `renderLink`로 그리는 방법을 넘긴다.',
    ],
  },
  codeCaption: '사용법',
  code: `import { ArticleCard, ArticleGrid, TableOfContents } from '@genelab/gassan';

<TableOfContents
  items={[
    { id: 'install', title: '설치' },
    { id: 'package', title: '패키지로 설치하기', level: 3 },
    { id: 'usage', title: '사용법' },
  ]}
/>

<ArticleGrid aria-label="새 글">
  {articles.map((article) => (
    <ArticleCard
      key={article.href}
      title={article.title}
      href={article.href}
      image={{ src: article.cover, alt: '' }}
      category={article.category}
      excerpt={article.excerpt}
      author={article.author}
      date={article.published}
      readingMinutes={article.minutes}
    />
  ))}
</ArticleGrid>`,
  a11yCaption: '목차와 글 카드의 동작',
} satisfies typeof ja;
