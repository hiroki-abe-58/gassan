import type ja from '../ja/creative';

export default {
  lead: '创作工具的页面。照片编辑是把裁剪、颜色调整、滤镜应用到 1 张照片上，然后保存。它用标签页和历史记录，把组件（`ImageCropper`、`ImageAdjustPanel`、`ImageFilterPicker`、`ImagePreview`、`ImageHistogram`）组合在一起。图片生成是把提示词和设置的表单、队列、结果列表组合在一起。重绘是在图片上涂抹范围，只让那一部分重新绘制，再对比前后（生成本身，两者都由使用方调用）。视频编辑是用 1 个值和历史记录，把预览、素材和字幕的面板、时间轴（`MediaTimeline`）、字幕编辑（`CaptionEditor`）组合在一起（视频的合成和导出，由使用方进行）。音频编辑同样是用 1 个值和历史记录，把时间轴、混音器（`Mixer`）、素材列表组合在一起（播放声音和导出，由使用方进行）。它们都放在应用外框（`AppShell`）里。',
  editor: {
    title: '照片编辑',
    intro:
      '`PhotoEditorPage` 把编辑保存为值（`PhotoEdits`：裁剪、调整、滤镜的 id），像素只在按下保存时才生成。看到的图片和保存的图片使用相同的算式。保存时，会把导出的图片（`Blob`）和编辑的值传给 `onSave`，所以是发送图片，还是只保留值、以后接着编辑，由使用方决定。在示例中，可以切换工具来编辑，并试试撤销和重做（即使保存，也不会发送到任何地方）。',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="编辑照片"
  breadcrumbs={[{ label: '照片', href: '/photos' }, { label: '编辑' }]}
  src={photo.url} // 如果是其他源，要能通过 CORS 读取
  alt={photo.alt}
  defaultValue={photo.edits} // 从上次保存的编辑接着做
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // 应用了编辑的图片
    await api.saveEdits(photo.id, edits); // 编辑的值（不改变原图）
  }}
  actions={<ButtonLink href="/photos">放弃</ButtonLink>}
/>`,
  },
  behavior: {
    title: '设计思路',
    body: [
      '工具是 3 个标签页（裁剪、调整、滤镜）。标签页放在标题栏里，图片和工具的面板排在它的下方。容器较宽时，调整和滤镜的面板会排到图片的旁边。DOM 的顺序在任何宽度下都相同。',
      '在裁剪的标签页中，图片会变成 `ImageCropper`（框、旋转、翻转、数值输入框）。比例从自由、1:1、4:3、16:9 中选择。可以用 `aspects` 更换选项，只传入 1 个时，会固定为该比例，不显示选项（头像的话只要 1:1）。',
      '在调整和滤镜的标签页中，图片会变成 `ImagePreview`。因为不重新生成像素，所以拖动滑块的过程中，图片也会当场变化。',
      '“查看原来的颜色”是每按一次就切换的按钮（`aria-pressed`）。按下期间，显示没有应用调整和滤镜的图片。裁剪会保留，所以图片的位置不会移动。值不会改变。更改值、撤销、重做或切换工具后，会回到未按下的状态。',
      '撤销和重做是标题旁边的按钮。连续移动同一个滑块的部分、连续移动框的部分，1 次就能撤销。旋转、翻转、滤镜、重置、选择比例，每次撤销 1 步（选择比例会和因此改变的框一起撤销）。没有可撤销的内容期间，会设为 `aria-disabled`，并保留焦点。撤销了、重做了，都会读出。',
      '直方图只在打开调整的标签页期间，从应用了编辑的图片来统计。对于无法读取像素的图片（其他源，且没有 CORS），图会保持为空。',
      '保存时，在按下按钮期间会显示为处理中，使其不能重复按下。`onSave` 返回 `error`，或者图片无法导出时，会把原因显示在页面上方，编辑则原样保留。',
      '保存之后跳转到哪里、是否显示通知，由使用方决定（页面不会跳转）。',
      '图层（`LayerPanel`）没有放进这个页面。处理叠加图片的画面，要组合组件来制作。涂抹要重绘的范围的画面，在下面的“重绘”一节。',
    ],
  },
  generation: {
    title: '图片生成',
    intro:
      '`GenerationStudioPage` 把提示词和设置（尺寸、张数、种子）的表单、队列（`GenerationQueue`）、结果列表（`ThumbnailGrid`）组合在 1 个页面里。页面不做生成。按下“生成”后，会把值（`GenerationRequest`）传给 `onGenerate`，由使用方调用自己的 API，再重新传入队列（`jobs`）和结果（`results`）。示例并不会真的生成。提交后队列会推进，并把准备好的图添加到结果里。',
    code: `import { Button, GenerationStudioPage } from '@genelab/gassan';

