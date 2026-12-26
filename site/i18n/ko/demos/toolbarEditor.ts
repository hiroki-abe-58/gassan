import type ja from '../../ja/demos/toolbarEditor';

export default {
  label: '서식',
  history: '기록',
  undo: '실행 취소',
  redo: '다시 실행',
  text: '글자',
  bold: '굵게',
  italic: '기울임꼴',
  underline: '밑줄',
  align: '정렬',
  alignLeft: '왼쪽 정렬',
  alignCenter: '가운데 정렬',
  alignRight: '오른쪽 정렬',
  share: '공유',
  sample: '툴바에는 Tab으로 한 번만 멈춘다. 안의 작업 사이는 화살표 키로 옮긴다.',
  comments: {
    disabled: '쓸 수 없는 작업(disabled)은 화살표 키로 건너뛴다',
    pressed: '눌린 상태는 aria-pressed로 알린다(바탕색은 Toolbar가 입힌다)',
    end: 'align="end"인 그룹부터 뒤는 끝 쪽으로 붙는다',
  },
} satisfies typeof ja;
