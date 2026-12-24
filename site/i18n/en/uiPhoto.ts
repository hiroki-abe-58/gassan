import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper is a component that sets the area to crop with a frame over the image. It also rotates the image in 90-degree steps and flips it horizontally and vertically. Colors are set with the sliders of ImageAdjustPanel and the filters of ImageFilterPicker, and ImagePreview shows the result on the spot. The edited image is exported with renderImage (Canvas 2D; no dependency was added).',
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
  adjust: {
    title: 'Color adjustments',
    intro:
      '`ImageAdjustPanel` lays out sliders for brightness, contrast, saturation, warmth, tint, fade and sepia. In the value (`ImageAdjustments`), 0 means “no change” for every one of them. Pass it to `adjustments` of `ImagePreview`, and the result is shown on the spot, without rebuilding the pixels. `controls` sets which sliders are shown and in what order.',
    exampleTitle: 'Adjust with the sliders and export',
    exampleDescription: 'Move a slider, and the image above changes right away. Press “Adjust and export”, and an image with the same adjustments applied appears below.',
  },
  filters: {
    title: 'Filters',
    intro:
      '`ImageFilterPicker` lays out small copies of the image being edited and shows each one with a filter applied. A filter (`ImageFilter`) is a set of adjustments with a name. You can add your own filters to the 7 built-in ones (`IMAGE_FILTERS`).',
    exampleTitle: 'Choose a filter',
    exampleDescription: '“Dusk” is added to the 7 built-in ones.',
  },
  histogram: {
    title: 'Histogram',
    intro:
      '`ImageHistogram` draws the distribution of brightness. The horizontal axis runs from dark (left) to bright (right), and the vertical axis is the number of pixels of that brightness. The counting is done by `readImageHistogram`, on the image after the edits have been applied.',
    exampleTitle: 'Adjust while watching the distribution',
    exampleDescription: 'Raise the brightness, and the peak moves to the right; raise the contrast, and the peak spreads out to the left and right.',
  },
  render: {
    title: 'Exporting',
    body: [
      '`renderImage(source, options)` applies the crop, rotation, flip, color adjustments and filter to the pixels and returns a `Blob`. `source` can be a URL, a `File` (`Blob`), an `img`, a `canvas` or an `ImageBitmap`.',
      '`type` and `quality` set the format, and `maxSize` sets the upper limit of the longer side. JPEG cannot hold transparency, so the background is filled with white (change it with `background`).',
      'The color adjustments and the filters use the same formulas on screen (`ImagePreview`, `ImageCropper`) and in the export. What you see is exported as it is.',
      'An image from another origin can be exported only if it can be read with CORS. To show the same image in `ImageCropper` or `ImagePreview`, pass `crossOrigin`.',
      'To edit on the server, get the area in pixels (from the top left of the image after it has been rotated and flipped) with `cropPixels(crop, width, height)` and the color matrix (3 rows × 4 columns; colors are 0 to 1) with `imageColorMatrix(adjustments, filter)`, and send them.',
    ],
  },
  keys: {
    title: 'Keyboard interaction',
    intro: 'The crop area and the handles are all buttons. Move between them with Tab, and move them with the arrow keys. The adjustment sliders and the filters are native range and radio inputs.',
    tableCaption: 'Photo editing keyboard interaction',
    head: { part: 'Part', key: 'Key', action: 'Action' },
    rows: [
      { part: 'Crop area', key: 'Arrow keys', action: 'Moves the crop area by 1% of the image' },
      { part: 'Corner and edge handles', key: 'Arrow keys', action: 'Moves that corner or edge by 1% of the image' },
      { part: 'Crop area and handles', key: 'Shift + arrow', action: 'Moves by 10%' },
      { part: 'Number fields', key: '↑ / ↓', action: 'Changes the value by 1 pixel' },
      { part: 'Adjustment sliders', key: 'Arrow keys', action: 'Changes the value by 1' },
      { part: 'Adjustment sliders', key: 'Home / End', action: 'Sets the value to the minimum or maximum' },
      { part: 'Filters', key: 'Arrow keys', action: 'Moves to the adjacent filter and selects it' },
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
      'The color adjustments are limited to ones that can be expressed as a linear formula per pixel (a color matrix). The same matrix is applied on screen with an SVG filter and in the export with a calculation on the pixels.',
      'The order of application is filter → adjustments. Within the adjustments, it is sepia → saturation → warmth and tint → contrast → brightness → fade.',
      'Even at both ends (±100), the strength is one that leaves the image visible (brightness and contrast are 0.5 to 1.5 times).',
      'A slider centered on 0 is filled from 0 to the value (`origin` of `Modal.Slider`).',
      'The selected filter is indicated not only by color but also by a mark and the weight of its name.',
      'The histogram is exposed as an image, with the shares of shadows, midtones and highlights added as its description. The peaks of pixels clipped to pure black or pure white (both ends) are left out of the vertical scale.',
      '`ImageCropper` also takes `adjustments` and `filter` (you can set the crop with the adjusted colors still applied).',
    ],
  },
  codeCaption: 'Usage',
  code: `import {
  ImageAdjustPanel,
  ImageCropper,
  ImageFilterPicker,
  renderImage,
  type ImageAdjustments,
  type ImageCrop,
  type ImageFilter,
} from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();
const [adjustments, setAdjustments] = useState<ImageAdjustments>();
const [filter, setFilter] = useState<ImageFilter>();

<ImageCropper
  label="Crop profile picture"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
  adjustments={adjustments}
  filter={filter}
/>
<ImageFilterPicker label="Filter" src={url} onValueChange={(_id, next) => setFilter(next)} />
<ImageAdjustPanel label="Color adjustments" onValueChange={setAdjustments} />

// Export the edited image as JPEG (the longer side is at most 512 pixels)
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: 'How the photo editing components behave',
} satisfies typeof ja;
