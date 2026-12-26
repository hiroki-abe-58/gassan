import type ja from '../ja/landing';

export default {
  lead: '히어로·기능·사례·행동 유도 섹션은 제품을 소개하는 페이지(랜딩 페이지)의 부품이다. 대기 명단은 공개 전이나 초대제 기간에 이메일 주소만 받아 두는 페이지다. 모두 공개 페이지의 바깥 틀(`SiteLayout`) 안에 둔다.',
  sections: {
    title: '랜딩 섹션',
    intro:
      '`HeroSection`·`FeatureSection`·`TestimonialSection`·`CtaSection`을 `SiteLayout` 안에 위에서부터 나란히 둔다. 섹션 사이의 간격은 서로 이웃할 때 자동으로 생긴다. 내용(문구·이동할 곳·이미지)은 props로 넘긴다. 예시의 버튼은 다른 예시(가입·요금·문의)로 이어진다.',
    code: `import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection } from '@genelab/gassan';

<SiteLayout current="/">
  <HeroSection
    variant="split"
    eyebrow="새 기능: 예약 페이지가 생겼습니다"
    title="팀의 일을 한곳에"
    description="고객·예약·청구를 같은 화면에서 다룬다."
    primary={{ label: '무료로 시작하기', href: '/sign-up' }}
    secondary={{ label: '요금 보기', href: '/pricing' }}
    note="신용카드는 필요 없습니다"
    media={<img src="/screenshot.png" alt="고객 목록 화면" />}
  />
  <FeatureSection
    title="매일의 일을 가볍게"
    features={[
      { icon: <UsersIcon />, title: '고객 관리', description: '연락처와 주고받은 기록을 한데 모은다.', href: '/features/customers' },
      { icon: <CalendarIcon />, title: '예약', description: '빈 시간 확인부터 확정까지 한 페이지에서.' },
    ]}
  />
  <TestimonialSection
    title="고객의 목소리"
    logos={[{ name: 'Borealis', src: '/logos/borealis.svg' }]}
    testimonials={[
      {
        quote: '가입 도중에 떠나는 사람이 눈에 띄게 줄었습니다.',
        name: '사토 아오이',
        role: '디자인 책임자, Borealis',
        link: { label: 'Borealis 사례 읽기', href: '/cases/borealis' },
      },
    ]}
  />
  <CtaSection
    title="먼저 무료로 써 보기"
    description="5분이면 쓰기 시작할 수 있습니다."
    primary={{ label: '무료로 시작하기', href: '/sign-up' }}
    secondary={{ label: '영업팀에 문의하기', href: '/contact' }}
  />
</SiteLayout>`,
  },
  soon: {
    title: '히어로 안의 대기 명단',
    intro:
      '공개 전 페이지에서는 히어로의 버튼 대신 대기 명단 폼(`WaitlistForm`)을 둘 수 있다. `HeroSection`과 `CtaSection`은 자식으로 넘긴 것을 버튼 아래·주석 위에 둔다. 예시에서는 어떤 주소로도 등록할 수 있다.',
    code: `import { HeroSection, WaitlistForm } from '@genelab/gassan';

<HeroSection
  eyebrow="곧 공개"
  title="예약을 놓치지 않는다"
  description="공개 준비가 되는 대로 등록한 순서대로 안내해 드립니다."
  note="등록은 무료입니다. 안내 외의 메일은 보내지 않습니다."
>
  <WaitlistForm
    count={waiting}
    onSubmit={async ({ email }) => {
      const result = await joinWaitlist(email);
      if (!result.ok) return { error: result.message };
      return { position: result.position };
    }}
  />
</HeroSection>`,
  },
  waitlist: {
    title: '대기 명단',
    intro:
      '`WaitlistPage`는 제목·설명·등록 폼만 있는 페이지다. 등록이 되면 폼이 결과(보낼 곳과, 알 수 있다면 순서)로 바뀐다. 예시에서는 “taken”으로 시작하는 주소를 넣으면 등록하지 못했을 때의 모습을 볼 수 있다.',
    code: `import { WaitlistPage } from '@genelab/gassan';

<WaitlistPage
  count={waiting}
  sender="no-reply@example.com"
  onSubmit={async ({ email }) => {
    const result = await joinWaitlist(email);
    if (!result.ok) return { error: result.message };
    return { position: result.position };
  }}
  done={<a href={shareUrl}>친구에게 알리기</a>}
/>`,
  },
  behavior: {
    title: '설계의 생각',
    body: [
      '섹션은 내용을 받아 나란히 두기만 하는 부품이다. 눈에 보이는 순서와 읽는 순서가 같다(짧은 문구 → 제목 → 설명 → 버튼 → 주석 → 이미지). CSS로 순서를 바꾸지 않는다.',
      '강한 버튼(primary)은 한 섹션에 하나뿐이다. 버튼은 이동할 곳으로 가는 링크로 그린다(`SiteProvider`의 `linkComponent`를 거친다).',
      '히어로의 제목은 페이지의 제목(`h1`)이다. 페이지의 제목이 따로 있으면 `headingLevel={2}`로 한다. 기능·사례·행동 유도 섹션은 제목을 이름으로 삼은 섹션(`section`)이 된다.',
      '기능의 제목은 섹션 제목보다 한 단계 아래의 제목이다. 자세한 페이지가 있으면 제목 자체가 링크가 된다. “자세히 보기”를 기능 수만큼 늘어놓으면 스크린 리더에서는 모두 같은 이름의 링크가 되기 때문이다.',
      '기능의 아이콘은 장식이며 읽어 주지 않는다. 아이콘만으로 뜻을 전하지 않는다(제목과 설명을 반드시 쓴다).',
      '고객의 목소리는 `figure`이고, 말은 `blockquote`, 말한 사람은 `figcaption`이다. 아바타는 장식으로 둔다(이름이 옆에 나와 있다). 사례로 가는 링크는 “Borealis 사례 읽기”처럼 어느 사례인지 알 수 있는 글자로 쓴다.',
      '로고는 이름이 있는 목록이다. 이미지의 대체 텍스트는 회사 이름이다. 이미지를 넘기지 않으면 이름을 글자로 보여 준다. 로고 이미지의 색(다크에서 보이는 모습)은 넘기는 쪽에서 준비한다.',
      '모양은 화면이 아니라 섹션 자신의 너비로 정한다. `variant="split"`인 히어로도 좁은 곳에서는 이미지가 글 아래로 내려간다. 기능은 1열 → 2열 → 넘긴 열 수(`columns`)로 늘고, 목소리는 카드 너비의 하한으로 열 수가 정해진다.',
      '바탕색으로 감싸는 것은 행동 유도 섹션뿐이다. 목소리 카드는 1px 선과 면의 색만 쓴다.',
      '대기 명단에서 묻는 것은 이메일 주소(와, 약관과 개인정보 처리방침에 대한 동의)뿐이다. 등록이 되면 폼을 결과로 바꾸고 결과로 포커스를 옮긴다. `onSubmit`이 `{ position }`을 돌려주면 순서를, `{ error }`를 돌려주면 이유를 보여 준다.',
      '움직이는 배경, 자동으로 바뀌는 목소리, 숫자가 올라가는 연출은 넣지 않는다.',
    ],
  },
  a11yCaption: '랜딩 섹션과 대기 명단의 동작',
  samples: {
    hero: {
      eyebrow: '새 기능: 예약 페이지가 생겼습니다',
      title: '팀의 일을 한곳에',
      description: '고객·예약·청구를 같은 화면에서 다룬다. 입력은 적고, 다음에 할 일은 언제나 보인다.',
      primary: '무료로 시작하기',
      secondary: '요금 보기',
      note: '신용카드는 필요 없습니다. 14일 동안 모든 기능을 써 볼 수 있습니다.',
    },
    features: {
      eyebrow: '기능',
      title: '매일의 일을 가볍게',
      description: '자주 쓰는 것을 헷갈리지 않는 모양으로.',
      items: {
        customers: { title: '고객 관리', description: '연락처와 주고받은 기록을 한 사람씩 모은다. 찾기·거르기·내보내기를 같은 표에서 한다.' },
        booking: { title: '예약', description: '빈 시간 확인부터 확정까지 한 페이지에서. 찬 시간도 지우지 않아 잘못 누르는 일이 적다.' },
        billing: { title: '요금과 청구', description: '다음 청구 금액과 날짜를 먼저 보여 준다. 좌석을 늘리기 전에 얼마나 달라지는지 알 수 있다.' },
        chat: { title: '채팅', description: '팀의 대화를 일 바로 옆에. 읽던 곳에서 이어서 읽을 수 있다.' },
        files: { title: '파일', description: '자료를 폴더로 나눠 둔다. 업로드 진행 상황과 실패한 이유가 보인다.' },
        audit: { title: '감사 로그', description: '누가, 언제, 무엇을 했는지 남긴다. 기간과 사람으로 걸러 CSV로 내보낼 수 있다.' },
      },
    },
    voices: {
      eyebrow: '사례',
      title: '고객의 목소리',
      description: '작은 팀부터 수백 명 규모의 회사까지.',
      items: {
        sato: {
          quote: '가입 도중에 떠나는 사람이 눈에 띄게 줄었습니다. 묻는 것을 줄였을 뿐인데 이렇게까지 달라질 줄은 몰랐습니다.',
          name: '사토 아오이',
          role: '디자인 책임자, Borealis',
          link: 'Borealis 사례 읽기',
        },
        mori: {
          quote: '문의의 절반은 “다음에 무엇을 하면 되나요”였습니다. 지금은 화면이 그것을 먼저 말해 줍니다.',
          name: '모리 하루토',
          role: '고객 지원, Lumina',
          link: 'Lumina 사례 읽기',
        },
        hayashi: {
          quote: '키보드만으로 끝까지 쓸 수 있어서 사내 모두에게 같은 도구를 건넬 수 있었습니다.',
          name: '하야시 미오',
          role: '정보 시스템, Kanata',
          link: 'Kanata 사례 읽기',
        },
      },
    },
    cta: {
      title: '먼저 무료로 써 보기',
      description: '5분이면 쓰기 시작할 수 있습니다. 팀 인원이 늘어도 요금은 쓴 좌석만큼만.',
      primary: '무료로 시작하기',
      secondary: '영업팀에 문의하기',
      note: '14일 동안 무료입니다. 도중에 그만두어도 요금은 들지 않습니다.',
    },
    soon: {
      eyebrow: '곧 공개',
      title: '예약을 놓치지 않는다',
      description: '빈 시간 확인부터 확정까지 한 페이지에서. 공개 준비가 되는 대로 등록한 순서대로 안내해 드립니다.',
      note: '등록은 무료입니다. 안내 외의 메일은 보내지 않습니다.',
      features: {
        title: '공개 때 쓸 수 있는 것',
        items: {
          slots: { title: '시간 슬롯', description: '찬 시간도 지우지 않고 남긴다. 빈 자리 수는 슬롯 위의 한 줄로 알린다.' },
          calendar: { title: '캘린더 파일', description: '확정된 예약을 내 캘린더에 넣을 수 있다.' },
          reminder: { title: '전날 알림', description: '예약 전날에 메일로 알린다.' },
        },
      },
    },
    waitlist: {
      taken: '이 주소는 이미 등록되어 있습니다.',
      share: '이 예시에는 소개 페이지가 없습니다',
      shareLink: '친구에게 알리기',
    },
  },
} satisfies typeof ja;
