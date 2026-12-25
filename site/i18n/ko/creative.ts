import type ja from '../ja/creative';

export default {
  lead: '제작 도구의 페이지. 사진 편집은 자르기·색 조정·필터를 사진 한 장에 적용하고 저장한다. 컴포넌트(`ImageCropper`·`ImageAdjustPanel`·`ImageFilterPicker`·`ImagePreview`·`ImageHistogram`)를 탭과 작업 내역으로 묶은 것. 이미지 생성은 프롬프트와 설정의 폼·대기열·결과 목록을 묶은 것(생성 자체는 사용하는 쪽이 호출한다). 둘 다 앱 셸(`AppShell`) 안에 둔다.',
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
      '레이어(`LayerPanel`)와 마스크(`MaskPainter`)는 이 페이지에 넣지 않았다. 겹친 이미지를 다루는 화면이나 다시 그릴 영역을 칠하는 화면은 컴포넌트를 조합해서 만든다.',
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
      '다시 그릴 영역을 칠하기(`MaskPainter`)·전후를 비교하기(`ImageCompare`)는 이 페이지에 넣지 않았다.',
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
  },
} satisfies typeof ja;
