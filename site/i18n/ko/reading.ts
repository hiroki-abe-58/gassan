import type ja from '../ja/reading';

export default {
  lead: '글 목록·글·문서. 블로그나 공지사항, 제품 설명서처럼 글을 읽게 하는 페이지 세 장을 준비했다. 글의 데이터, 본문, 페이지 나누기는 사용하는 쪽에 남겨 두고, 페이지는 늘어놓는 방식과 본문의 읽기 편한 너비, 목차와 앞뒤 안내를 맡는다. 헤더와 푸터는 사이트의 틀(SiteLayout)이 그린다.',
  list: {
    title: '글 목록',
    variants: { first: '첫 페이지', empty: '글이 없을 때' },
    intro:
      '제목 아래에 카테고리 내비게이션과 글 카드를 늘어놓는다. 카드의 제목은 `h2`이며, 제목 링크의 누를 수 있는 영역을 카드 전체로 넓혀 두었다. `featured`로 넘긴 한 편은 컨테이너가 넓으면 이미지를 옆에 두고 크게 보여 준다(첫 페이지에서만 넘긴다). 페이지 나누기는 사용하는 쪽(서버)에서 하고, `getPageHref`를 넘기면 페이지 이동을 링크로 보여 준다(목록의 페이지는 주소로 관리한다). 카테고리는 “전체”도 포함해서 사용하는 쪽이 넘기고, 지금 보고 있는 것을 `currentCategory`로 나타낸다.',
    code: `import { ArticleListPage } from '@genelab/gassan';

export function Blog({ articles, featured, page, pageCount }) {
  return (
    <ArticleListPage
      description="컴포넌트의 설계와, 만들면서 알게 된 것."
      articles={articles}
      featured={page === 1 ? featured : undefined}
      categories={[
        { label: '전체', href: '/blog' },
        { label: '설계', href: '/blog/category/design' },
        { label: '폼', href: '/blog/category/forms' },
      ]}
      currentCategory="/blog"
      page={page}
      pageCount={pageCount}
      getPageHref={(n) => (n === 1 ? '/blog' : \`/blog?page=\${n}\`)}
      feedHref="/blog/feed.xml"
    />
  );
}`,
  },
  article: {
    title: '글',
    variants: { long: '목차가 있는 글', short: '짧은 글' },
    intro:
      '제목·리드·글쓴이·게시일과 수정일·읽는 시간·이미지 다음에, 본문을 읽기 편한 줄 길이(46rem)로 둔다. 본문은 `children`이며, 본문 안의 제목은 `h2`부터 시작한다. `toc`에 본문의 제목을 넘기면 목차(`TableOfContents`)가 나타나고, 컨테이너가 넓으면 본문 옆에서 따라온다. 지금 읽고 있는 절은 목차 안에서 `aria-current="location"`이 된다. 본문 뒤에는 태그, 글쓴이 소개(`author.bio`를 넘겼을 때), 이전 글과 다음 글, 관련 글을 둔다.',
    code: `import { ArticlePage } from '@genelab/gassan';

export function Post({ post }) {
  return (
    <ArticlePage
      title={post.title}
      description={post.lead}
      category={{ label: '설계', href: '/blog/category/design' }}
      author={{ name: '사토 아오이', href: '/authors/sato', bio: '디자인 엔지니어.' }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: post.cover, alt: '', caption: '같은 너비의 열로 늘어놓은 시간 슬롯' }}
      toc={post.headings}
      tags={[{ label: '예약', href: '/blog/tag/booking' }]}
      previous={post.previous}
      next={post.next}
      related={post.related}
    >
      {post.body}
    </ArticlePage>
  );
}`,
  },
  outline: {
    title: '본문에서 목차 만들기',
    intro:
      '본문이 `RichTextEditor`로 쓴 HTML(또는 CMS에서 온 HTML)이라면, `richTextOutline`이 제목(`h2`·`h3`)을 나오는 순서대로 돌려준다. 같은 `idPrefix`를 `RichTextContent`의 `headingIdPrefix`로 넘기면 제목에 같은 id가 붙어서, 목차에서 이동할 수 있게 된다. id는 나오는 순서의 번호로 만들므로, 같은 문구의 제목이 두 개 있어도 겹치지 않는다. 직접 쓴 본문(MDX 등)이라면 제목에 id를 붙이고, `toc`에 `{ id, title, level }`을 늘어놓는다.',
    code: `import { ArticlePage, RichTextContent, richTextOutline } from '@genelab/gassan';

export function Post({ post }) {
  // [{ id: 'sec-1', title: '슬롯을 지우지 않는다', level: 2 }, …]
  const toc = richTextOutline(post.html, { idPrefix: 'sec' });

  return (
    <ArticlePage title={post.title} toc={toc}>
      <RichTextContent html={post.html} headingIdPrefix="sec" />
    </ArticlePage>
  );
}`,
  },
  docs: {
    title: '문서',
    intro:
      '옆에 페이지 목록, 가운데에 본문, 컨테이너가 넓으면 오른쪽에 목차를 둔다. `nav`에 묶음별 페이지를 넘기고 `href`로 현재 페이지를 나타내면, 브레드크럼과 이전·다음 페이지는 내비게이션의 순서로 만든다(`previous`·`next`로 바꿀 수 있고, `null`이면 보여 주지 않는다). 컨테이너가 좁을 때는 옆의 내비게이션을 접고, “전체 페이지” 버튼에서 옆 패널로 연다. `updated`와 `editHref`를 넘기면 본문 뒤에 최종 수정일과 “이 페이지 편집하기”를 보여 준다.',
    code: `import { DocsPage } from '@genelab/gassan';

const nav = [
  { title: '시작하기', items: [
    { label: '개요', href: '/docs' },
    { label: '설치', href: '/docs/install' },
  ] },
  { title: '가이드', items: [
    { label: '폼', href: '/docs/forms', items: [
      { label: '검증', href: '/docs/forms/validation' },
    ] },
  ] },
];

export function Doc({ doc }) {
  return (
    <DocsPage
      title={doc.title}
      description={doc.description}
      nav={nav}
      href={doc.href}
      toc={doc.headings}
      updated={doc.updated}
      editHref={\`https://example.com/edit/\${doc.file}\`}
    >
      {doc.body}
    </DocsPage>
  );
}`,
  },
  a11yCaption: '글 목록·글·문서의 명세',
  samples: {
    blog: {
      description: '컴포넌트의 설계와, 만들면서 알게 된 것.',
      categories: { all: '전체', design: '설계', forms: '폼', a11y: '접근성' },
      authors: { sato: '사토 아오이', mori: '모리 하루토' },
      articles: {
        slots: { title: '이미 찬 예약 슬롯을 지우지 않고 보여 준다', excerpt: '이미 찬 슬롯을 지우면 다른 슬롯의 위치가 움직인다. 누르려던 슬롯이 손가락 아래에서 다른 시간으로 바뀐다. 취소선을 그어 남겨 두기로 한 이유를 쓴다.' },
        birthDate: { title: '생년월일 입력란을 셋으로 나누는 이유', excerpt: '생년월일은 캘린더로 고르게 하지 않는다. 수십 년 전의 달까지 거슬러 올라가는 것보다 숫자를 입력하는 편이 빠르다.' },
        close: { title: '모달을 닫는 방법을 세어 본다', excerpt: 'Esc, 스크림, 닫기 버튼, 뒤로 가기 버튼. 네 가지 길 중 어느 것을 남길지는 창의 종류로 정해진다.' },
        toast: { title: '토스트는 사라지기 전에 읽을 수 있는가', excerpt: '글자 수로 표시해 둘 시간을 정한다. 읽어 주기가 끝나기 전에 사라지지 않게 한다.' },
        lineBreak: { title: '일본어의 줄바꿈을 문절로 정한다', excerpt: '“ご注文ありがとうござ / います”에서 줄이 바뀌지 않게 하려고 한 일.' },
        contrast: { title: '강조색을 바꿔도 읽을 수 있게 유지한다', excerpt: '브랜드 색 하나만 넘기면 글자와 바탕의 차이가 유지되게 했다.' },
        table: { title: '표의 열을 컨테이너의 너비에 맞춰 접는다', excerpt: '화면의 너비가 아니라 표를 둔 곳의 너비에 따라 모양을 바꾼다.' },
      },
    },
    post: {
      lead: '이미 찬 슬롯을 지우면 다른 슬롯의 위치가 움직인다. 누르려던 슬롯이 손가락 아래에서 다른 시간으로 바뀐다.',
      caption: '같은 너비의 열로 늘어놓은 시간 슬롯',
      bio: '디자인 엔지니어. 폼과 예약 관련 설계를 맡고 있다.',
      tags: { booking: '예약', a11y: '접근성', forms: '폼' },
      html: '<p>예약 페이지를 만들 때 가장 먼저 정하는 것은 “비어 있지 않은 슬롯을 어떻게 보여 줄 것인가”다. 지워 버리면 화면은 깔끔해지지만, 잃는 것이 있다.</p><h2>슬롯을 지우지 않는다</h2><p>이미 찬 슬롯을 지우면 남은 슬롯이 앞으로 당겨진다. 예약 가능한 시간을 다시 확인할 때마다 배치가 바뀌므로, <strong>누르려던 슬롯이 손가락 아래에서 다른 시간으로 바뀌는</strong> 일이 생긴다.</p><p>그래서 슬롯은 넘겨받은 순서 그대로 늘어놓고, 이미 찬 슬롯은 누를 수 없는 상태로 남겨 두기로 했다.</p><h3>취소선으로 알린다</h3><p>누를 수 없는 슬롯은 색을 옅게 할 뿐만 아니라 시간에 취소선을 긋는다. 색의 구별에 기대지 않기 위해서다.</p><h3>읽어 줄 때도 똑같이</h3><p>슬롯은 모두 라디오 버튼이므로, 이미 찬 슬롯은 “선택할 수 없음”으로 읽힌다. 예약 가능한 시간의 수는 슬롯 위의 한 줄로 알린다.</p><h2>날짜를 바꾸면 시간 선택을 푼다</h2><p>날짜를 바꾸면 슬롯의 배치가 바뀐다. 이전 날짜에서 고른 시간을 남겨 두면, 비어 있지 않은 시간인 채로 제출해 버리는 일이 생긴다.</p><ul><li>날짜를 바꾸면 고르고 있던 시간은 선택을 푼다</li><li>고른 뒤에 차 버린 슬롯은 고르지 않은 것으로 다룬다</li></ul><h2>예약 가능한 시간이 없는 날</h2><p>예약 가능한 시간이 하나도 없는 날에도 슬롯은 지우지 않는다. “이 날은 예약 가능한 시간이 없습니다”라고 적은 다음, 모든 슬롯을 누를 수 없는 상태로 보여 준다.</p><h2>정리</h2><p>슬롯의 위치를 움직이지 않을 것, 색만으로 알리지 않을 것, 고른 시간을 낡은 채로 남기지 않을 것. 이 세 가지를 지키면 예약은 차분하게 고를 수 있다.</p>',
    },
    docs: {
      sections: { start: '시작하기', guides: '가이드', reference: '레퍼런스' },
      pages: {
        overview: '개요',
        install: '설치',
        firstScreen: '첫 화면',
        theme: '테마',
        forms: '폼',
        validation: '검증',
        submit: '제출 흐름',
        i18n: '다국어',
        components: '컴포넌트 목록',
        changelog: '업데이트 내역',
      },
      description: '패키지를 설치하고, 스타일을 불러와서, 첫 컴포넌트를 화면에 띄우기까지.',
      headings: { requirements: '필요한 것', install: '패키지 설치하기', styles: '스타일 불러오기', templates: '템플릿을 쓸 때', check: '동작하는지 확인하기', next: '다음에 읽을 것' },
      body: {
        requirements: 'React 18.2 이상이 필요하다. 다른 의존 라이브러리는 없다.',
        install: '패키지 매니저로 설치한다.',
        styles: '앱의 진입점에서 스타일을 한 번만 불러온다.',
        templates: '페이지 템플릿을 쓴다면 템플릿의 스타일도 불러온다. 쓰지 않는다면 필요 없다.',
        check: '버튼을 하나 두고, 화면에 나타나는지 확인한다.',
        checkNote: '버튼이 테두리와 여백을 갖추고 나타나면 스타일은 제대로 불러온 것이다.',
        next: '다음은 “첫 화면”에서 페이지의 틀과 폼을 조립한다. 색을 바꾸려면 “테마”를 읽는다.',
      },
      placeholder: '이 페이지는 견본이므로 본문이 없습니다. 본문의 예는 “설치” 페이지에 있습니다.',
    },
  },
} satisfies typeof ja;
