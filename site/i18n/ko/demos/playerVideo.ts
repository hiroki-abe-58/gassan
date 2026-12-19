import type ja from '../../ja/demos/playerVideo';

export default {
  label: '자막 샘플 동영상',
  comments: {
    sources: '형식이 다른 후보를 늘어놓는다. 브라우저가 재생할 수 있는 첫 번째 것을 고른다',
    tracks: '자막은 WebVTT. 둘 이상이면 바의 버튼이 언어를 고르는 메뉴가 된다',
  },
} satisfies typeof ja;
