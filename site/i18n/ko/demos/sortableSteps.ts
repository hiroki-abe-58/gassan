import type ja from '../../ja/demos/sortableSteps';

export default {
  label: '게시까지의 절차',
  titles: ['원고 쓰기', '그림 넣기', '교정하기', '게시일 정하기', '게시하기'],
  notes: ['제목과 본문의 초안을 쓴다', '그래프와 화면 캡처를 붙인다', '용어와 숫자를 확인한다', '관계자에게 알린다', '게시한 뒤에 반응을 살핀다'],
  hint: '왼쪽의 손잡이를 잡고 끌거나, 눌러서 메뉴로 옮긴다.',
  moved: '“{0}”을(를) {1}번째로 옮겼다.',
  comments: {
    items: '순서는 사용하는 쪽이 관리한다. onReorder로 옮긴 뒤의 순서를 받는다',
  },
} satisfies typeof ja;
