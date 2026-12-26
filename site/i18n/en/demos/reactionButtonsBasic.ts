import type ja from '../../ja/demos/reactionButtonsBasic';

export default {
  like: 'Like',
  repost: 'Repost',
  bookmark: 'Bookmark',
  comments: {
    count: 'The count is read after the name (“Like 1.2K”). The pressed state is conveyed with aria-pressed',
    noCount: 'Without count, no number is shown',
  },
} satisfies typeof ja;
