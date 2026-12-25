import { useEffect, useRef, useState, type ReactNode } from 'react';

import {
  Button,
  GenerationStudioPage,
  InpaintPage,
  PhotoEditorPage,
  VideoEditorPage,
  renderMask,
  toast,
  type GenerationJob,
  type GenerationRequest,
  type InpaintRequest,
} from '@genelab/gassan';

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

/** 見本の動画（16 秒）の中の、字幕を出す時間。 */
const CAPTION_TIMES = [
  [0.5, 4.5],
  [5, 9.5],
  [10, 15.5],
] as const;

/** 見本の音の山（本物の音は読まない。式で、語り（間のある山）と曲（続く山）を作る）。 */
const wavePeaks = (count: number, spoken: boolean): number[] =>
  Array.from({ length: count }, (_, index) => {
    const beat = Math.abs(Math.sin(index * 0.37)) * (0.6 + 0.4 * Math.sin(index * 1.7));
    return spoken ? (Math.sin(index * 0.21) > -0.35 ? 0.15 + 0.75 * beat : 0.03) : 0.25 + 0.55 * beat;
  });
const VOICE_PEAKS = wavePeaks(48, true);
const MUSIC_PEAKS = wavePeaks(192, false);

/** 動画の編集。クリップを動かす・切る・足す、字幕とマーカーを直す、を試せる。動画は合成しない（試写は、元の動画のまま）。 */
export function VideoEditorContent(): ReactNode {
  const s = useT().creative.samples.video;
  return (
    <VideoEditorPage
      title={s.title}
      description={s.description}
      breadcrumbs={[{ label: s.crumb, href: preview('app-video-editor') }, { label: s.title }]}
      src={[
        { src: 'media/sample.webm', type: 'video/webm' },
        { src: 'media/sample.mp4', type: 'video/mp4' },
      ]}
      poster="media/sample.jpg"
      duration={16}
      media={[
        { id: 'footage', title: s.media.footage, duration: 16, group: 'video' },
        { id: 'logo', title: s.media.logo, duration: 3, group: 'video' },
        { id: 'voice', title: s.media.voice, duration: 4, group: 'audio', peaks: VOICE_PEAKS },
        { id: 'music', title: s.media.music, duration: 16, group: 'audio', peaks: MUSIC_PEAKS },
      ]}
      defaultValue={{
        tracks: [
          {
            id: 'video',
            title: s.tracks.video,
            group: 'video',
            clips: [
              { id: 'opening', title: s.clips.opening, start: 0, duration: 5, mediaId: 'footage', offset: 0 },
              { id: 'main', title: s.clips.main, start: 6, duration: 7, mediaId: 'footage', offset: 6 },
            ],
          },
          { id: 'voice', title: s.tracks.voice, group: 'audio', clips: [{ id: 'voice-1', title: s.media.voice, start: 1, duration: 4, mediaId: 'voice', offset: 0 }] },
          { id: 'music', title: s.tracks.music, group: 'audio', clips: [{ id: 'bgm', title: s.media.music, start: 0, duration: 16, mediaId: 'music', offset: 0 }] },
        ],
        captions: s.captions.map((text, index) => ({ id: `c${String(index + 1)}`, start: CAPTION_TIMES[index]?.[0] ?? 0, end: CAPTION_TIMES[index]?.[1] ?? 0, text })),
        markers: [{ id: 'marker-1', time: 6, title: s.marker }],
      }}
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

/** 描き直しの見本の絵（どちらも 1280 × 960）。塗った所だけ、2 枚目の図に替える。 */
const INPAINT = { before: 'media/photo-1.jpg', other: 'media/photo-2.jpg', width: 1280, height: 960 };

const picture = async (url: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(url)).blob());

/** 生成の代わり。マスクの絵（塗った所だけが白で、ほかは透ける）で 2 枚目を切り抜いて、元の絵の上に重ねる。 */
async function redraw(strokes: InpaintRequest['strokes']): Promise<Blob> {
  const { width, height } = INPAINT;
  const mask = await renderMask(strokes, { width, height, alpha: true });
  const [before, other, shape] = await Promise.all([picture(INPAINT.before), picture(INPAINT.other), createImageBitmap(mask)]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas is not available');
  context.drawImage(shape, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.drawImage(other, 0, 0, width, height);
  context.globalCompositeOperation = 'destination-over';
  context.drawImage(before, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The canvas could not be exported'))), 'image/jpeg', 0.9);
  });
}

/** 描き直し。本当には生成しない。塗った所だけを、別の図に替えて、前後を見比べる。 */
export function InpaintContent(): ReactNode {
  const s = useT().creative.samples.inpaint;
  const [result, setResult] = useState<string | null>(null);

  // 作った絵の URL は、替わるとき・離れるときに手放す
  useEffect(() => (result ? () => URL.revokeObjectURL(result) : undefined), [result]);

  return (
    <InpaintPage
      title={s.title}
      description={s.description}
      src={INPAINT.before}
      alt={s.alt}
      width={INPAINT.width}
      height={INPAINT.height}
      maxLength={400}
      defaultValue={{ prompt: s.prompt }}
      onGenerate={async ({ strokes }) => {
        await wait(900);
        setResult(URL.createObjectURL(await redraw(strokes)));
      }}
      result={result ? { src: result, alt: s.resultAlt } : null}
      onAccept={async () => {
        await wait(400);
        toast.success(s.accepted);
      }}
      onDiscard={() => setResult(null)}
    />
  );
}