<GenerationStudioPage
  title="生成图片"
  sizes={[
    { id: '1024x1024', label: '正方形' },
    { id: '1536x1024', label: '横向' },
    { id: '1024x1536', label: '纵向' },
  ]}
  maxCount={4}
  onGenerate={async (request) => {
    // request: { prompt, negativePrompt, size, count, seed }。受理后即返回（不等待生成完成）
    const job = await api.generate(request);
    if (!job.ok) return { error: job.message };
    addJob(job);
  }}
  jobs={jobs} // [{ id, name, detail, status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
  results={images} // [{ id, src, fullSrc, alt, caption: '种子 1201' }, ...]
  resultActions={(image) => (
    <Button size="sm" aria-label={\`删除“\${image.alt}”\`} onClick={() => remove(image.id)}>
      删除
    </Button>
  )}
/>`,
  },
  generationBehavior: {
    title: '图片生成的设计思路',
    body: [
      '从上到下依次是设置的表单、队列、结果。容器较宽时，表单排在起始一侧，队列和结果排在它的旁边。DOM 的顺序在任何宽度下都相同。',
      '提示词为空（只有空白）时，不会提交，而是把焦点移回输入栏，并在输入栏上显示需要修改的地方。提交之前不会先责备用户。也可以用 ⌘ / Ctrl + Enter 提交。',
      '提示词和设置在提交之后也会保留。这是为了稍作修改后再次生成。',
      '尺寸的选项通过 `sizes` 传入（模型能生成哪些尺寸，组件库无从知道）。省略或只有 1 个时，不显示输入栏。张数最多到 `maxCount`（默认 4）。为 1 时，不显示输入栏。',
      '种子的输入栏留空时，表示“不指定”（`seed: null`）。输入相同的数字，可以重新生成相同的图片。如果模型不支持种子，用 `seed={false}` 去掉输入栏。“不希望出现的内容”（反向提示词）的输入栏，只在传入 `negativePrompt` 时才显示。',
      '`onGenerate` 只要在受理后返回即可（不必等待生成完成）。返回之前，按钮会显示为处理中，使其不能重复提交。返回 `error` 时，会把原因显示在表单上方。',
      '进度在队列中显示。生成完成的通知（“剩余 1 个”“全部完成”）由队列的摘要读出。`jobs` 在为空时也要传入（为了让实时播报区域从一开始就存在）。',
      '结果的图片会在格子中完整显示（不裁掉边缘）。按下图片，可以在查看器（`ImageViewer`）中查看大图。传入 `fullSrc` 后，查看器会使用它。正在查看的图片是用 id 记住的，所以即使查看期间有新的图片添加到前面，图片也不会换掉。',
      '针对每张图片的操作（保存、删除、以此为基础生成）通过 `resultActions` 传入。页面没有规定任何操作。',
      '涂抹要重绘的范围（`MaskPainter`）、前后对比（`ImageCompare`），没有放进这个页面。它们在下面的“重绘”一节。',
    ],
  },
  inpaint: {
    title: '重绘',
    intro:
      '`InpaintPage` 是重绘图片的一部分（inpainting）的页面。在图片上涂抹范围，写好提示词并按下“重绘”后，会把值（`InpaintRequest`：提示词和涂抹的范围）传给 `onGenerate`。页面不做生成。由使用方调用自己的 API，再通过 `result` 传入重绘后的图片，页面就会换成前后对比，可以选择采用，还是返回修改。示例并不会真的生成。只把涂抹的地方换成另一张图。',
    code: `import { useState } from 'react';
import { InpaintPage, renderMask, type InpaintResult } from '@genelab/gassan';

const [result, setResult] = useState<InpaintResult | null>(null);

<InpaintPage
  title="局部重绘"
  src={photo.url}
  alt={photo.alt}
  width={photo.width} // 图片的像素数
  height={photo.height}
  onGenerate={async ({ prompt, strokes }) => {
    // 如果 API 需要蒙版图片，就把涂抹的范围转成图片（涂抹的地方为白色，其余为黑色）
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
  onDiscard={() => setResult(null)} // 涂抹的范围和提示词会保留
/>`,
  },
  inpaintBehavior: {
    title: '重绘的设计思路',
    body: [
      '从上到下依次是涂抹区域、指示的表单。容器较宽时，表单会排到图片的旁边。DOM 的顺序在任何宽度下都相同。',
      '范围用 `MaskPainter` 涂抹（画笔、橡皮擦、粗细、撤销、重做。用键盘也能涂抹）。页面只把涂抹的笔画（`MaskStroke[]`）作为值来保存，不生成像素。需要蒙版图片时，在 `onGenerate` 里传给 `renderMask`。接收方的约定（黑白、透明、反转）在那里对齐。',
      '没有涂抹范围（只有橡皮擦的笔画也一样），或者提示词为空时，不会提交。会把焦点移到缺少的项里排在前面的那一个（涂抹区域在前），并显示原因。尝试提交之前不会先责备用户。也可以用 ⌘ / Ctrl + Enter 提交。',
      '提示词默认必填。如果像只是擦除涂抹的地方那样，只有范围就足够，就设为 `promptRequired={false}`。',
      '`onGenerate` 可以等到生成完成再返回。返回之前，按钮会显示为处理中，并且不能涂抹范围（以免提交的范围和看到的范围不一致）。返回 `error` 时，会把原因显示在表单上方。范围和提示词会保留。',
      '通过 `result` 传入重绘后的图片后，会显示前后对比（`ImageCompare`），取代涂抹区域和表单。对比的形状由图片的像素数（`width`、`height`）决定，与涂抹区域大小相同。即使显示的内容换了，图片的位置和大小也不会变。',
      '显示的内容一换，按下的按钮就会消失。换成对比后，把焦点移到标题；回到涂抹区域后，把焦点移到提示词。',
      '“返回修改”只调用 `onDiscard`。去掉 `result` 的是使用方，去掉后，会保留涂抹的范围和提示词，回到涂抹区域。可以把范围稍微扩大，再重绘一次。它和涂抹组件的“重做”（恢复已撤销的笔画）在用词上作了区分。',
      '“使用这张图片”会调用 `onAccept`。保存之后跳转到哪里、是否显示通知，由使用方决定（页面不会跳转）。返回 `error` 时，会把原因显示在对比的上方。',
    ],
  },
  video: {
    title: '视频编辑',
    intro:
      '`VideoEditorPage` 把视频的编辑保存为值（`VideoProject`：轨道和片段、字幕、标记）。页面不合成视频。值是一张“哪个素材、从哪里到哪里、在什么时候出现”的表，保存时会传给 `onSave`，由使用方根据这张表导出视频。预览时，直接播放 `src` 的视频，并把正在编辑的字幕叠加在上面。在示例中，可以移动、切开、添加片段，修改字幕和标记，并试试撤销和重做（即使保存，也不会发送到任何地方）。',
    code: `import { VideoEditorPage, formatCaptions, parseCaptions } from '@genelab/gassan';

<VideoEditorPage
  title="介绍视频"
  src={project.previewUrl} // 预览时播放的视频（原视频，或临时合成的视频）
  duration={project.duration} // 时间轴的总时长（秒）
  media={[
    { id: 'footage', title: '拍摄的视频', duration: 96, group: 'video' },
    { id: 'song', title: '曲子', duration: 180, group: 'audio' },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'video',
        title: '视频',
        group: 'video',
        // 从素材的第 12 秒开始，使用 5 秒
        clips: [{ id: 'opening', title: '片头', start: 0, duration: 5, mediaId: 'footage', offset: 12 }],
      },
      { id: 'music', title: '音乐', group: 'audio', clips: [] },
    ],
    captions: parseCaptions(project.vtt), // 来自字幕文件
    markers: [{ id: 'marker-1', time: 5, title: '正片' }],
  }}
  onSave={async ({ tracks, captions, markers }) => {
    // 保留值。导出成视频的是使用方（把这张表交给导出的处理）
    await api.saveProject(project.id, { tracks, markers, vtt: formatCaptions(captions) });
  }}
/>`,
  },
  videoBehavior: {
    title: '视频编辑的设计思路',
    body: [
      '从上到下依次是预览，以及素材和字幕的面板。它们的下方是时间轴，以及修改所选项目的地方。容器较宽时，面板会排到预览的旁边，高度与预览对齐（面板里面用自绘的滚动条滚动）。DOM 的顺序在任何宽度下都相同。',
      '时间轴是 `MediaTimeline`。片段可以拖动，或用 Alt + 方向键移动；选中后，可以用两端的手柄改变时长。“在播放位置分割”和“删除片段”（Delete / Backspace）也能使用。给轨道加上组（`group`）后，视频的片段不能移到声音的轨道。',
      '片段可以带有素材的 id（`mediaId`）和起始偏移（`offset`）。拖动起点一端时，起始偏移也会移动相同的量；分割后的后半段，带有往后推进了的起始偏移。素材（`media`）已知的片段，不能延长到素材之外（手柄会在那里停住）。给素材传入音频的峰值（`peaks`。可以用 `readAudioPeaks` 生成）后，会在片段里面绘制所使用部分的波形。',
      '素材列表的“添加”，会把片段添加到同一组的轨道上离播放位置最近的空位，并选中它。哪里都没有能放下的空位时，会把原因显示在页面上方。不传入 `media` 时，列表和标签页都不显示。',
      '字幕也会成为时间轴最上面的轨道。移动字幕的片段、拖动它的两端、分割或删除它，字幕行（`CaptionCue`）就会改变。文字在字幕的标签页（`CaptionEditor`）里修改，或者选中片段后在下方的输入栏里修改。与字幕文件之间，用 `parseCaptions` 和 `formatCaptions` 来回转换。',
      '预览的字幕写在 video 的文本轨道里。全屏时也会显示，外观遵循用户的字幕设置。没有文字的行，以及时间颠倒的行，不会显示。',
      '标记用时间轴的“添加标记”加在播放位置上。按下标记，就会移到那里，并可以在下方的输入栏里修改名称和时间。删除也从那里进行。删除后，把焦点移到输入栏的外框（不让焦点和消失的按钮一起丢失）。',
      '撤销和重做是标题旁边的按钮。用按键 1 个步长 1 个步长连续移动的部分、在同一个输入栏里连续输入的部分，1 次就能撤销。拖动移动的部分、分割、删除、添加，每次撤销 1 步。撤销了、重做了，都会读出。',
      '播放位置可以从预览、时间轴、字幕行的“跳到此处”、标记中的任何一处移动，各处都显示相同的位置。播放期间，它会跟着视频的进度（每秒数次）移动。',
      '保存时，在按下按钮期间会显示为处理中，使其不能重复按下。`onSave` 返回 `error`，或者失败时，会把原因显示在页面上方，编辑则原样保留。保存之后跳转到哪里、是否显示通知，由使用方决定（页面不会跳转）。',
      '这个页面不合成视频。如果想在预览中确认转场效果、音量、叠加，就由使用方制作临时的视频，传给 `src`。调节声音平衡的画面，在下面的“音频编辑”一节。',
    ],
  },
  audio: {
    title: '音频编辑',
    intro:
      '`AudioEditorPage` 把音频的编辑保存为值（`AudioProject`：轨道和片段、每条轨道的音量和声像、静音、独奏、总音量、标记）。页面不播放声音。值是一张“哪个素材、从哪里到哪里、在什么时候、以多大的音量播放”的表，每次改变时通过 `onValueChange` 通知，保存时会传给 `onSave`。播放声音和导出的是使用方（Web Audio 等），再由使用方把播放位置、是否正在播放、当前声音的大小重新传给页面。示例不播放声音。按下“播放”后，播放位置会前进，电平表会随着波形的高度跳动。',
    code: `import { useState } from 'react';
import { AudioEditorPage, mixerGain, readAudioPeaks, type AudioProject } from '@genelab/gassan';

// 波形在读取素材时先生成好（也可以在服务器上生成后传入）
const { peaks, duration } = await readAudioPeaks(voiceFile, { count: 600 });

const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);

<AudioEditorPage
  title="节目的音频"
  duration={project.duration} // 时间轴的总时长（秒）
  media={[
    { id: 'voice', title: '旁白', duration, peaks },
    { id: 'song', title: '曲子', duration: 180, peaks: songPeaks },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'voice',
        title: '旁白',
        volume: 0.9,
        pan: 0,
        muted: false,
        solo: false,
        // 从素材的第 3 秒开始，使用 6 秒
        clips: [{ id: 'intro', title: '前半段', start: 2, duration: 6, mediaId: 'voice', offset: 3 }],
      },
      { id: 'music', title: '音乐', volume: 0.5, pan: 0, muted: false, solo: false, clips: [] },
    ],
    markers: [{ id: 'marker-1', time: 12, title: '后半段' }],
    volume: 0.8, // 总音量
  }}
  onValueChange={(next: AudioProject) => {
    // 应用到正在播放的声音上。静音和独奏，由 mixerGain 汇总成音量
    for (const track of next.tracks) engine.setGain(track.id, mixerGain(track, next.tracks), track.pan);
    engine.setMasterGain(next.volume);
    engine.setClips(next.tracks);
  }}
  currentTime={time} // 播放期间，由使用方推进
  onSeek={(to) => {
    engine.seek(to);
    setTime(to);
  }}
  playing={playing}
  onPlayingChange={(next) => {
    if (next) engine.play(setTime); // 每前进一次，就让它通知位置
    else engine.pause();
    setPlaying(next);
  }}
  levels={meters} // { tracks: { voice: 0.4, music: 0.2 }, master: [0.5, 0.45] }
  onSave={async (value) => {
    await api.saveProject(project.id, value); // 保留值。导出成音频的是使用方
  }}
/>`,
  },
  audioBehavior: {
    title: '音频编辑的设计思路',
    body: [
      '从上到下依次是播放控制、时间轴、混音器、素材列表、修改所选项目的地方。容器较宽时，素材列表和修改所选项目的地方会排到混音器的旁边。DOM 的顺序在任何宽度下都相同。',
      '时间轴是 `MediaTimeline`。片段的移动方式、两端的拖动方式、分割、删除、标记，都与视频编辑相同（重新生成值的机制和历史记录，用的也是同一套）。片段可以带有素材的 id（`mediaId`）和起始偏移（`offset`），素材（`media`）已知的片段，不能延长到素材之外。',
      '给素材传入音频的峰值（`peaks`。可以用 `readAudioPeaks` 生成）后，会在片段里面绘制所使用部分的波形。切开、拖动两端、添加之后，显示的也是该片段所在部分的波形。波形只是装饰，不会读出（片段的名称和时间会读出）。',
      '混音器是 `Mixer`。每条轨道都有声像、音量、静音、独奏，最后排着总音量的通道（总音量的通道不显示声像、静音、独奏。其他轨道独奏时，它也不会停止发声）。值可以直接传给 `mixerGain`（静音时是 0；只要有任意一条轨道处于独奏，没有独奏的轨道就是 0）。',
      '电平表只在传入了 `levels` 的轨道和总输出上显示。页面不测量声音。由使用方从正在播放的声音中测量后传入（传入 2 个值时，是左右）。',
      '播放控制（播放、暂停、回到开头）只在传入 `onPlayingChange` 时才显示。是否正在播放，以及播放位置，页面都按传入的值来绘制（省略 `currentTime` 时，只有播放位置由页面持有）。用刻度、标记、“回到开头”移动位置时，会通过 `onSeek` 通知。',
      '素材列表的“添加”，会把片段添加到同一组的轨道上离播放位置最近的空位，并选中它。哪里都没有能放下的空位时，会把原因显示在页面上方。不传入 `media` 时，不显示列表。',
      '撤销和重做是标题旁边的按钮。连续移动同一个手柄（音量、声像）的部分、用按键 1 个步长 1 个步长连续移动的部分、在同一个输入栏里连续输入的部分，1 次就能撤销。静音、独奏、拖动移动的部分、分割、删除、添加，每次撤销 1 步。撤销了、重做了，都会读出。',
      '保存时，在按下按钮期间会显示为处理中，使其不能重复按下。`onSave` 返回 `error`，或者失败时，会把原因显示在页面上方，编辑则原样保留。保存之后跳转到哪里、是否显示通知，由使用方决定（页面不会跳转）。',
      '每个片段的音量、淡入淡出、效果，没有放进这个页面。从 1 段音频中选择范围并截取的画面，用 `Waveform` 来制作。',
    ],
  },
  a11yCaption: '创作工具页面的规范',
  samples: {
    nav: '照片编辑',
    title: '编辑照片',
    description: '裁剪，调整颜色，然后保存。',
    crumb: '照片',
    alt: '正在编辑的图。旋涡状的花纹',
    saved: '已保存（在这个示例中，不会发送到任何地方）',
    generation: {
      nav: '图片生成',
      title: '生成图片',
      description: '根据提示词生成图（这个示例并不会真的生成）。',
      prompt: '曼德博集合，海马谷，蓝色与金色',
      sizes: { square: '正方形', wide: '横向', tall: '纵向' },
      alts: ['集合的全貌', '海马谷', '分叉的末端', '象谷'],
      seed: '种子',
      remove: '删除',
      removeNames: ['删除“集合的全貌”', '删除“海马谷”', '删除“分叉的末端”', '删除“象谷”'],
    },
    inpaint: {
      nav: '重绘',
      title: '局部重绘',
      description: '只重绘涂抹的地方（这个示例并不会真的生成）。',
      prompt: '把涂抹的地方变成海马谷的花纹',
      alt: '要重绘的图。集合的全貌',
      resultAlt: '重绘后的图。只有涂抹的地方是海马谷的花纹',
      accepted: '已使用这张图片（在这个示例中，不会发送到任何地方）',
    },
    video: {
      nav: '视频编辑',
      title: '编辑视频',
      description: '切开，排列，加上字幕（这个示例不会合成视频）。',
      crumb: '视频',
      saved: '已保存（在这个示例中，不会发送到任何地方）',
      tracks: { video: '视频', voice: '旁白', music: '音乐' },
      clips: { opening: '片头', main: '正片' },
      media: { footage: '拍摄的视频', logo: '标志', voice: '旁白', music: '曲子' },
      captions: ['这是字幕的示例。', '移动播放位置，就会显示那个位置的字幕。', '字幕也可以在时间轴上移动。'],
      marker: '正片',
    },
    audio: {
      nav: '音频编辑',
      title: '编辑音频',
      description: '排列片段，调节音量的平衡（这个示例不会播放声音）。',
      crumb: '音频',
      saved: '已保存（在这个示例中，不会发送到任何地方）',
      tracks: { voice: '旁白', music: '音乐', effects: '音效' },
      clips: { intro: '前半段', outro: '后半段' },
      media: { voice: '旁白', music: '曲子', chime: '提示音' },
      marker: '后半段',
    },
  },
} satisfies typeof ja;
