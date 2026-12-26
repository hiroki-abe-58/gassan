import type ja from '../../ja/demos/transferListBasic';

export default {
  label: '멤버 권한',
  source: '부여할 수 있는 권한',
  target: '부여한 권한',
  labels: ['보기', '댓글', '편집', '게시', '멤버 관리', '청구 관리', '내보내기'],
  descriptions: ['글과 초안을 읽을 수 있다', '글에 댓글을 쓸 수 있다', '글을 고쳐 쓸 수 있다', '글을 게시하거나 내릴 수 있다', '멤버를 초대·삭제할 수 있다', '소유자에게 반드시 부여된다', 'CSV로 내보낼 수 있다'],
  granted: '부여한 권한:',
  comments: {
    items: 'disabled 항목은 옮길 수 없다. 지금 있는 쪽에 남는다',
    summary: '값은 선택한 value의 배열. 순서는 items의 순서를 따른다',
  },
} satisfies typeof ja;
