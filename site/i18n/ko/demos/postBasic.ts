import type ja from '../../ja/demos/postBasic';

export default {
  name: '사토 아오이',
  body: '예약 슬롯을, 차더라도 지우지 않고 남겨 두기로 했다.\n지우면 누르려던 슬롯이 손가락 아래에서 다른 시간으로 바뀐다.',
  imageAlt: '프랙털 무늬',
  copy: '링크 복사',
  report: '신고하기',
  copied: '링크를 복사했습니다',
  reported: '신고를 접수했습니다',
  comments: {
    date: '“12분 전”처럼 쓰고, 7일보다 이전은 날짜로 쓴다. 절대 날짜와 시간은 title에 둔다',
    handlers: '넘긴 동작만 버튼이 나타난다. 값은 사용하는 쪽이 관리한다',
    menu: 'menu를 넘기면 오른쪽 위에 메뉴 버튼이 나타난다',
  },
} satisfies typeof ja;
