import type ja from '../../ja/demos/tableOfContentsBasic';

export default {
  bodyLabel: '본문',
  install: '설치',
  npm: '패키지로 설치하기',
  cdn: 'CDN에서 불러오기',
  usage: '사용법',
  faq: '자주 묻는 질문',
  installText: '패키지로 설치하는 방법과 CDN에서 불러오는 방법이 있다. 빌드 환경이 있다면 패키지로 설치한다.',
  npmText: '패키지 매니저로 설치하고, 앱의 진입점에서 스타일을 한 번만 불러온다. 번들에 들어가는 것은 사용한 컴포넌트뿐.',
  cdnText: '빌드를 하지 않는 페이지에서는 스타일과 스크립트를 CDN에서 불러온다. 버전 번호는 반드시 고정한다.',
  usageText: '컴포넌트를 불러와서 화면에 둔다. 문구의 언어나 색은 가장 바깥쪽에서 한꺼번에 정한다. 컴포넌트마다 다시 넘기지 않아도 된다.',
  faqText: '오래된 브라우저에서 동작하는지, 서버에서 그릴 수 있는지 같은 질문에 대한 답을 여기에 모은다.',
  comments: {
    items: '제목의 id와 문구를 본문에 나오는 순서대로 넘긴다',
    level: 'level: 3인 항목은 앞 항목의 아래에 들어간다',
    scroller: '본문이 컨테이너 안에서 스크롤될 때도 지금 읽고 있는 절을 따라간다',
  },
} satisfies typeof ja;
