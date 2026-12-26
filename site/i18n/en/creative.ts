import type ja from '../ja/creative';

export default {
  lead: 'The pages for creative tools. The photo editor applies a crop, color adjustments and a filter to one photo and saves it. It brings the components (`ImageCropper`, `ImageAdjustPanel`, `ImageFilterPicker`, `ImagePreview` and `ImageHistogram`) together with tabs and a history. The image generation page brings together a form for the prompt and settings, a queue and a list of results. The redraw page lets people paint an area on an image, have only that area redrawn, and compare before and after (for both of these, your app calls the generation itself). The video editor brings a preview, the Media and Captions panel, a timeline (`MediaTimeline`) and a caption editor (`CaptionEditor`) together with one value and a history (compositing and exporting the video is done by your app). The audio editor brings a timeline, a mixer (`Mixer`) and the media list together in the same way, with one value and a history (playing and exporting the sound is done by your app). Place all of them inside the app shell (`AppShell`).',
  editor: {
    title: 'Photo editor',
    intro:
      '`PhotoEditorPage` holds the edits as a value (`PhotoEdits`: the crop, the adjustments and the id of the filter), and builds the pixels only when Save is pressed. The image you see and the image that is saved come from the same formula. On save, it passes the exported image (`Blob`) and the value of the edits to `onSave`, so whether to send the image, or to keep only the value and let people continue editing later, is up to your app. In the sample, you can switch tools, edit, and try Undo and Redo (saving does not send anything anywhere).',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="Edit photo"
  breadcrumbs={[{ label: 'Photos', href: '/photos' }, { label: 'Edit' }]}
  src={photo.url} // if it is on another origin, it must be readable with CORS
  alt={photo.alt}
  defaultValue={photo.edits} // continue from the edits saved before
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // the image with the edits applied
    await api.saveEdits(photo.id, edits); // the value of the edits (the original image is not changed)
  }}
  actions={<ButtonLink href="/photos">Cancel</ButtonLink>}
/>`,
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'The tools are 3 tabs (Crop, Adjust and Filters). The tabs sit in the heading bar, and the image and the tool panel are laid out below it. When the container is wide, the Adjust and Filters panels come beside the image. The DOM order is the same at every width.',
      'In the Crop tab, the image becomes an `ImageCropper` (the crop area, rotate, flip and the number fields). The aspect ratio is chosen from Free, 1:1, 4:3 and 16:9. `aspects` replaces the choices, and when only one is passed, the ratio is locked to it and the choices are not shown (for an avatar, 1:1 only).',
      'In the Adjust and Filters tabs, the image becomes an `ImagePreview`. The pixels are not rebuilt, so the image changes on the spot even while a slider is being dragged.',
      '“Show original colors” is a button that toggles on each press (`aria-pressed`). While it is pressed, the image is shown without the adjustments and the filter. The crop is kept, so the image does not move. The value is not changed. Changing a value, undoing, redoing or switching tools releases the button.',
      'Undo and Redo are buttons beside the heading. Moving the same slider several times in a row, or moving the crop area several times in a row, is undone in one step. Rotate, flip, a filter, a reset and an aspect ratio choice are undone one at a time (the aspect ratio choice is undone together with the crop area it changed). While there is nothing to undo or redo, the button gets `aria-disabled` and keeps focus. An undo or a redo is announced.',
      'The histogram is counted from the image with the edits applied, only while the Adjust tab is open. For an image whose pixels cannot be read (on another origin, without CORS), the chart is left empty.',
      'While saving, the button shows a busy state so that it cannot be pressed twice. When `onSave` returns `error`, or the image could not be exported, the reason is shown at the top of the page and the edits are kept as they are.',
      'Where to go after saving, and whether to show a notification, is up to your app (the page does not navigate).',
      'Layers (`LayerPanel`) are not part of this page. Build a screen that handles stacked images by combining the components. The screen for painting the area to redraw is below, under “Redraw”.',
    ],
  },
  generation: {
    title: 'Image generation',
    intro:
      '`GenerationStudioPage` brings a form for the prompt and settings (size, number of images and seed), a queue (`GenerationQueue`) and a list of results (`ThumbnailGrid`) together in one page. The page does not generate anything. On “Generate”, it passes the value (`GenerationRequest`) to `onGenerate`, so your app calls its own API and passes the queue (`jobs`) and the results (`results`) back in. The sample does not really generate anything. Request a generation, and the queue advances and prepared images are added to the results.',
    code: `import { Button, GenerationStudioPage } from '@genelab/gassan';

