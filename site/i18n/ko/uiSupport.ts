import type ja from '../ja/uiSupport';

export default {
  lead: 'ArticleFeedback과 NpsSurvey는 써 본 사람에게 답을 묻는 컴포넌트. 문서 끝의 “도움이 되었나요”와, 제품을 추천할 가능성을 0~10으로 묻는 설문. 둘 다 답한 뒤에는 같은 자리가 감사 인사로 바뀐다. 도움말 센터와 문의 페이지는 템플릿의 “도움말 센터와 문의”에 있다.',
  helpful: {
    title: '“도움이 되었나요” 질문',
    intro:
      '`ArticleFeedback`은 도움말 문서나 설명서 페이지의 끝에 둔다. “예”나 “아니요”를 누르면 `onVote`로 알리고, 감사 인사로 바뀐다. `onComment`를 넘기면 감사 인사 아래에 한마디 입력란(선택)이 나타난다. `children`은 “아니요”를 누른 뒤에만 나타나므로, 문의로 가는 링크를 둘 수 있다.',
    exampleTitle: '문서 끝의 질문',
    exampleDescription: '“아니요”를 누르면 한마디 입력란과 문의로 가는 링크가 나타난다.',
  },
  nps: {
    title: '추천 가능성 설문',
    intro:
      '`NpsSurvey`는 점수(0~10)와 이유(선택)를 묻는다. 점수는 처음에는 아무것도 선택되어 있지 않다. 선택하지 않고 보내면 이유를 보여 주고 첫 번째 점수로 포커스를 옮긴다. 언제·누구에게 물을지와 닫기·나중에 하기는 사용하는 쪽이 정한다(카드나 모달 안에 둔다).',
    exampleTitle: '카드 안의 설문',
    exampleDescription: '점수를 골라 보내면 감사 인사로 바뀐다. 고르지 않고 보내면 이유가 나타난다.',
  },
  behavior: {
    title: '설계 방침',
    body: [
      '“예”와 “아니요”는 질문을 이름으로 삼은 그룹(`role="group"`) 안의 버튼. 누른 버튼은 처리 중이 되고, 다른 쪽은 누를 수 없게 된다.',
      '답한 뒤에는 같은 컨테이너가 감사 인사로 바뀌어 포커스를 받는다. 누른 버튼이 페이지에서 사라지므로, 그대로 두면 포커스가 갈 곳을 잃는다.',
      '한마디 입력란의 이름은 답에 따라 바꾼다. “예”라면 좋았던 점. “아니요”라면 부족했던 점. 빈 채로 보내면 입력란으로 포커스를 돌려준다.',
      '답은 한 번뿐. 다시 답하는 버튼은 두지 않는다. 수도 세지 않는다(값은 사용하는 쪽이 관리한다).',
      '점수는 라디오 11개. 화살표 키로 옮겨 가고, Tab으로는 그룹에 한 번만 멈춘다. 질문은 `legend`이고, 양 끝의 말(“0 전혀 추천하지 않음”, “10 적극 추천함”)은 그룹의 설명으로 읽어 준다.',
      '점수는 처음에는 아무것도 선택하지 않는다. 색도 입히지 않는다. 기본값이나 빨강에서 초록으로 이어지는 띠는 답을 한쪽으로 쏠리게 한다.',
      '넓은 컨테이너에서는 11개를 한 줄에 늘어놓는다. 좁은 컨테이너에서는 누를 수 있는 영역의 크기(44px)를 유지한 채 줄을 바꾼다.',
      '보내지 못했으면 고른 점수와 쓴 글을 남겨 두고 이유를 보여 준다.',
    ],
  },
  codeCaption: '사용법',
  code: `import { ArticleFeedback, NpsSurvey } from '@genelab/gassan';

<ArticleFeedback
  onVote={(helpful) => api.vote(articleId, helpful)}
  onComment={({ helpful, comment }) => api.comment(articleId, helpful, comment)}
>
  <a href="/tickets/new">해결되지 않으면 문의하기</a>
</ArticleFeedback>

<NpsSurvey
  onSubmit={async ({ score, comment }) => {
    await api.nps({ score, comment });
  }}
/>`,
  a11yCaption: '답을 묻는 컴포넌트의 명세',
} satisfies typeof ja;
