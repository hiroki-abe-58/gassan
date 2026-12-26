import type ja from '../../ja/demos/schedulerCompact';

export default {
  label: '게시 일정',
  titles: ['새 기능 안내', '요금 개정', '도입 사례 기사', '뉴스레터', '연말 인사'],
  hint: '건수를 누르면 그날의 일정이 열린다.',
  opened: '“{0}”을(를) 열었다.',
  comments: {
    views: '보여 줄 보기를 월과 목록으로 좁힌다',
  },
} satisfies typeof ja;
