import type ja from '../ja/creative';

export default {
  lead: '제작 도구의 페이지. 사진 편집은 자르기·색 조정·필터를 사진 한 장에 적용하고 저장한다. 컴포넌트(`ImageCropper`·`ImageAdjustPanel`·`ImageFilterPicker`·`ImagePreview`·`ImageHistogram`)를 탭과 작업 내역으로 묶은 것. 이미지 생성은 프롬프트와 설정의 폼·대기열·결과 목록을 묶은 것. 다시 그리기는 이미지 위에서 영역을 칠해 그곳만 다시 그리게 하고, 전후를 비교하는 것(생성 자체는 둘 다 사용하는 쪽이 호출한다). 동영상 편집은 미리 보기·소재와 자막의 면·타임라인(`MediaTimeline`)·자막 편집(`CaptionEditor`)을 하나의 값과 작업 내역으로 묶은 것(동영상의 합성과 내보내기는 사용하는 쪽이 한다). 오디오 편집은 타임라인·믹서(`Mixer`)·소재 목록을 마찬가지로 하나의 값과 작업 내역으로 묶은 것(소리를 내고 내보내는 것은 사용하는 쪽이 한다). 모두 앱 셸(`AppShell`) 안에 둔다.',
  editor: {
    title: '사진 편집',
    intro:
      '`PhotoEditorPage`는 편집을 값(`PhotoEdits`: 자르기·조정·필터의 id)으로 가지며, 픽셀은 저장을 눌렀을 때에만 만든다. 보이는 이미지와 저장되는 이미지는 같은 식을 쓴다. 저장할 때 내보낸 이미지(`Blob`)와 편집 값을 `onSave`에 넘기므로, 이미지를 보낼지, 값만 남겨 두고 나중에 이어서 편집하게 할지는 사용하는 쪽이 정한다. 견본에서는 도구를 바꿔 가며 편집하고, 실행 취소·다시 실행을 시험해 볼 수 있다(저장해도 어디에도 보내지 않는다).',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="사진 편집"
  breadcrumbs={[{ label: '사진', href: '/photos' }, { label: '편집' }]}
  src={photo.url} // 다른 출처라면 CORS로 읽을 수 있어야 한다
  alt={photo.alt}
  defaultValue={photo.edits} // 이전에 저장한 편집에 이어서
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // 편집을 적용한 이미지
    await api.saveEdits(photo.id, edits); // 편집 값(원본 이미지는 바꾸지 않는다)
  }}
  actions={<ButtonLink href="/photos">그만두기</ButtonLink>}
