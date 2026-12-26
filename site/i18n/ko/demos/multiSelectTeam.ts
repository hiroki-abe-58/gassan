import type ja from '../../ja/demos/multiSelectTeam';

export default {
  label: '담당자',
  help: '초성이나 부서로도 찾을 수 있습니다. 휴가 중인 사람은 선택할 수 없습니다.',
  placeholder: '멤버 선택',
  names: ['김민준', '이서연', '박지호', '최수아', '정우진', '강하은(휴가 중)'],
  readings: ['ㄱㅁㅈ', 'ㅇㅅㅇ', 'ㅂㅈㅎ', 'ㅊㅅㅇ', 'ㅈㅇㅈ', 'ㄱㅎㅇ'],
  teams: ['디자인', '개발', '개발', '영업', '고객 지원', '회계'],
  none: '담당자가 아직 정해지지 않았다',
  count: '{0}명이 담당한다',
  comments: {
    keywords: 'keywords에 초성이나 부서를 넣으면, 입력한 글자를 거기에서도 찾는다',
    value: '값은 선택한 순서대로 담은 value의 배열. name을 넘기면 같은 이름의 hidden input을 value마다 둔다',
  },
} satisfies typeof ja;
