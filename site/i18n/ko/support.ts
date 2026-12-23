import type ja from '../ja/support';

export default {
  lead: '도움말 센터는 곤란을 겪는 사람이 스스로 답을 찾는 입구. 문의 목록과 상세는 찾아도 해결하지 못한 사람이 지원 담당자와 이야기를 주고받는 페이지. 도움말 센터는 공개 페이지의 바깥 틀(`SiteLayout`)에, 문의는 앱 셸(`AppShell`) 안에 둔다.',
  help: {
    title: '도움말 센터',
    intro:
      '`HelpCenterPage`는 제목·검색·카테고리·많이 읽는 문서·문의 순으로 늘어놓는다. 검색은 제출했을 때 검색어를 알릴 뿐이므로, 결과 페이지(`SearchPage`)로 이동하는 것은 사용하는 쪽이 맡는다. 문서 페이지는 `DocsPage`나 `ArticlePage`로 만들고, 끝에 `ArticleFeedback`을 둔다.',
    code: `import { HelpCenterPage } from '@genelab/gassan';

<HelpCenterPage
  onSearch={(text) => navigate(\`/help/search?q=\${encodeURIComponent(text)}\`)}
  categories={[
    { icon: <RocketIcon />, title: '시작하기', description: '계정 만들기와 첫 설정.', href: '/help/start', count: 12 },
    { icon: <CardIcon />, title: '청구와 결제', description: '청구서·결제 수단·요금제 변경.', href: '/help/billing', count: 8 },
  ]}
  popular={[
    { title: '비밀번호를 잊었을 때', href: '/help/articles/password' },
    { title: '청구서 받기', href: '/help/articles/invoice' },
  ]}
  contactHref="/tickets/new"
/>`,
  },
  tickets: {
    title: '문의 목록과 상세',
    intro:
      '`TicketListPage`는 내 문의의 목록. `TicketDetailPage`는 문의 한 건의 대화와 답변 입력란. 상태(`open`·`pending`·`solved`·`closed`)와 목록은 사용하는 쪽이 관리하고, 페이지는 “보냈다”, “해결됨으로 표시했다”를 알린다. 견본에서는 답변 보내기·해결됨으로 표시하기·다시 열기를 시험해 볼 수 있다.',
    listLabel: '목록',
    detailLabel: '상세',
    code: `import { TicketDetailPage, TicketListPage } from '@genelab/gassan';

<TicketListPage
  tickets={tickets} // { id, subject, href, status, updatedAt, number, excerpt, unread }
  newHref="/tickets/new"
  views={[
    { value: 'all', label: '전체' },
    { value: 'active', label: '처리 중' },
    { value: 'solved', label: '해결됨' },
  ]}
  view={view}
  onViewChange={setView}
/>

<TicketDetailPage
  backHref="/tickets"
  subject={ticket.subject}
  status={ticket.status}
  number={ticket.number}
  details={[{ term: '유형', details: '청구' }]}
  messages={messages} // { id, author: { name, staff }, at, body, attachments }
  currentUser={me}
  onReply={async (text) => { await api.reply(ticket.id, text); }}
  onSolve={() => api.solve(ticket.id)}
  onReopen={() => api.reopen(ticket.id)}
/>`,
  },
  behavior: {
    title: '설계 방침',
    body: [
      '도움말 센터는 스스로 해결할 수 있는 길(검색·카테고리·많이 읽는 문서)을 문의보다 먼저 늘어놓는다. 문의 섹션은 페이지 끝에 하나만 둔다.',
      '검색은 `role="search"` 랜드마크로 만들고, 입력할 때마다가 아니라 제출했을 때 알린다. IME 조합 도중에 결과가 움직이지 않고, 스크린 리더에서도 결과가 언제 나왔는지 알 수 있다.',
      '카테고리는 목록이고, 제목(`h3`)이 링크가 된다. 카드 전체는 누를 수 없다. 아이콘은 장식이며, 문서 수는 글자로 덧붙인다.',
      '문의의 상태는 네 가지. `open`은 지원팀이 처리하고 있다. `pending`은 문의한 사람의 답변을 기다리고 있다. `solved`는 해결됨이며, 다시 열 수 있다. `closed`는 종료이며, 더는 글을 쓸 수 없다.',
      '상태는 색뿐만 아니라 글자로도 쓴다. 읽지 않은 답변도 굵은 글씨만으로 두지 않고 “새 답변” 배지로 나타낸다.',
      '목록의 행은 제목이 링크. 행 전체는 누를 수 없다. 날짜와 시간은 “5분 전”처럼 쓰고, 절대 날짜와 시간은 `title`에 둔다.',
      '대화는 오래된 순의 목록. 한 통씩이 `article`이며, 이름은 쓴 사람과 날짜·시간. 지원 담당자는 색이 아니라 “지원팀” 배지로 나타낸다.',
      '답변 입력란은 ⌘ / Ctrl + Enter로도 보낼 수 있다. 보내졌으면 입력란을 비우고 알리며, 보내지 못했으면 쓴 글을 남겨 두고 이유를 보여 준다.',
      '“해결됨으로 표시”와 “문의 다시 열기”는 같은 자리의 버튼 하나가 바뀌는 것이다. 누른 뒤에도 포커스가 그 자리에 남는다. 둘 다 쓰려면 `onSolve`와 `onReopen`을 모두 넘긴다.',
      '해결됨인 동안에는 답변 입력란 대신 안내를 보여 준다. 종료된 문의에는 버튼도 입력란도 보여 주지 않는다.',
      '새 문의를 쓰는 페이지는 `ContactPage`(공개 페이지)나 `ResourceFormPage`(앱 안)로 만든다.',
    ],
  },
  a11yCaption: '도움말 센터와 문의의 명세',
  samples: {
    nav: '문의',
    categories: {
      start: { title: '시작하기', description: '계정 만들기와 첫 설정.' },
      billing: { title: '청구와 결제', description: '청구서·결제 수단·요금제 변경.' },
      team: { title: '팀 관리', description: '멤버 초대와 권한 설정.' },
      booking: { title: '예약', description: '빈 슬롯을 만드는 방법과 예약 변경·취소.' },
      security: { title: '보안', description: '비밀번호·2단계 인증·로그인 기록.' },
      api: { title: 'API와 연동', description: 'API 키 발급과 외부 서비스 연동.' },
    },
    popular: {
      password: '비밀번호를 잊었을 때',
      invoice: '청구서 받기',
      invite: '멤버 초대하기',
      csv: 'CSV에서 고객 가져오기',
    },
    views: { all: '전체', active: '처리 중', solved: '해결됨' },
    staff: '모리 하루토',
    tickets: {
      invoice: { subject: '청구서의 수신인을 바꾸고 싶습니다', excerpt: '수신인은 설정의 “청구”에서 바꿀 수 있습니다. 바꾼 뒤의 청구서부터 새 수신인으로 발행됩니다.' },
      csv: { subject: 'CSV를 가져오면 글자가 깨집니다', excerpt: '파일의 문자 인코딩을 확인하고 있습니다. 잠시만 기다려 주세요.' },
      invite: { subject: '멤버를 초대할 수 없습니다', excerpt: '초대 메일이 스팸함에 들어가 있었습니다. 해결되었습니다.' },
      slots: { subject: '예약 슬롯을 30분 단위로 하고 싶습니다', excerpt: '슬롯의 길이는 예약 설정에서 바꿀 수 있습니다.' },
      plan: { subject: '요금제를 연간 결제로 바꾸고 싶습니다', excerpt: '연간 결제로의 변경은 다음 청구일부터 반영됩니다.' },
    },
    details: { type: '유형', typeValue: '청구', created: '작성일', plan: '요금제', planValue: '팀' },
    messages: {
      ask: '청구서의 수신인을 개인 이름에서 회사 이름으로 바꾸고 싶습니다.\n어디에서 바꿀 수 있나요? 지난달 청구서를 첨부합니다.',
      answer: '문의해 주셔서 감사합니다.\n수신인은 설정의 “청구”에서 바꿀 수 있습니다. 바꾼 뒤의 청구서부터 새 수신인으로 발행됩니다.',
      followUp: '지난달 청구서도 새 수신인으로 다시 발행할 수 있나요?',
      reissue: '네, 다시 발행할 수 있습니다. “청구” 기록에서 지난달 청구서를 열고 “재발행”을 눌러 주세요.',
    },
    attachment: 'invoice-2026-11.pdf',
    attachmentSize: '120 KB',
    failed: '“fail”로 시작하는 답변은 이 견본에서는 보낼 수 없습니다.',
  },
} satisfies typeof ja;
