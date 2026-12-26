import type ja from '../../ja/demos/reactionButtonsBasic';

export default {
  like: '좋아요',
  repost: '리포스트',
  bookmark: '북마크',
  comments: {
    count: '개수는 이름에 이어서 읽힌다(“좋아요 1.2천”). 누른 상태는 aria-pressed로 전해진다',
    noCount: 'count를 넘기지 않으면 개수는 나타나지 않는다',
  },
} satisfies typeof ja;
