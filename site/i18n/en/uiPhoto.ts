import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper is a component that sets the area to crop with a frame over the image. It also rotates the image in 90-degree steps and flips it horizontally and vertically. The cropped image is exported with renderImage (Canvas 2D; no dependency was added). To crop on the server, get the area in pixels with cropPixels.',
  cropper: {
    title: 'Crop, rotate and flip',
    intro:
      'In `ImageCropper`, you drag the crop area to move it and resize it with the handles on its corners and edges. Pass `aspect`, and the aspect ratio is locked. The value (`ImageCrop`) is a fraction (0 to 1) of the image after it has been rotated and flipped, so it does not depend on the pixel size of the image or on the size it is shown at.',
    exampleTitle: 'Choose an aspect ratio and crop',
    exampleDescription: 'Move the crop area and press “Crop and export”, and the cropped image appears below.',
  },
  avatar: {
    title: 'Round crop area',
    intro:
      '`shape="round"` locks the crop area to a square and shows it as a circle (for avatars). The value stays a rectangle, so cutting it into a circle is done where the image is shown. Set `rotate`, `flip` or `fields` to `false`, and those buttons or fields are not shown.',
    exampleTitle: 'Profile picture',
    exampleDescription: 'A small setup without the flip buttons and the number fields.',
  },
  render: {
    title: 'Exporting',
    body: [
      '`renderImage(source, options)` applies the crop, rotation and flip to the pixels and returns a `Blob`. `source` can be a URL, a `File` (`Blob`), an `img`, a `canvas` or an `ImageBitmap`.',
      '`type` and `quality` set the format, and `maxSize` sets the upper limit of the longer side. JPEG cannot hold transparency, so the background is filled with white (change it with `background`).',
      'An image from another origin can be exported only if it can be read with CORS. To show the same image in `ImageCropper`, pass `crossOrigin`.',
      'To crop on the server, get the area in pixels (from the top left of the image after it has been rotated and flipped) with `cropPixels(crop, width, height)`, and send it together with the rotation and flip.',
    ],
  },
  keys: {
    title: 'Keyboard interaction',
    intro: 'The crop area and the handles are all buttons. Move between them with Tab, and move them with the arrow keys.',
    tableCaption: 'Cropping keyboard interaction',
    head: { part: 'Part', key: 'Key', action: 'Action' },
    rows: [
      { part: 'Crop area', key: 'Arrow keys', action: 'Moves the crop area by 1% of the image' },
      { part: 'Corner and edge handles', key: 'Arrow keys', action: 'Moves that corner or edge by 1% of the image' },
      { part: 'Crop area and handles', key: 'Shift + arrow', action: 'Moves by 10%' },
      { part: 'Number fields', key: '↑ / ↓', action: 'Changes the value by 1 pixel' },
    ],
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'The crop area and the handles can be dragged. As a way to operate them without dragging, there are number fields for the position and size (WCAG 2.5.7). If you remove the fields (`fields={false}`), provide an alternative.',
      'Outside the crop area, the image is dimmed, to show what remains after cropping. While dragging, and while focus is on it, the rule-of-thirds lines are shown.',
      'The hit area of a handle is 48px, centered on the corner or edge. The mark is drawn inside the crop area, so the focus ring is not cut off even at the edge of the image.',
      'While `aspect` is passed, there are only the 4 corner handles. When the aspect ratio changes, the largest crop area of that ratio that fits in the image is placed in the center.',
      'When the image is rotated, the crop area rotates with it and keeps cropping the same part. While the aspect ratio is locked, it is adjusted to the largest crop area that fits the ratio in the orientation after rotating (a square stays as it is).',
      'Flipping mirrors the image horizontally or vertically in the orientation you see.',
      'After a change made with the keys or the buttons, the position and size of the area (in pixels) are announced.',
      'When the value does not fit the aspect ratio or the bounds of the image (the initial value, or when `aspect` changes), it is corrected to a value that fits and reported through `onValueChange`.',
      'Until the image has loaded, neither the crop area nor the number fields are shown (without the pixel size, the ratio cannot be calculated).',
    ],
  },
  codeCaption: 'Usage',
  code: `import { ImageCropper, renderImage, type ImageCrop } from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();

<ImageCropper
  label="Crop profile picture"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
/>

// Export the cropped image as JPEG (the longer side is at most 512 pixels)
const blob = await renderImage(file, { crop, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: 'How the photo editing components behave',
} satisfies typeof ja;