/>`,
  },
  behavior: {
    title: '설계 방침',
    body: [
      '도구는 3개의 탭(자르기·조정·필터). 탭은 페이지 헤더에 두고, 이미지와 도구 패널은 그 아래에 늘어놓는다. 컨테이너가 넓을 때는 조정과 필터의 패널이 이미지 옆에 온다. DOM의 순서는 어느 폭에서든 같다.',
      '자르기 탭에서는 이미지가 `ImageCropper`가 된다(틀·회전·반전·숫자 입력란). 비율은 자유·1:1·4:3·16:9 중에서 고른다. `aspects`로 선택지를 바꿀 수 있고, 하나만 넘기면 그 비율로 고정하고 선택지를 표시하지 않는다(아바타라면 1:1만).',
      '조정과 필터 탭에서는 이미지가 `ImagePreview`가 된다. 픽셀을 다시 만들지 않으므로, 슬라이더를 끄는 동안에도 이미지가 그 자리에서 바뀐다.',
      '“원래 색 보기”는 누를 때마다 전환되는 버튼(`aria-pressed`). 눌려 있는 동안에는 조정과 필터를 적용하지 않은 이미지를 보여 준다. 자르기는 남겨 두므로 이미지의 위치가 움직이지 않는다. 값은 바꾸지 않는다. 값을 바꾸거나, 실행 취소·다시 실행을 하거나, 도구를 바꾸면 눌리지 않은 상태로 돌아간다.',
      '실행 취소·다시 실행은 제목 옆의 버튼. 같은 슬라이더를 이어서 움직인 만큼, 틀을 이어서 움직인 만큼은 한 번에 되돌아간다. 회전·반전·필터·초기화·비율 선택은 한 번씩 되돌아간다(비율 선택은 그로 인해 바뀐 틀과 함께 되돌아간다). 되돌릴 것이 없는 동안에는 `aria-disabled`로 하고 포커스를 남긴다. 실행 취소한 것·다시 실행한 것은 읽어 준다.',
      '히스토그램은 조정 탭을 열고 있는 동안에만, 편집을 적용한 이미지로 센다. 픽셀을 읽을 수 없는 이미지(다른 출처이고 CORS가 없다)에서는 그림을 빈 채로 둔다.',
      '저장은 버튼을 누른 뒤 처리 중인 동안 처리 중 표시로 바꿔, 두 번 누를 수 없게 한다. `onSave`가 `error`를 돌려주거나 이미지를 내보내지 못했으면, 이유를 페이지 위쪽에 보여 주고 편집은 그대로 남긴다.',
      '저장한 뒤에 어디로 이동할지, 알림을 띄울지는 사용하는 쪽이 정한다(페이지는 이동하지 않는다).',
      '레이어(`LayerPanel`)는 이 페이지에 넣지 않았다. 겹친 이미지를 다루는 화면은 컴포넌트를 조합해서 만든다. 다시 그릴 영역을 칠하는 화면은 아래의 “다시 그리기”에 있다.',
    ],
  },
  generation: {
    title: '이미지 생성',
    intro:
      '`GenerationStudioPage`는 프롬프트와 설정(크기·장수·시드)의 폼, 대기열(`GenerationQueue`), 결과 목록(`ThumbnailGrid`)을 하나의 페이지로 묶는다. 페이지는 생성하지 않는다. “생성하기”를 누르면 값(`GenerationRequest`)을 `onGenerate`에 넘기므로, 사용하는 쪽이 자신의 API를 호출하고 대기열(`jobs`)과 결과(`results`)를 다시 넘긴다. 견본은 실제로는 생성하지 않는다. 요청하면 대기열이 진행되고, 준비해 둔 그림이 결과에 추가된다.',
    code: `import { Button, GenerationStudioPage } from '@genelab/gassan';

