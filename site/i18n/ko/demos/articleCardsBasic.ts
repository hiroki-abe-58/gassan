import type ja from '../../ja/demos/articleCardsBasic';

export default {
  label: '새 글',
  categories: { design: '설계', forms: '폼' },
  titles: {
    slots: '이미 찬 예약 슬롯을 지우지 않고 보여 준다',
    birthDate: '생년월일 입력란을 셋으로 나누는 이유',
    close: '모달을 닫는 방법을 세어 본다',
    toast: '토스트는 사라지기 전에 읽을 수 있는가',
  },
  excerpts: {
    slots: '이미 찬 슬롯을 지우면 다른 슬롯의 위치가 움직인다. 취소선을 그어 남겨 두기로 한 이유를 쓴다.',
    birthDate: '생년월일은 캘린더로 고르게 하지 않는다. 숫자를 입력하는 편이 빠르다.',
    close: 'Esc, 스크림, 닫기 버튼, 뒤로 가기 버튼. 어느 것을 남길지는 창의 종류로 정해진다.',
    toast: '글자 수로 표시해 둘 시간을 정한다.',
  },
  authors: { sato: '사토 아오이', mori: '모리 하루토' },
  comments: {
    horizontal: 'horizontal 카드는 자신의 너비가 넓으면 이미지를 옆에 둔다',
    grid: 'ArticleGrid는 이름이 있는 목록. 카드를 하나씩 항목으로 만든다',
    date: "date는 Date 또는 'YYYY-MM-DD'. time 요소로 쓴다",
  },
} satisfies typeof ja;
