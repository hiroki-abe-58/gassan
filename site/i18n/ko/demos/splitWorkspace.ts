import type ja from '../../ja/demos/splitWorkspace';

export default {
  sidebar: '폴더',
  details: '상세 정보',
  hide: '폴더 접기',
  show: '폴더 펼치기',
  collapsed: '폴더: 접힘',
  width: '폴더: {0}px',
  folders: ['받은편지함', '임시보관함', '보낸편지함', '청구서', '계약서', '회의록', '디자인', '보관함'],
  body: '사이의 선을 잡고 끌면 폴더의 너비가 바뀐다. 선에 포커스를 두고 화살표 키로도 움직일 수 있다. Enter로 접는다.',
  detailsBody: '아래 패널은 위아래를 나누는 분할선으로 높이를 바꾼다.',
  comments: {
    height: '패널은 컨테이너의 높이를 가득 채운다. 높이는 컨테이너에 붙인다',
    nested: '셋 이상으로 나눌 때는 패널 안에 SplitPane을 넣는다',
  },
} satisfies typeof ja;