<GenerationStudioPage
  title="Create images"
  sizes={[
    { id: '1024x1024', label: 'Square' },
    { id: '1536x1024', label: 'Landscape' },
    { id: '1024x1536', label: 'Portrait' },
  ]}
  maxCount={4}
  onGenerate={async (request) => {
    // request: { prompt, negativePrompt, size, count, seed }. Return once it is accepted (do not wait for the result)
    const job = await api.generate(request);
    if (!job.ok) return { error: job.message };
    addJob(job);
  }}
  jobs={jobs} // [{ id, name, detail, status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
  results={images} // [{ id, src, fullSrc, alt, caption: 'Seed 1201' }, ...]
  resultActions={(image) => (
    <Button size="sm" aria-label={\`Delete “\${image.alt}”\`} onClick={() => remove(image.id)}>
      Delete
    </Button>
  )}
/>`,
  },
  generationBehavior: {
    title: 'Design decisions for image generation',
    body: [
      'From the top: the settings form, the queue and the results. When the container is wide, the form comes on the start side, and the queue and the results sit beside it. The DOM order is the same at every width.',
      'When the prompt is empty (only whitespace), the form is not submitted: focus returns to the field, and what to fix is shown on the field. Nothing is flagged before a submit. ⌘ / Ctrl + Enter also submits.',
      'The prompt and the settings stay after a submit, so that they can be changed a little and generated again.',
      'Pass the size choices with `sizes` (the library cannot know which sizes a model can produce). When it is omitted or has only one choice, the field is not shown. The number of images goes up to `maxCount` (4 by default). When it is 1, the field is not shown.',
      'The seed field means “not set” while it is left empty (`seed: null`). Entering the same number makes the same image again. For a model that does not take a seed, remove the field with `seed={false}`. The “Things to leave out” field (the negative prompt) is shown only when `negativePrompt` is passed.',
      '`onGenerate` only needs to return once the request is accepted (it does not have to wait for the result). Until it returns, the button shows a busy state so that the form cannot be submitted twice. When it returns `error`, the reason is shown above the form.',
      'Progress is shown in the queue. The news that something has finished (“1 remaining”, “All done”) is announced by the queue’s summary. Pass `jobs` even when it is empty (so that the live region is in place from the start).',
      'A result image is shown whole inside its cell (the edges are not cropped). Press an image to view it large in the viewer (`ImageViewer`). When `fullSrc` is passed, the viewer uses it instead. The image being viewed is remembered by id, so it does not change even when new images are added in front of it while it is being viewed.',
      'Pass the actions for each image (save, delete, generate from this one) with `resultActions`. The page does not decide any of them.',
      'Painting the area to redraw (`MaskPainter`) and comparing before and after (`ImageCompare`) are not part of this page. They are below, under “Redraw”.',
    ],
  },
  inpaint: {
    title: 'Redraw',
    intro:
      '`InpaintPage` is a page for redrawing part of an image (inpainting). Paint an area on the image, write a prompt and press “Redraw”, and it passes the value (`InpaintRequest`: the prompt and the painted area) to `onGenerate`. The page does not generate anything. Your app calls its own API and passes the redrawn image with `result`; the page then switches to a before-and-after comparison, where people choose to use the image or to go back and edit. The sample does not really generate anything. It only replaces the painted part with another image.',
    code: `import { useState } from 'react';
import { InpaintPage, renderMask, type InpaintResult } from '@genelab/gassan';

const [result, setResult] = useState<InpaintResult | null>(null);

<InpaintPage
  title="Redraw part of the image"
  src={photo.url}
  alt={photo.alt}
  width={photo.width} // the pixel size of the image
  height={photo.height}
  onGenerate={async ({ prompt, strokes }) => {
    // if the API needs a mask image, render the painted area as an image (white where painted, black elsewhere)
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
  onDiscard={() => setResult(null)} // the painted area and the prompt are kept
/>`,
  },
  inpaintBehavior: {
    title: 'Design decisions for redraw',
    body: [
      'From the top: the painting surface and the instructions form. When the container is wide, the form comes beside the image. The DOM order is the same at every width.',
      'The area is painted with `MaskPainter` (brush, eraser, size, Undo and Redo; it can also be painted with the keyboard). The page only holds the painted strokes (`MaskStroke[]`) as a value and does not build any pixels. When a mask image is needed, pass the strokes to `renderMask` inside `onGenerate`. That is also the place to match what the receiving side expects (black and white, transparency, inverted).',
      'When no area is painted (eraser strokes alone count as none) or the prompt is empty, the form is not submitted. Focus moves to what is missing (to the painting surface, which comes first, when both are), and the reason is shown. Nothing is flagged before a submit is attempted. ⌘ / Ctrl + Enter also submits.',
      'The prompt is required by default. When the area alone is enough, as when the painted part is simply to be erased, set `promptRequired={false}`.',
      '`onGenerate` may wait until the result is ready. Until it returns, the button shows a busy state and the area cannot be painted (so that the area that was sent and the area on screen do not drift apart). When it returns `error`, the reason is shown above the form. The area and the prompt are kept.',
      'When the redrawn image is passed with `result`, a before-and-after comparison (`ImageCompare`) is shown in place of the painting surface and the form. The shape of the comparison is decided from the pixel size of the image (`width` and `height`), so that it is the same size as the painting surface. The position and the size of the image do not change when the view is swapped.',
      'When the view is swapped, the button that was pressed disappears. Focus moves to the heading when the comparison appears, and to the prompt when the painting surface comes back.',
      '“Go back and edit” only calls `onDiscard`. Removing `result` is up to your app; once it is removed, the page returns to the painting surface with the painted area and the prompt kept. The area can be widened a little and redrawn again. The wording is kept distinct from “Redo” in the painting component (which restores a stroke that was undone).',
      '“Use this image” calls `onAccept`. Where to go after saving, and whether to show a notification, is up to your app (the page does not navigate). When it returns `error`, the reason is shown above the comparison.',
    ],
  },
  video: {
    title: 'Video editor',
    intro:
      '`VideoEditorPage` holds the video edit as a value (`VideoProject`: tracks and clips, captions and markers). The page does not composite the video. The value is a table of “which media, from where to where, shown when”, and it is passed to `onSave` on save, so your app exports the video from that table. The preview plays the video in `src` as it is, with the captions being edited laid over it. In the sample, you can move, cut and add clips, edit captions and markers, and try Undo and Redo (saving does not send anything anywhere).',
    code: `import { VideoEditorPage, formatCaptions, parseCaptions } from '@genelab/gassan';

<VideoEditorPage
  title="Intro video"
  src={project.previewUrl} // the video played in the preview (the original video, or a draft composite)
  duration={project.duration} // the length of the whole timeline (seconds)
  media={[
    { id: 'footage', title: 'Footage', duration: 96, group: 'video' },
    { id: 'song', title: 'Song', duration: 180, group: 'audio' },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'video',
        title: 'Video',
        group: 'video',
        // use 5 seconds of the media, starting at its 12-second mark
        clips: [{ id: 'opening', title: 'Opening', start: 0, duration: 5, mediaId: 'footage', offset: 12 }],
      },
      { id: 'music', title: 'Music', group: 'audio', clips: [] },
    ],
    captions: parseCaptions(project.vtt), // from a caption file
    markers: [{ id: 'marker-1', time: 5, title: 'Main part' }],
  }}
  onSave={async ({ tracks, captions, markers }) => {
    // keep the value. Exporting it to a video is up to your app (pass this table to your export process)
    await api.saveProject(project.id, { tracks, markers, vtt: formatCaptions(captions) });
  }}
/>`,
  },
  videoBehavior: {
    title: 'Design decisions for the video editor',
    body: [
      'From the top: the preview and the Media and Captions panel. Below them, the timeline and the place to edit what is selected. When the container is wide, the panel comes beside the preview and matches its height (the inside of the panel scrolls with a custom-drawn scrollbar). The DOM order is the same at every width.',
      'The timeline is a `MediaTimeline`. Move a clip by dragging it or with Alt + the arrow keys; select it, and the handles at both ends change its length. “Split at playhead” and “Delete clip” (Delete / Backspace) are available too. Give tracks a group (`group`), and a video clip cannot be moved to an audio track.',
      'A clip can hold the id of its media (`mediaId`) and an offset into it (`offset`). Dragging the start edge moves the offset by the same amount, and the second half of a split clip gets the offset moved forward. A clip whose media (`media`) is known cannot be extended beyond the media (the handle stops there). Pass the media its audio peaks (`peaks`; `readAudioPeaks` can make them), and each clip draws the waveform of the part it uses.',
      '“Add” in the media list adds a clip to the gap nearest the playback position on a track in the same group, and selects it. When there is no gap anywhere that it fits in, the reason is shown at the top of the page. When `media` is not passed, neither the list nor the tabs are shown.',
      'The captions are also the top track of the timeline. Moving a caption clip, dragging its ends, splitting it or deleting it changes the caption rows (`CaptionCue`). Edit the text in the Captions tab (`CaptionEditor`), or select the clip and use the field below. To go to and from caption files, use `parseCaptions` and `formatCaptions`.',
      'The captions in the preview are written to a text track of the video. They show in fullscreen too, and their appearance follows the viewer’s caption settings. Rows with no text and rows whose times are reversed are not shown.',
      'A marker is added at the playback position with “Add marker” in the timeline. Press a marker, and the playback position moves there and its name and time can be edited in the fields below. Deleting it is done from there too. After a delete, focus moves to the section that holds the fields (so that focus is not lost along with the button that disappeared).',
      'Undo and Redo are buttons beside the heading. Moving one step at a time with the keys several times in a row, or typing in the same field several times in a row, is undone in one step. A drag, a split, a delete and an add are undone one at a time. An undo or a redo is announced.',
      'The playback position can be moved from the preview, the timeline, “Go to” on a caption row or a marker, and all of them show the same position. During playback, it follows the progress of the video (a few times a second).',
      'While saving, the button shows a busy state so that it cannot be pressed twice. When `onSave` returns `error` or fails, the reason is shown at the top of the page and the edits are kept as they are. Where to go after saving, and whether to show a notification, is up to your app (the page does not navigate).',
      'This page does not composite the video. To check transitions, volume and overlays in the preview, make a draft video in your app and pass it to `src`. The screen for balancing the sound is below, under “Audio editor”.',
    ],
  },
  audio: {
    title: 'Audio editor',
    intro:
      '`AudioEditorPage` holds the audio edit as a value (`AudioProject`: tracks and clips, the volume, pan, mute and solo of each track, the master volume and markers). The page does not play any sound. The value is a table of “which media, from where to where, played when and at what volume”; every change is reported through `onValueChange`, and the value is passed to `onSave` on save. Playing and exporting the sound is up to your app (with Web Audio, for example), which passes the playback position, whether it is playing and the current levels back in to the page. The sample plays no sound. Press Play, and the playback position advances and the meters move with the height of the waveform.',
    code: `import { useState } from 'react';
import { AudioEditorPage, mixerGain, readAudioPeaks, type AudioProject } from '@genelab/gassan';

// make the waveform when the media is loaded (it can also be made on the server and passed in)
const { peaks, duration } = await readAudioPeaks(voiceFile, { count: 600 });

const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);

<AudioEditorPage
  title="Episode audio"
  duration={project.duration} // the length of the whole timeline (seconds)
  media={[
    { id: 'voice', title: 'Narration', duration, peaks },
    { id: 'song', title: 'Song', duration: 180, peaks: songPeaks },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'voice',
        title: 'Narration',
        volume: 0.9,
        pan: 0,
        muted: false,
        solo: false,
        // use 6 seconds of the media, starting at its 3-second mark
        clips: [{ id: 'intro', title: 'First half', start: 2, duration: 6, mediaId: 'voice', offset: 3 }],
      },
      { id: 'music', title: 'Music', volume: 0.5, pan: 0, muted: false, solo: false, clips: [] },
    ],
    markers: [{ id: 'marker-1', time: 12, title: 'Second half' }],
    volume: 0.8, // the master volume
  }}
  onValueChange={(next: AudioProject) => {
    // apply it to the sound that is playing. mixerGain folds mute and solo into the volume
    for (const track of next.tracks) engine.setGain(track.id, mixerGain(track, next.tracks), track.pan);
    engine.setMasterGain(next.volume);
    engine.setClips(next.tracks);
  }}
  currentTime={time} // during playback, your app advances it
  onSeek={(to) => {
    engine.seek(to);
    setTime(to);
  }}
  playing={playing}
  onPlayingChange={(next) => {
    if (next) engine.play(setTime); // have it report the position each time it advances
    else engine.pause();
    setPlaying(next);
  }}
  levels={meters} // { tracks: { voice: 0.4, music: 0.2 }, master: [0.5, 0.45] }
  onSave={async (value) => {
    await api.saveProject(project.id, value); // keep the value. Exporting it to audio is up to your app
  }}
/>`,
  },
  audioBehavior: {
    title: 'Design decisions for the audio editor',
    body: [
      'From the top: the transport, the timeline, the mixer, the media list and the place to edit what is selected. When the container is wide, the media list and the place to edit what is selected come beside the mixer. The DOM order is the same at every width.',
      'The timeline is a `MediaTimeline`. Moving a clip, dragging its ends, splitting, deleting and markers all work the same as in the video editor (the logic that rebuilds the value and the history are the same ones too). A clip can hold the id of its media (`mediaId`) and an offset into it (`offset`), and a clip whose media (`media`) is known cannot be extended beyond the media.',
      'Pass the media its audio peaks (`peaks`; `readAudioPeaks` can make them), and each clip draws the waveform of the part it uses. After a cut, a drag on an end or an add, it is still the waveform of the part that clip uses. The waveform is decorative and is not read out (the name and the times of a clip are).',
      'The mixer is a `Mixer`. Each track has pan, volume, mute and solo, and the channel for the master volume comes last (the master shows no pan, mute or solo, and is not silenced by another solo). The values can be passed to `mixerGain` as they are (0 when muted; when any track is soloed, the tracks that are not soloed are 0).',
      'A meter is shown only for the tracks, and the master, that `levels` has a value for. The page does not measure the sound. Your app measures it from the sound that is playing and passes it in (pass two values, and they are left and right).',
      'The transport (Play, Pause and “Back to start”) is shown only when `onPlayingChange` is passed. The page draws both whether it is playing and the playback position from the values it is passed (leave `currentTime` out, and the page holds the playback position, and only that, itself). Moving the position with the ruler, a marker or “Back to start” is reported through `onSeek`.',
      '“Add” in the media list adds a clip to the gap nearest the playback position on a track in the same group, and selects it. When there is no gap anywhere that it fits in, the reason is shown at the top of the page. When `media` is not passed, the list is not shown.',
      'Undo and Redo are buttons beside the heading. Moving the same thumb (volume or pan) several times in a row, moving one step at a time with the keys several times in a row, or typing in the same field several times in a row, is undone in one step. A mute, a solo, a drag, a split, a delete and an add are undone one at a time. An undo or a redo is announced.',
      'While saving, the button shows a busy state so that it cannot be pressed twice. When `onSave` returns `error` or fails, the reason is shown at the top of the page and the edits are kept as they are. Where to go after saving, and whether to show a notification, is up to your app (the page does not navigate).',
      'Per-clip volume, fades and effects are not part of this page. To build a screen that selects a range of a single piece of audio and cuts it out, use `Waveform`.',
    ],
  },
  a11yCaption: 'How the creative tool pages behave',
  samples: {
    nav: 'Photo editor',
    title: 'Edit photo',
    description: 'Crop it, adjust the colors and save it.',
    crumb: 'Photos',
    alt: 'The image being edited. A swirling pattern',
    saved: 'Saved (this sample does not send it anywhere)',
    generation: {
      nav: 'Image generation',
      title: 'Create images',
      description: 'Create images from a prompt (this sample does not really generate anything).',
      prompt: 'Mandelbrot set, seahorse valley, blue and gold',
      sizes: { square: 'Square', wide: 'Landscape', tall: 'Portrait' },
      alts: ['The whole set', 'Seahorse valley', 'A branching tip', 'Elephant valley'],
      seed: 'Seed',
      remove: 'Delete',
      removeNames: ['Delete “The whole set”', 'Delete “Seahorse valley”', 'Delete “A branching tip”', 'Delete “Elephant valley”'],
    },
    inpaint: {
      nav: 'Redraw',
      title: 'Redraw part of the image',
      description: 'Redraw only the painted part (this sample does not really generate anything).',
      prompt: 'Turn the painted part into the seahorse valley pattern',
      alt: 'The image to redraw. The whole set',
      resultAlt: 'The redrawn image. Only the painted part has the seahorse valley pattern',
      accepted: 'Now using this image (this sample does not send it anywhere)',
    },
    video: {
      nav: 'Video editor',
      title: 'Edit video',
      description: 'Cut, arrange and add captions (this sample does not composite the video).',
      crumb: 'Videos',
      saved: 'Saved (this sample does not send it anywhere)',
      tracks: { video: 'Video', voice: 'Narration', music: 'Music' },
      clips: { opening: 'Opening', main: 'Main part' },
      media: { footage: 'Footage', logo: 'Logo', voice: 'Narration', music: 'Song' },
      captions: ['This is a sample caption.', 'Move the playback position, and the caption at that position appears.', 'Captions can also be moved on the timeline.'],
      marker: 'Main part',
    },
    audio: {
      nav: 'Audio editor',
      title: 'Edit audio',
      description: 'Arrange clips and balance the volume (this sample plays no sound).',
      crumb: 'Audio',
      saved: 'Saved (this sample does not send it anywhere)',
      tracks: { voice: 'Narration', music: 'Music', effects: 'Sound effects' },
      clips: { intro: 'First half', outro: 'Second half' },
      media: { voice: 'Narration', music: 'Song', chime: 'Chime' },
      marker: 'Second half',
    },
  },
} satisfies typeof ja;
