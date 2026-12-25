import type ja from '../ja/creative';

export default {
  lead: '제작 도구의 페이지. 사진 편집은 자르기·색 조정·필터를 사진 한 장에 적용하고 저장한다. 컴포넌트(`ImageCropper`·`ImageAdjustPanel`·`ImageFilterPicker`·`ImagePreview`·`ImageHistogram`)를 탭과 작업 내역으로 묶은 것. 앱 셸(`AppShell`) 안에 둔다.',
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
  a11yCaption: '사진 편집 페이지의 명세',
  samples: {
    nav: '사진 편집',
    title: '사진 편집',
    description: '자르고, 색을 다듬고, 저장한다.',
    crumb: '사진',
    alt: '편집 중인 그림. 소용돌이치는 무늬',
    saved: '저장했습니다(이 견본에서는 어디에도 보내지 않습니다)',
  },
} satisfies typeof ja;
