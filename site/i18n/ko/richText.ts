import type ja from '../ja/richText';

export default {
  lead: 'RichTextEditor는 굵게·제목·글머리 기호 목록·인용·코드·링크를 넣어 글을 쓰기 위한 입력란. 값은 정해진 요소만으로 이루어진 HTML이며, RichTextContent가 그것을 안전하게 표시한다. 기사나 공지사항의 본문, 댓글, 상품 설명에 알맞다.',
  gallery: {
    title: '견본',
    intro: '도구는 `tools`로 줄일 수 있다. 도구를 줄인 입력란에는 붙여 넣어도 그 서식이 들어가지 않는다.',
    items: {
      basic: '모든 도구',
      compact: '도구를 줄임(댓글용)',
      disabled: '사용 불가',
    },
    samples: {
      placeholder: '본문 쓰기',
      commentPlaceholder: '댓글 쓰기',
      disabledValue: '<p>공개한 기사는 <strong>여기서 고칠 수 없다</strong>.</p>',
    },
  },
  page: {
    title: '폼 안에서',
    intro: '`Modal.Field` 안에 두면 레이블이 입력란의 이름이 되고, 설명과 오류도 연결된다. `onValueChange`로 받은 HTML을 그대로 저장하고, 표시할 때는 `RichTextContent`에 넘긴다.',
    exampleTitle: '공지사항 본문',
    exampleDescription: '쓴 내용이 아래의 표시와 값에 그대로 나타난다. 다른 페이지의 글을 복사해 붙여 넣으면 색과 글자 크기는 빠지고, 제목과 글머리 기호 목록만 남는다.',
  },
  formats: {
    title: '도구와 값의 요소',
    intro: '값에 들어가는 요소는 아래 표의 것과 단락(`p`)·항목(`li`)·줄바꿈(`br`)·문장 안의 코드(`code`)뿐. 속성은 링크의 `href` 말고는 갖지 않는다.',
    tableCaption: '도구와 값에 쓰는 요소',
    head: { tool: 'tools의 이름', element: '값의 요소', note: '비고' },
    notes: {
      bold: '`b`로 넘겨도 `strong`으로 맞춘다',
      italic: '`i`로 넘겨도 `em`으로 맞춘다',
      underline: '',
      strike: '`strike`와 `del`도 `s`로 맞춘다',
      link: '링크 주소는 http·https·mailto·tel과, 첫 글자가 `/`나 `#`인 것만. `target` 같은 속성은 갖지 않는다',
      heading: '`h1`은 `h2`로 맞춘다(페이지 제목과 겹치지 않는다)',
      subheading: '`h4`~`h6`는 `h3`로 맞춘다',
      bulletList: '',
      numberList: '',
      quote: '안은 단락',
      codeBlock: '안은 글자와 줄바꿈뿐',
    },
  },
  content: {
    title: '표시와 서버 쪽 검사',
    body: [
      '저장한 HTML은 `RichTextContent`에 넘긴다. HTML을 그대로 흘려 넣지 않고 정해진 요소만 React 요소로 조립하므로, 저장한 뒤에 내용이 바뀌어 있더라도 script나 이벤트 속성은 그려지지 않는다.',
      '서버에서 받은 값은 저장하기 전에 `sanitizeRichText`를 거치게 한다. 편집 입력란을 거치지 않고 보내진 값도 같은 형태로 맞춰진다. DOM을 쓰지 않는 함수이므로 서버에서도 그대로 동작한다. `tools`를 넘기면 입력란과 같은 서식만 남긴다.',
      '표시되는 글은 문절 경계에서 줄바꿈된다. 코드 안은 쓴 그대로 보여 준다.',
    ],
  },
  keys: {
    title: '키 조작',
    tableCaption: 'RichTextEditor의 키 조작',
    head: { key: '키', action: '동작' },
    rows: [
      { key: 'Ctrl / ⌘ + B·I·U', action: '굵게·기울임꼴·밑줄(도구에 있는 것만)' },
      { key: 'Ctrl / ⌘ + K', action: '링크 창을 연다. 커서가 링크 안에 있으면 지금의 링크 주소가 들어 있다' },
      { key: 'Ctrl / ⌘ + Z', action: '실행 취소' },
      { key: 'Ctrl / ⌘ + Shift + Z, Ctrl + Y', action: '다시 실행' },
      { key: 'Enter', action: '새 단락이나 다음 항목. 빈 항목·인용 안의 빈 단락·코드 끝의 빈 줄에서는 단락으로 돌아간다' },
      { key: 'Shift + Enter', action: '단락을 나누지 않고 줄을 바꾼다' },
      { key: 'Backspace', action: '제목·항목·인용·코드의 맨 앞에서는 그 줄을 단락으로 되돌린다' },
      { key: 'Tab', action: '다음 컴포넌트로 이동한다. 포커스를 입력란에 가두지 않는다' },
      { key: 'Shift + Tab', action: '툴바로 이동한다. ← →로 도구를 고르고, Home / End로 끝으로 간다' },
      { key: 'Esc', action: '링크 창만 닫고 입력란으로 돌아간다. 바깥의 모달은 닫지 않는다' },
    ],
  },
  behavior: {
    title: '값·붙여넣기·실행 취소',
    body: [
      '`onValueChange`에는 정해진 요소만으로 정리한 HTML이 전달된다. 글자가 하나도 없으면 빈 문자열이므로, 필수 검사는 비어 있는지만 보면 된다.',
      '붙여 넣은 HTML은 입력란에 들어가기 전에 같은 함수를 거친다. 색과 글자 크기, script, 이미지는 빠지고, 제목이나 글머리 기호 목록 같은 구조만 남는다. 코드 안에는 글자로 들어간다.',
      '“실행 취소”의 기록은 입력란이 스스로 기억한다. 이어서 입력한 글자는 한 번으로 묶이고, 도구로 한 변경과 붙여넣기는 한 번씩 되돌아간다.',
      '입력기(IME)로 조합 중일 때는 입력란의 내용을 다시 쓰지 않는다. 조합을 확정하는 Enter로 단락으로 돌아가는 일도 없다.',
      '이미지·표·중첩된 글머리 기호 목록을 만드는 도구와, 끌어서 옮기는 조작은 없다. 넘긴 값 안에 있는 중첩된 글머리 기호 목록은 그대로 남는다.',
    ],
  },
  a11yCaption: '리치 텍스트가 충족하는 명세',
} satisfies typeof ja;
