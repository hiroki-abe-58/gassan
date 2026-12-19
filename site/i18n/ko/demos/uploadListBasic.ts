import type ja from '../../ja/demos/uploadListBasic';

export default {
  add: '파일 3개 추가',
  names: ['매장 외관.jpg', '소개 영상.mp4', '견적서.pdf'],
  tooLarge: '20 MB를 초과했습니다',
  comments: {
    progress: '업로드는 사용하는 쪽이 한다. 진행률(0~1)과 상태를 items로 넘긴다',
    cancel: '대기 중·업로드 중인 파일의 “업로드 취소”',
    retry: '실패한 파일의 “다시 업로드”',
  },
} satisfies typeof ja;
