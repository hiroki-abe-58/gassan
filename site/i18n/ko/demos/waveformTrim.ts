import type ja from '../../ja/demos/waveformTrim';

export default {
  label: '제12회 오디오',
  play: '범위 재생',
  stop: '정지',
  comments: {
    read: '오디오를 읽어 240개의 봉우리로 만든다. 봉우리는 서버에서 만들어 넘겨도 된다',
    scale: '가장 큰 봉우리로 나눠서 면에 가득 차게 보여 준다(조용한 녹음이라서)',
    follow: '소리가 나는 동안에는 그릴 때마다 위치를 읽는다(timeupdate는 1초에 몇 번뿐이라 선이 튄다). 범위의 끝에서 멈춘다',
    peaks: '다 읽을 때까지는 빈 배열과 길이 0을 넘긴다. 평평한 선만 나오고, 조작 요소는 나오지 않는다',
    seek: '파형을 누르거나 끌거나 화살표로 움직인 위치의 초가 전달된다. 오디오의 위치를 맞춘다',
  },
} satisfies typeof ja;
