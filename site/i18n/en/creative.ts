import type ja from '../ja/creative';

export default {
  lead: 'The pages for creative tools. The photo editor applies a crop, color adjustments and a filter to one photo and saves it. It brings the components (`ImageCropper`, `ImageAdjustPanel`, `ImageFilterPicker`, `ImagePreview` and `ImageHistogram`) together with tabs and a history. Place it inside the app shell (`AppShell`).',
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
      'Layers (`LayerPanel`) and masks (`MaskPainter`) are not part of this page. Build a screen that handles stacked images, or one for painting the area to redraw, by combining the components.',
    ],
  },
  a11yCaption: 'How the photo editor page behaves',
  samples: {
    nav: 'Photo editor',
    title: 'Edit photo',
    description: 'Crop it, adjust the colors and save it.',
    crumb: 'Photos',
    alt: 'The image being edited. A swirling pattern',
    saved: 'Saved (this sample does not send it anywhere)',
  },
} satisfies typeof ja;
