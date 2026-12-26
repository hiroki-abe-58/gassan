import type ja from '../../ja/demos/tourStart';

export default {
  start: '사용법 보기',
  create: '새로 만들기',
  search: '검색',
  searchPlaceholder: '프로젝트 찾기',
  settings: '설정',
  welcomeTitle: '환영합니다',
  welcome: '3단계로 이 화면의 사용법을 소개합니다. Esc로 언제든지 닫을 수 있습니다.',
  createTitle: '프로젝트 만들기',
  createBody: '여기에서 새 프로젝트를 만들 수 있습니다.',
  searchTitle: '프로젝트 찾기',
  searchBody: '이름의 일부를 입력하면 목록을 좁힐 수 있습니다.',
  settingsTitle: '설정 바꾸기',
  settingsBody: '알림과 멤버는 여기에서 바꿀 수 있습니다.',
  finished: '끝까지 봤습니다.',
  closed: '도중에 닫았습니다.',
  comments: {
    targets: '가리킬 요소는 ref나 CSS 선택자로 넘긴다',
    close: '닫힌 이유가 온다. 마지막 단계의 “완료”는 submit, Esc는 esc, 닫기 버튼은 close-button',
    centre: 'target을 생략한 단계는 화면 중앙에 나온다',
  },
} satisfies typeof ja;
