import type ja from '../../ja/demos/timeSlotsBasic';

export default {
  label: '방문 시간',
  fewLeft: '1자리 남음',
  selected: '선택한 시간: {0}',
  empty: '시간을 선택해 주세요',
  comments: {
    value: "값은 24시간제 'HH:mm'. 표시 방식(24시간제인지 12시간제인지)은 언어의 관습이나 hourCycle로 정해진다",
    taken: '이미 찬 슬롯은 disabled로 해서 남겨 둔다. 선택할 수 없고, 취소선이 붙는다',
    note: 'note는 시간 아래에 나타나고, 설명으로 읽힌다',
  },
} satisfies typeof ja;
