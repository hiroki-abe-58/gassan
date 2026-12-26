import type ja from '../../ja/demos/cascaderCategory';

export default {
  label: '카테고리',
  help: '말단 카테고리까지 선택합니다. 입고 대기 중인 카테고리는 선택할 수 없습니다.',
  placeholder: '카테고리 선택',
  names: {
    appliance: '가전',
    kitchen: '주방 가전',
    riceCooker: '밥솥',
    microwave: '전자레인지',
    kettle: '전기 주전자',
    cleaning: '청소·세탁',
    vacuum: '청소기',
    washer: '세탁기',
    air: '냉난방',
    aircon: '에어컨',
    purifier: '공기청정기(입고 대기)',
    furniture: '가구',
    desk: '책상',
    chair: '의자',
    shelf: '책장',
    gift: '상품권',
  },
  none: '카테고리를 아직 선택하지 않았다',
  chosen: '보내는 값: {0}',
  comments: {
    options: '아래 계층은 children에 넣는다. children이 없는 선택지가 선택할 수 있는 말단',
    value: '값은 루트에서 말단까지 이어지는 value의 나열. name을 넘기면 같은 이름의 hidden input을 계층마다 둔다',
  },
} satisfies typeof ja;
