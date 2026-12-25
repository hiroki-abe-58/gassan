import { useEffect, useRef, useState, type ReactNode } from 'react';

import { Button, GenerationStudioPage, PhotoEditorPage, toast, type GenerationJob, type GenerationRequest } from '@genelab/gassan';

import { useT } from '../i18n';
import { preview, wait } from './shared';

/** 写真の編集。切り抜き・調整・フィルターを試せる。保存しても、どこにも送らない。 */
export function PhotoEditorContent(): ReactNode {
  const s = useT().creative.samples;
  return (
    <PhotoEditorPage
      title={s.title}
      description={s.description}
      breadcrumbs={[{ label: s.crumb, href: preview('app-photo-editor') }, { label: s.title }]}
      src="media/photo-1.jpg"
      alt={s.alt}
      output={{ type: 'image/jpeg', quality: 0.9, maxSize: 1280 }}
      onSave={async () => {
        await wait(600);
        toast.success(s.saved);
      }}
    />
  );
}

/** 見本の絵（生成の代わりに、順に出す）。 */
const PICTURES = ['photo-1', 'photo-2', 'photo-3', 'photo-4'];

/** 見本の待ち行列の 1 件。でき上がったときに足す絵の数と、初めの絵の番号を持つ。 */
interface SampleJob extends GenerationJob {
  count: number;
  first: number;
  seed: number;
}

/** 見本の結果。文言は言語ごとなので、絵の番号で持つ。 */
interface SamplePicture {
  id: string;
  at: number;
  seed: number;
}

/** 画像の生成。本当には生成しない。頼むと、待ち行列が進んで、見本の絵が結果に足される。 */
export function GenerationStudioContent(): ReactNode {
  const s = useT().creative.samples.generation;
  const serial = useRef(2);
  const [jobs, setJobs] = useState<SampleJob[]>([]);
  const [pictures, setPictures] = useState<SamplePicture[]>([
    { id: 'p1', at: 1, seed: 1202 },
    { id: 'p0', at: 0, seed: 1201 },
  ]);

  // 待ち行列の先頭を、少しずつ進める。終わったら、行を「完了」にして（まとめが「すべて完了」と読まれる）、絵を結果の先頭に足す
  useEffect(() => {
    const active = jobs.find((job) => job.status === 'running') ?? jobs.find((job) => job.status === 'queued');
    if (!active) return undefined;
    const timer = setTimeout(() => {
      const progress = (active.progress ?? 0) + 0.25;
      if (progress < 1) {
        setJobs((current) => current.map((job) => (job.id === active.id ? { ...job, status: 'running', progress } : job)));
        return;
      }
      setJobs((current) => current.map((job) => (job.id === active.id ? { ...job, status: 'done', progress: undefined } : job)));
      setPictures((current) => [
        ...Array.from({ length: active.count }, (_, index) => ({ id: `${active.id}-${String(index)}`, at: (active.first + index) % PICTURES.length, seed: active.seed + index })),
        ...current,
      ]);
    }, 500);
    return () => clearTimeout(timer);
  }, [jobs]);

  const sizes = [
    { id: 'square', label: s.sizes.square },
    { id: 'wide', label: s.sizes.wide },
    { id: 'tall', label: s.sizes.tall },
  ];
  const generate = async (request: GenerationRequest): Promise<void> => {
    await wait(300);
    const number = serial.current;
    serial.current += request.count;
    const letters = [...request.prompt];
    setJobs((current) => [
      ...current,
      {
        id: `g${String(number)}`,
        name: letters.length > 16 ? `${letters.slice(0, 16).join('')}…` : request.prompt,
        detail: `${sizes.find((size) => size.id === request.size)?.label ?? ''} × ${String(request.count)}`,
        status: 'queued',
        count: request.count,
        first: number,
        // 決めていなければ、初めの 2 枚（1201・1202）の続きの数にする
        seed: request.seed ?? 1201 + number,
      },
    ]);
  };
  const drop = (id: string): void => setJobs((current) => current.filter((job) => job.id !== id));

  return (
    <GenerationStudioPage
      title={s.title}
      description={s.description}
      sizes={sizes}
      negativePrompt
      maxLength={400}
      defaultValue={{ prompt: s.prompt, count: 2 }}
      onGenerate={generate}
      jobs={jobs}
      onCancel={drop}
      onRemove={drop}
      results={pictures.map((picture) => {
        const name = PICTURES[picture.at] ?? 'photo-1';
        return { id: picture.id, src: `media/${name}.thumb.jpg`, fullSrc: `media/${name}.jpg`, alt: s.alts[picture.at] ?? '', caption: `${s.seed} ${String(picture.seed)}` };
      })}
      resultActions={(result) => (
        <Button
          size="sm"
          aria-label={s.removeNames[pictures.find((picture) => picture.id === result.id)?.at ?? 0]}
          onClick={() => setPictures((current) => current.filter((picture) => picture.id !== result.id))}
        >
          {s.remove}
        </Button>
      )}
    />
  );
}
