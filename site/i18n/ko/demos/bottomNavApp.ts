import type ja from '../../ja/demos/bottomNavApp';

export default {
  label: '메인',
  home: '홈',
  search: '검색',
  inbox: '알림',
  account: '계정',
  unread: '읽지 않음 3개',
  homeBody: '하단 내비게이션으로 주요 화면 사이를 오간다.',
  searchBody: '아이콘 아래에 이름을 항상 표시한다.',
  inboxBody: '열면 개수 배지가 사라진다.',
  accountBody: '항목은 3~5개로 한다.',
  comments: {
    badge: '개수 배지는 장식. 스크린 리더용으로 badgeLabel을 덧붙인다(0은 표시하지 않는다)',
    place: '화면 아래쪽 끝에 고정하려면 fixed를 붙인다',
  },
} satisfies typeof ja;
