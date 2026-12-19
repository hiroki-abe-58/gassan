import type ja from '../ja/files';

export default {
  lead: '파일 관리와 CSV 가져오기. 업무용 앱에 늘 따라다니는 “파일을 두고, 찾고, 정리하기”와 “스프레드시트 데이터를 한꺼번에 넣기”를, 앱 셸(P-12) 안에 두는 내용으로 준비했다. 파일 저장도 데이터 등록도 사용하는 쪽에 남겨 두고, 페이지는 위치와 작업을 넘기고, 흐름을 이어 가고, 상태를 읽어 주는 일만 맡는다.',
  manager: {
    title: '파일 관리',
    intro: '폴더 경로·검색란과 보기 전환·파일 목록(U-44)·업로드 진행 상황(U-45)·사용 중인 용량을 쌓은 페이지. 현재 폴더는 `path`(위에서부터 차례로 늘어놓은 폴더)로, 그 내용은 `items`로 받는다. 폴더를 누르면 `onNavigate`를 호출하므로, 받아서 `path`와 `items`를 바꿔 넣는다. 작업은 넘긴 것만 나타난다. `onUpload`로 “업로드” 버튼과 파일을 놓는 드롭 영역, `onCreateFolder`로 “새 폴더”, `onRename`과 `onDelete`로 항목 메뉴의 “이름 바꾸기”와 “삭제”. 어느 것이든 실패했다는 문장(`{ error }`)을 돌려주면 창 안에 보여 주고 창을 닫지 않는다. 폴더를 옮기면 선택했던 항목은 선택이 풀리고, 포커스는 경로의 현재 폴더로 옮겨 간다.',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // 폴더의 내용을 읽고 바꾼다

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // 위에서부터 차례로 늘어놓은 폴더. 비어 있으면 맨 위
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // 경로에 있는 폴더라면 거기까지 돌아가고, 목록에 있는 폴더라면 한 단계 들어간다
        const index = path.findIndex((folder) => folder.id === id);
        const opened = items.find((item) => item.id === id);
        setPath(id === null ? [] : index >= 0 ? path.slice(0, index + 1) : opened ? [...path, { id, name: opened.name }] : path);
        setSearch('');
      }}
      items={items}
      loading={isLoading}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => window.open(\`/files/\${item.id}\`)}
      onUpload={uploads.start}
      uploads={uploads.items}
      onUploadCancel={uploads.cancel}
      onUploadRetry={uploads.retry}
      onUploadRemove={uploads.remove}
      // 실패했다는 문장을 돌려주면 창 안에 보여 주고 창을 닫지 않는다
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: '같은 이름의 폴더가 있습니다' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total }(바이트)
    />
  );
}`,
  },
  import: {
    title: 'CSV 가져오기',
    intro: '파일 선택 → 열 연결 → 내용 확인 → 완료, 이 네 단계로 진행하는 페이지. 가져올 대상의 항목을 `fields`로 넘기면, 파일의 머리글을 보고 열을 연결하고(`aliases`에 다른 이름을 쓸 수 있다), 필수 값과 `validate`로 행마다 확인한다. 수정이 필요한 행은 가져오기 전에 파일의 행 번호로 보여 준다. `onImport`에는 수정할 곳이 없는 행만, 항목의 `key`를 키로 삼은 형태로 넘긴다. 서버에서 거부한 행은 `failures`(넘긴 행 안에서의 위치와 이유)로 돌려주면 완료 단계에 나타난다. 파일은 브라우저 안에서 읽으며, 문자 인코딩(UTF-8·Shift_JIS·UTF-16)과 구분자(쉼표·탭·세미콜론)는 알아서 판별한다.',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: '회사명', required: true, aliases: ['회사', '상호'] },
  {
    key: 'email',
    label: '이메일 주소',
    aliases: ['이메일', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : '이메일 주소의 형식을 확인해 주세요'),
  },
  { key: 'seats', label: '좌석 수', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : '1 이상의 숫자를 입력해 주세요') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="고객 가져오기"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows는 [{ company: '한빛상회', email: '…', seats: '12' }, ...]. 값은 문자열 그대로 넘어온다
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: '가져오지 못했습니다. 잠시 후 다시 시도해 주세요.' };
        // 서버에서 거부한 행은 rows 안에서의 위치와 이유로 돌려준다
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">고객 목록으로</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'CSV 읽기와 쓰기',
    intro: '가져오기 페이지가 쓰는 읽기와 쓰기는 따로 떼어서도 쓸 수 있다. `readCsvFile`은 파일을, `parseCsv`는 문자열을 행의 배열로 만든다. `toCsv`는 행의 배열을 CSV 문자열로 만든다. 스프레드시트 프로그램에서 그대로 열 수 있도록 BOM과 CRLF를 붙이고, 수식으로 보이는 문자(`=` `+` `-` `@`)로 시작하는 칸은 앞에 작은따옴표를 하나 덧붙여 수식으로 실행되지 않게 한다.',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// 읽기: 따옴표 안의 쉼표와 줄바꿈을 읽고, 구분자는 첫 행에서 판별한다
parseCsv('회사명,메모\\n"청솔, 공업","첫째 줄\\n둘째 줄"');
// → [['회사명', '메모'], ['청솔, 공업', '첫째 줄\\n둘째 줄']]

// 파일에서 읽기: UTF-8로 읽을 수 없으면 Shift_JIS로 읽는다(encoding으로 바꿀 수 있다)
const rows = await readCsvFile(file);

// 내보내기: BOM과 CRLF를 붙이고, 수식으로 보이는 칸은 수식으로 실행되지 않게 한다
const csv = toCsv([
  ['회사명', '좌석 수'],
  ['한빛상회', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: '파일' },
    files: {
      description: '팀에서 공유하는 파일입니다.',
      names: {
        contracts: '계약서',
        design: '디자인',
        estimate: '견적서_2026년도.pdf',
        minutes: '정례 회의록.docx',
        storefront: '매장 외관.jpg',
        sales: '매출_10월.xlsx',
        memo: '메모.txt',
        nda: '비밀유지계약서.pdf',
        master: '기본계약서.pdf',
        logo: '로고.png',
        banner: '배너_가을.png',
      },
      types: { folder: '폴더', pdf: 'PDF', doc: '문서', image: '이미지', sheet: '스프레드시트', text: '텍스트', other: '파일' },
      download: '다운로드',
      downloaded: '“{0}” 다운로드를 시작했습니다(견본)',
      opened: '“{0}” 파일을 열었습니다(견본)',
      duplicate: '같은 이름의 항목이 있습니다',
      tooLarge: '20 MB를 초과했습니다',
    },
    import: {
      entry: 'CSV 가져오기',
      title: '고객 가져오기',
      description: 'CSV 파일에서 고객을 한꺼번에 등록합니다.',
      fields: { company: '회사명', email: '이메일 주소', plan: '요금제', seats: '좌석 수' },
      aliases: { company: ['회사', '상호', 'company'], email: ['이메일', 'email', 'e-mail'], seats: ['좌석', 'seats'] },
      emailInvalid: '이메일 주소의 형식을 확인해 주세요',
      planInvalid: 'Free·Pro·Business 중 하나를 입력해 주세요',
      seatsInvalid: '1 이상의 숫자를 입력해 주세요',
      duplicate: '같은 이름의 회사가 이미 등록되어 있습니다',
      newCompanies: ['새봄상사', '햇살공방'],
      back: '고객 목록으로',
    },
  },
  a11yCaption: '파일 관리와 CSV 가져오기의 동작',
} satisfies typeof ja;