<GenerationStudioPage
  title="이미지 만들기"
  sizes={[
    { id: '1024x1024', label: '정사각형' },
    { id: '1536x1024', label: '가로형' },
    { id: '1024x1536', label: '세로형' },
  ]}
  maxCount={4}
  onGenerate={async (request) => {
    // request: { prompt, negativePrompt, size, count, seed }. 접수되면 돌아온다(완성은 기다리지 않는다)
    const job = await api.generate(request);
    if (!job.ok) return { error: job.message };
    addJob(job);
  }}
  jobs={jobs} // [{ id, name, detail, status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
  results={images} // [{ id, src, fullSrc, alt, caption: '시드 1201' }, ...]
  resultActions={(image) => (
    <Button size="sm" aria-label={\`“\${image.alt}” 삭제\`} onClick={() => remove(image.id)}>
      삭제
    </Button>
  )}
/>`,
  },
  generationBehavior: {
    title: '이미지 생성의 설계 방침',
    body: [
      '위에서부터 설정 폼·대기열·결과. 컨테이너가 넓을 때는 폼이 시작 쪽에 오고, 대기열과 결과가 그 옆에 늘어선다. DOM의 순서는 어느 폭에서든 같다.',
      '프롬프트가 비어 있으면(공백뿐이어도) 보내지 않고 입력란으로 포커스를 되돌려, 고칠 곳을 입력란에 표시한다. 보내기 전부터 나무라지는 않는다. ⌘ / Ctrl + Enter로도 보낼 수 있다.',
      '프롬프트와 설정은 보낸 뒤에도 남긴다. 조금 바꿔서 다시 만들기 위해서다.',
      '크기의 선택지는 `sizes`로 넘긴다(모델이 만들 수 있는 크기는 라이브러리가 알 수 없다). 생략하거나 하나뿐이면 입력란을 표시하지 않는다. 장수는 `maxCount`(기본값 4)까지. 1이면 입력란을 표시하지 않는다.',
      '시드 입력란은 비워 두면 “정하지 않음”(`seed: null`). 같은 숫자를 넣으면 같은 이미지를 다시 만들 수 있다. 시드를 다루지 않는 모델이라면 `seed={false}`로 입력란을 뺀다. “넣고 싶지 않은 것”(네거티브 프롬프트) 입력란은 `negativePrompt`를 넘겼을 때에만 표시한다.',
      '`onGenerate`는 접수되면 돌아오면 된다(완성을 기다리지 않아도 된다). 돌아올 때까지는 버튼을 처리 중 표시로 바꿔, 두 번 보낼 수 없게 한다. `error`를 돌려주면 이유를 폼 위쪽에 보여 준다.',
      '진행 상황은 대기열에서 보여 준다. 완성 알림(“1개 남음”, “모두 완료”)은 대기열의 요약이 읽어 준다. `jobs`는 비어 있을 때도 넘겨 둔다(라이브 리전을 처음부터 놓아 두기 위해서다).',
      '결과 이미지는 칸 안에 전체를 보여 준다(가장자리를 자르지 않는다). 이미지를 누르면 뷰어(`ImageViewer`)에서 크게 볼 수 있다. `fullSrc`를 넘기면 뷰어에서는 그쪽을 쓴다. 보고 있는 이미지는 id로 기억하므로, 보는 동안 새 이미지가 앞에 추가되어도 이미지가 바뀌지 않는다.',
      '이미지별 작업(저장·삭제·이것을 바탕으로 만들기)은 `resultActions`로 넘긴다. 페이지는 어떤 작업도 정해 두지 않았다.',
      '다시 그릴 영역을 칠하기(`MaskPainter`)·전후를 비교하기(`ImageCompare`)는 이 페이지에 넣지 않았다. 아래의 “다시 그리기”에 있다.',
    ],
  },
  inpaint: {
    title: '다시 그리기',
    intro:
      '`InpaintPage`는 이미지의 일부를 다시 그리는(인페인팅) 페이지. 이미지 위에서 영역을 칠하고 프롬프트를 써서 “다시 그리기”를 누르면, 값(`InpaintRequest`: 프롬프트와 칠한 영역)을 `onGenerate`에 넘긴다. 페이지는 생성하지 않는다. 사용하는 쪽이 자신의 API를 호출하고 다시 그린 이미지를 `result`로 넘기면, 전후 비교로 바뀌어 그 이미지를 받아들일지, 돌아가서 고칠지를 고를 수 있다. 견본은 실제로는 생성하지 않는다. 칠한 곳만 다른 그림으로 바꾼다.',
    code: `import { useState } from 'react';
import { InpaintPage, renderMask, type InpaintResult } from '@genelab/gassan';

const [result, setResult] = useState<InpaintResult | null>(null);

<InpaintPage
  title="일부를 다시 그리기"
  src={photo.url}
  alt={photo.alt}
  width={photo.width} // 이미지의 픽셀 수
  height={photo.height}
  onGenerate={async ({ prompt, strokes }) => {
    // 마스크 이미지가 필요한 API라면 칠한 영역을 이미지로 만든다(칠한 곳이 흰색, 나머지가 검은색)
    const mask = await renderMask(strokes, { width: photo.width, height: photo.height });
    const redrawn = await api.inpaint(photo.id, { prompt, mask });
    if (!redrawn.ok) return { error: redrawn.message };
    setResult({ src: redrawn.url, alt: redrawn.alt });
  }}
  result={result}
  onAccept={async () => {
    await api.replace(photo.id, result?.src);
    navigate('/photos');
  }}
  onDiscard={() => setResult(null)} // 칠한 영역과 프롬프트는 남는다
/>`,
  },
  inpaintBehavior: {
    title: '다시 그리기의 설계 방침',
    body: [
      '위에서부터 칠하는 면·지시 폼. 컨테이너가 넓을 때는 폼이 이미지 옆에 온다. DOM의 순서는 어느 폭에서든 같다.',
      '영역은 `MaskPainter`로 칠한다(브러시·지우개·굵기·실행 취소·다시 실행. 키로도 칠할 수 있다). 페이지는 칠한 선(`MaskStroke[]`)을 값으로 가질 뿐, 픽셀은 만들지 않는다. 마스크 이미지가 필요하면 `onGenerate` 안에서 `renderMask`에 넘긴다. 받는 쪽의 규칙(흑백·투명·반전)은 거기에서 맞춘다.',
      '영역을 칠하지 않았거나(지우개 선뿐이어도 같다) 프롬프트가 비어 있으면 보내지 않는다. 모자란 곳으로 포커스를 옮기고(둘 다 모자라면 앞에 있는 칠하는 면으로) 이유를 보여 준다. 보내려고 하기 전부터 나무라지는 않는다. ⌘ / Ctrl + Enter로도 보낼 수 있다.',
      '프롬프트는 기본적으로 필수. 칠한 곳을 지우기만 할 때처럼 영역만으로 충분하다면 `promptRequired={false}`로 한다.',
      '`onGenerate`는 완성될 때까지 기다려도 된다. 돌아올 때까지는 버튼을 처리 중 표시로 바꾸고, 영역을 칠할 수 없게 한다(보낸 영역과 보이는 영역이 어긋나지 않도록). `error`를 돌려주면 이유를 폼 위쪽에 보여 준다. 영역과 프롬프트는 남는다.',
      '다시 그린 이미지를 `result`로 넘기면, 칠하는 면과 폼 대신 전후 비교(`ImageCompare`)를 표시한다. 비교의 모양은 이미지의 픽셀 수(`width`·`height`)로 정해, 칠하는 면과 같은 크기로 한다. 면이 바뀌어도 이미지의 위치와 크기가 변하지 않는다.',
      '면이 바뀌면 누른 버튼이 사라진다. 비교로 바뀌면 제목으로, 칠하는 면으로 돌아오면 프롬프트로 포커스를 옮긴다.',
      '“돌아가서 고치기”는 `onDiscard`를 호출할 뿐이다. `result`를 빼는 것은 사용하는 쪽이며, 빼면 칠한 영역과 프롬프트를 남긴 채 칠하는 면으로 돌아간다. 영역을 조금 넓혀서 한 번 더 다시 그릴 수 있다. 칠하는 컴포넌트의 “다시 실행”(취소한 선을 되돌린다)과는 말을 구분해 두었다.',
      '“이 그림으로 하기”는 `onAccept`를 호출한다. 저장한 뒤에 어디로 이동할지, 알림을 띄울지는 사용하는 쪽이 정한다(페이지는 이동하지 않는다). `error`를 돌려주면 이유를 비교 위쪽에 보여 준다.',
    ],
  },
  video: {
    title: '동영상 편집',
    intro:
      '`VideoEditorPage`는 동영상 편집을 값(`VideoProject`: 트랙과 클립·자막·마커)으로 가진다. 페이지는 동영상을 합성하지 않는다. 값은 “어느 소재의 어디부터 어디까지를 언제 나오게 할지”를 적은 표이며, 저장할 때 `onSave`에 넘기므로, 사용하는 쪽이 그 표로 동영상을 내보낸다. 미리 보기에는 `src`의 동영상을 그대로 재생하고, 편집 중인 자막을 그 위에 겹친다. 견본에서는 클립을 옮기기·자르기·추가하기, 자막과 마커 고치기, 실행 취소·다시 실행을 시험해 볼 수 있다(저장해도 어디에도 보내지 않는다).',
    code: `import { VideoEditorPage, formatCaptions, parseCaptions } from '@genelab/gassan';

<VideoEditorPage
  title="소개 동영상"
  src={project.previewUrl} // 미리 보기에 재생할 동영상(원본 동영상이나 임시로 합성한 동영상)
  duration={project.duration} // 타임라인 전체의 길이(초)
  media={[
    { id: 'footage', title: '촬영한 영상', duration: 96, group: 'video' },
    { id: 'song', title: '곡', duration: 180, group: 'audio' },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'video',
        title: '영상',
        group: 'video',
        // 소재의 12초 지점부터 5초만큼 쓴다
        clips: [{ id: 'opening', title: '오프닝', start: 0, duration: 5, mediaId: 'footage', offset: 12 }],
      },
      { id: 'music', title: '음악', group: 'audio', clips: [] },
    ],
    captions: parseCaptions(project.vtt), // 자막 파일에서
    markers: [{ id: 'marker-1', time: 5, title: '본편' }],
  }}
  onSave={async ({ tracks, captions, markers }) => {
    // 값을 남긴다. 동영상으로 내보내는 것은 사용하는 쪽(이 표를 내보내기 처리에 넘긴다)
    await api.saveProject(project.id, { tracks, markers, vtt: formatCaptions(captions) });
  }}
/>`,
  },
  videoBehavior: {
    title: '동영상 편집의 설계 방침',
    body: [
      '위에서부터 미리 보기와 소재·자막의 면. 그 아래에 타임라인과, 선택한 항목을 고치는 곳. 컨테이너가 넓을 때는 면이 미리 보기 옆에 오고, 높이를 미리 보기에 맞춘다(면 안은 직접 그린 스크롤바로 스크롤한다). DOM의 순서는 어느 폭에서든 같다.',
      '타임라인은 `MediaTimeline`. 클립은 끌거나 Alt + 화살표 키로 옮기고, 선택하면 양 끝의 손잡이로 길이를 바꿀 수 있다. “재생 위치에서 분할”과 “클립 삭제”(Delete / Backspace)도 쓸 수 있다. 트랙에 그룹(`group`)을 붙이면 영상 클립을 소리 트랙으로는 옮길 수 없다.',
      '클립은 소재의 id(`mediaId`)와 소재 안의 시작 지점(`offset`)을 가질 수 있다. 시작 쪽 끝을 끌면 시작 지점도 같은 만큼 움직이고, 분할한 뒤쪽 절반은 그만큼 나아간 시작 지점을 가진다. 소재(`media`)를 알 수 있는 클립은 소재 밖으로는 늘일 수 없다(손잡이가 거기에서 멈춘다). 소재에 소리의 봉우리(`peaks`. `readAudioPeaks`로 만들 수 있다)를 넘기면 클립 안에 그 클립이 쓰는 부분의 파형을 그린다.',
      '소재 목록의 “추가”는 같은 그룹의 트랙에서 재생 위치에 가장 가까운 빈자리에 클립을 추가하고 선택한다. 놓을 빈자리가 어디에도 없으면 이유를 페이지 위쪽에 보여 준다. `media`를 넘기지 않으면 목록도 탭도 표시하지 않는다.',
      '자막은 타임라인의 맨 위 트랙도 된다. 자막 클립을 옮기거나, 끝을 끌거나, 나누거나, 삭제하면 자막의 행(`CaptionCue`)이 바뀐다. 내용은 자막 탭(`CaptionEditor`)에서 고치거나, 클립을 선택해 아래의 입력란에서 고친다. 자막 파일과는 `parseCaptions`와 `formatCaptions`로 주고받는다.',
      '미리 보기의 자막은 video의 텍스트 트랙에 쓴다. 전체 화면에서도 나오고, 모양은 사용자의 자막 설정을 따른다. 내용이 없는 행과 시간이 거꾸로 된 행은 표시하지 않는다.',
      '마커는 타임라인의 “마커 추가”로 재생 위치에 붙는다. 누르면 그곳으로 옮겨 가고, 아래의 입력란에서 이름과 시간을 고칠 수 있다. 삭제도 거기에서 한다. 삭제하면 포커스를 입력란의 틀로 옮긴다(사라진 버튼과 함께 포커스를 잃지 않는다).',
      '실행 취소·다시 실행은 제목 옆의 버튼. 키로 한 간격씩 이어서 움직인 만큼, 같은 입력란에 이어서 입력한 만큼은 한 번에 되돌아간다. 끌어서 움직인 것·분할·삭제·추가는 한 번씩 되돌아간다. 실행 취소한 것·다시 실행한 것은 읽어 준다.',
      '재생 위치는 미리 보기·타임라인·자막 행의 “여기로 이동”·마커 어디에서든 옮길 수 있고, 어디에나 같은 위치가 나온다. 재생하는 동안에는 동영상의 진행(1초에 몇 번)에 맞춰 움직인다.',
      '저장은 버튼을 누른 뒤 처리 중인 동안 처리 중 표시로 바꿔, 두 번 누를 수 없게 한다. `onSave`가 `error`를 돌려주거나 실패하면, 이유를 페이지 위쪽에 보여 주고 편집은 그대로 남긴다. 저장한 뒤에 어디로 이동할지, 알림을 띄울지는 사용하는 쪽이 정한다(페이지는 이동하지 않는다).',
      '이 페이지는 동영상을 합성하지 않는다. 전환 효과·음량·겹치기를 미리 보기에서 확인하고 싶다면, 사용하는 쪽에서 임시 동영상을 만들어 `src`에 넘긴다. 소리의 균형을 맞추는 화면은 아래의 “오디오 편집”에 있다.',
    ],
  },
  audio: {
    title: '오디오 편집',
    intro:
      '`AudioEditorPage`는 오디오 편집을 값(`AudioProject`: 트랙과 클립·트랙별 음량과 팬·음소거·솔로·전체 음량·마커)으로 가진다. 페이지는 소리를 내지 않는다. 값은 “어느 소재의 어디부터 어디까지를 언제, 어느 음량으로 소리 낼지”를 적은 표이며, 바뀔 때마다 `onValueChange`로 알리고, 저장할 때 `onSave`에 넘긴다. 소리를 내고 내보내는 것은 사용하는 쪽(Web Audio 등)이며, 재생 위치·재생 중인지·지금 소리의 크기를 페이지에 다시 넘긴다. 견본은 소리를 내지 않는다. 재생을 누르면 재생 위치가 나아가고, 파형의 높이에 맞춰 미터가 움직인다.',
    code: `import { useState } from 'react';
import { AudioEditorPage, mixerGain, readAudioPeaks, type AudioProject } from '@genelab/gassan';

// 파형은 소재를 읽어 들일 때 만들어 둔다(서버에서 만들어 넘겨도 된다)
const { peaks, duration } = await readAudioPeaks(voiceFile, { count: 600 });

const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);

<AudioEditorPage
  title="방송 오디오"
  duration={project.duration} // 타임라인 전체의 길이(초)
  media={[
    { id: 'voice', title: '내레이션', duration, peaks },
    { id: 'song', title: '곡', duration: 180, peaks: songPeaks },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'voice',
        title: '내레이션',
        volume: 0.9,
        pan: 0,
        muted: false,
        solo: false,
        // 소재의 3초 지점부터 6초만큼 쓴다
        clips: [{ id: 'intro', title: '전반부', start: 2, duration: 6, mediaId: 'voice', offset: 3 }],
      },
      { id: 'music', title: '음악', volume: 0.5, pan: 0, muted: false, solo: false, clips: [] },
    ],
    markers: [{ id: 'marker-1', time: 12, title: '후반부' }],
    volume: 0.8, // 전체 음량
  }}
  onValueChange={(next: AudioProject) => {
    // 내고 있는 소리에 적용한다. 음소거와 솔로는 mixerGain이 음량에 반영해 준다
    for (const track of next.tracks) engine.setGain(track.id, mixerGain(track, next.tracks), track.pan);
    engine.setMasterGain(next.volume);
    engine.setClips(next.tracks);
  }}
  currentTime={time} // 재생하는 동안에는 사용하는 쪽이 나아가게 한다
  onSeek={(to) => {
    engine.seek(to);
    setTime(to);
  }}
  playing={playing}
  onPlayingChange={(next) => {
    if (next) engine.play(setTime); // 나아갈 때마다 위치를 알려 받는다
    else engine.pause();
    setPlaying(next);
  }}
  levels={meters} // { tracks: { voice: 0.4, music: 0.2 }, master: [0.5, 0.45] }
  onSave={async (value) => {
    await api.saveProject(project.id, value); // 값을 남긴다. 소리로 내보내는 것은 사용하는 쪽
  }}
/>`,
  },
  audioBehavior: {
    title: '오디오 편집의 설계 방침',
    body: [
      '위에서부터 재생 조작·타임라인·믹서·소재 목록·선택한 항목을 고치는 곳. 컨테이너가 넓을 때는 소재 목록과 선택한 항목을 고치는 곳이 믹서 옆에 온다. DOM의 순서는 어느 폭에서든 같다.',
      '타임라인은 `MediaTimeline`. 클립을 옮기는 법·끝을 끄는 법·분할·삭제·마커는 동영상 편집과 같다(값을 다시 만드는 구조도, 작업 내역도 같은 것을 쓰고 있다). 클립은 소재의 id(`mediaId`)와 소재 안의 시작 지점(`offset`)을 가질 수 있고, 소재(`media`)를 알 수 있는 클립은 소재 밖으로는 늘일 수 없다.',
      '소재에 소리의 봉우리(`peaks`. `readAudioPeaks`로 만들 수 있다)를 넘기면 클립 안에 그 클립이 쓰는 부분의 파형을 그린다. 자르거나, 끝을 끌거나, 추가한 뒤에도 그 클립에 해당하는 부분의 파형이 된다. 파형은 장식이므로 읽어 주지 않는다(클립의 이름과 시간은 읽어 준다).',
      '믹서는 `Mixer`. 트랙마다 팬·음량·음소거·솔로를 가지며, 마지막에 전체 음량의 채널이 놓인다(전체에는 팬·음소거·솔로를 표시하지 않는다. 다른 트랙의 솔로로도 소리가 꺼지지 않는다). 값은 그대로 `mixerGain`에 넘길 수 있다(음소거이면 0, 어느 하나라도 솔로이면 솔로가 아닌 트랙은 0).',
      '미터는 `levels`를 넘긴 트랙과 전체에만 표시한다. 페이지는 소리를 측정하지 않는다. 사용하는 쪽이 내고 있는 소리에서 측정해서 넘긴다(2개를 넘기면 좌우).',
      '재생 조작(재생·일시정지·처음으로)은 `onPlayingChange`를 넘겼을 때에만 표시한다. 페이지는 재생 중인지도, 재생 위치도 넘겨받은 값으로 그린다(`currentTime`을 생략하면 재생 위치만은 페이지가 가진다). 눈금·마커·“처음으로”로 위치를 옮기면 `onSeek`로 알린다.',
      '소재 목록의 “추가”는 같은 그룹의 트랙에서 재생 위치에 가장 가까운 빈자리에 클립을 추가하고 선택한다. 놓을 빈자리가 어디에도 없으면 이유를 페이지 위쪽에 보여 준다. `media`를 넘기지 않으면 목록을 표시하지 않는다.',
      '실행 취소·다시 실행은 제목 옆의 버튼. 같은 손잡이(음량·팬)를 이어서 움직인 만큼, 키로 한 간격씩 이어서 움직인 만큼, 같은 입력란에 이어서 입력한 만큼은 한 번에 되돌아간다. 음소거·솔로·끌어서 움직인 것·분할·삭제·추가는 한 번씩 되돌아간다. 실행 취소한 것·다시 실행한 것은 읽어 준다.',
      '저장은 버튼을 누른 뒤 처리 중인 동안 처리 중 표시로 바꿔, 두 번 누를 수 없게 한다. `onSave`가 `error`를 돌려주거나 실패하면, 이유를 페이지 위쪽에 보여 주고 편집은 그대로 남긴다. 저장한 뒤에 어디로 이동할지, 알림을 띄울지는 사용하는 쪽이 정한다(페이지는 이동하지 않는다).',
      '클립별 음량·페이드·이펙트는 이 페이지에 넣지 않았다. 소리 하나의 범위를 골라 잘라 내는 화면은 `Waveform`으로 만든다.',
    ],
  },
  a11yCaption: '제작 도구 페이지의 명세',
  samples: {
    nav: '사진 편집',
    title: '사진 편집',
    description: '자르고, 색을 다듬고, 저장한다.',
    crumb: '사진',
    alt: '편집 중인 그림. 소용돌이치는 무늬',
    saved: '저장했습니다(이 견본에서는 어디에도 보내지 않습니다)',
    generation: {
      nav: '이미지 생성',
      title: '이미지 만들기',
      description: '프롬프트로 그림을 만든다(이 견본은 실제로는 생성하지 않습니다).',
      prompt: '망델브로 집합, 해마 계곡, 파랑과 금색',
      sizes: { square: '정사각형', wide: '가로형', tall: '세로형' },
      alts: ['집합 전체', '해마 계곡', '갈라진 가지의 끝', '코끼리 계곡'],
      seed: '시드',
      remove: '삭제',
      removeNames: ['“집합 전체” 삭제', '“해마 계곡” 삭제', '“갈라진 가지의 끝” 삭제', '“코끼리 계곡” 삭제'],
    },
    inpaint: {
      nav: '다시 그리기',
      title: '일부를 다시 그리기',
      description: '칠한 곳만 다시 그린다(이 견본은 실제로는 생성하지 않습니다).',
      prompt: '칠한 곳을 해마 계곡의 무늬로 바꾼다',
      alt: '다시 그릴 그림. 집합 전체',
      resultAlt: '다시 그린 그림. 칠한 곳만 해마 계곡의 무늬',
      accepted: '이 그림으로 했습니다(이 견본에서는 어디에도 보내지 않습니다)',
    },
    video: {
      nav: '동영상 편집',
      title: '동영상 편집',
      description: '자르고, 늘어놓고, 자막을 붙인다(이 견본은 동영상을 합성하지 않습니다).',
      crumb: '동영상',
      saved: '저장했습니다(이 견본에서는 어디에도 보내지 않습니다)',
      tracks: { video: '영상', voice: '내레이션', music: '음악' },
      clips: { opening: '오프닝', main: '본편' },
      media: { footage: '촬영한 영상', logo: '로고', voice: '내레이션', music: '곡' },
      captions: ['이것은 자막 샘플입니다.', '재생 위치를 옮기면 그 위치의 자막이 나옵니다.', '자막은 타임라인 위에서도 옮길 수 있습니다.'],
      marker: '본편',
    },
    audio: {
      nav: '오디오 편집',
      title: '오디오 편집',
      description: '클립을 늘어놓고, 음량의 균형을 맞춘다(이 견본은 소리를 내지 않습니다).',
      crumb: '오디오',
      saved: '저장했습니다(이 견본에서는 어디에도 보내지 않습니다)',
      tracks: { voice: '내레이션', music: '음악', effects: '효과음' },
      clips: { intro: '전반부', outro: '후반부' },
      media: { voice: '내레이션', music: '곡', chime: '차임' },
      marker: '후반부',
    },
  },
} satisfies typeof ja;
