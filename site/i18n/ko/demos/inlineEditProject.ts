import type ja from '../../ja/demos/inlineEditProject';

export default {
  title: '프로젝트 이름',
  titleValue: '봄 신상품 특집 페이지',
  titleEmpty: '프로젝트 이름을 입력하세요',
  summary: '개요',
  summaryPlaceholder: '개요 쓰기',
  owner: '책임자',
  ownerValue: '김민준',
  comments: {
    save: '저장은 사용하는 쪽에서 한다. 실패 문구({ error })를 돌려주면 입력란 아래에 보여 주고 편집을 계속한다',
    multiline: '여러 줄을 쓸 수 있는 입력란. Enter는 줄바꿈이고, 저장은 Ctrl / ⌘ + Enter나 “저장” 버튼',
    readOnly: '권한이 없는 사람에게는 같은 겉모습으로 값만 보여 준다',
  },
} satisfies typeof ja;
