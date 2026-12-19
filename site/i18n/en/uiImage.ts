import type ja from '../ja/uiImage';

export default {
  lead: 'ImageZoom, ImageViewer and ImageCompare are components for looking at an image up close, paging through several, and comparing two. Use them on screens that need to show the detail of an image, such as product photos, drawings, inspection images and before-and-after edits.',
  zoom: {
    title: 'Zoomable image',
    intro: '`ImageZoom` puts the image inside a scrollable viewport. Zoom with the buttons, the keys, a double-click or double-tap, Ctrl and the wheel, or two fingers. A zoomed image is moved by scrolling (touch, the wheel, the keys and the scrollbar all work as they are).',
    exampleTitle: 'Look at the detail',
    exampleDescription: 'Double-click or double-tap the image, and it zooms to 2× around that point. Do it again, and it fits the view again.',
  },
  viewer: {
    title: 'Image viewer',
    intro: '`ImageViewer` shows images one at a time in a modal that fills the window. `index` sets which image is shown. With several images, move between them with “Previous / Next”, the arrow keys or a swipe. Each image can be zoomed just as in `ImageZoom`.',
    exampleTitle: 'Open from thumbnails',
    exampleDescription: 'The viewer starts at the image whose thumbnail was pressed. On close, focus returns to that thumbnail.',
  },
  compare: {
    title: 'Before/after comparison',
    intro: '`ImageCompare` stacks two images and shows one on each side of a divider. It suits screens that compare a before and an after, such as photo correction, restoration and design changes.',
    exampleTitle: 'Before and after color grading',
    exampleDescription: 'Press anywhere on the image, and the divider moves there. The text of the tags can be changed for each image.',
  },
  keys: {
    title: 'Keyboard interaction',
    intro: 'The keys work only while focus is inside the component. Typing elsewhere on the page does not move the image.',
    tableCaption: 'Image component keyboard interaction',
    head: { part: 'Component', key: 'Key', action: 'Action' },
    rows: [
      { part: 'ImageZoom', key: '+ / -', action: 'Zooms in / out (by 1.5× each time)' },
      { part: 'ImageZoom', key: '0', action: 'Fit to view' },
      { part: 'ImageZoom', key: 'Arrows / Space', action: 'Scrolls the viewport of a zoomed image' },
      { part: 'ImageViewer', key: '← / →', action: 'Previous / next image' },
      { part: 'ImageViewer', key: 'Home / End', action: 'First / last image' },
      { part: 'ImageViewer', key: 'Esc', action: 'Closes the viewer' },
      { part: 'ImageCompare', key: '← / →', action: 'Moves the divider by 1%' },
      { part: 'ImageCompare', key: 'Home / End', action: 'Moves the divider to either end' },
    ],
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'Zooming only changes the size of the image. Moving it is the browser’s own scrolling, so touch, the wheel, a trackpad, the keys, the scrollbar and momentum all work as they are.',
      'However you zoom, the part of the image under the pointer does not move. With two fingers, the point midway between them stays in place; with the buttons and the keys, the center of the viewport does.',
      'The plain wheel is not used for zooming, so that someone scrolling the page over the image is not stopped by a zoom. To zoom with the wheel, hold Ctrl (⌘ on Mac). Pinching on a trackpad zooms too.',
      'Pinching and dragging have alternatives in the buttons and scrolling. People who cannot use two fingers can do the same things.',
      'The viewer loads only the current image and its two neighbors. Until it is opened, it loads no image at all. Images that are not in view cannot be reached with Tab or by a screen reader.',
      'When the viewer opens, focus goes into the row of images, so the arrow keys move between images right away. While an image is zoomed, the arrow keys on its viewport scroll the viewport and do not change the image.',
      'The divider of the before/after comparison is a slider laid over the whole image. Screen readers announce how much of each image is showing, in words such as “Before 40%, After 60%”.',
      'In right-to-left languages, the “Before” image of the comparison is on the right.',
      'Always pass alternative text (alt) for an image. Pass the width and height (width, height) too, and the space is reserved before the image loads, so the page does not shift when it does.',
    ],
  },
  codeCaption: 'Usage',
  code: "import { ImageCompare, ImageViewer, ImageZoom } from '@genelab/gassan';\n\n<ImageZoom src=\"/media/floor-plan.png\" alt=\"First-floor plan\" width={1600} height={1200} />\n\nconst [open, setOpen] = useState(false);\nconst [index, setIndex] = useState(0);\n\n<ImageViewer\n  open={open}\n  onOpenChange={setOpen}\n  label=\"Product photos\"\n  images={[\n    { src: '/media/front.jpg', alt: 'Front', caption: 'From the front', width: 1600, height: 1200 },\n    { src: '/media/side.jpg', alt: 'Side', width: 1600, height: 1200 },\n  ]}\n  index={index}\n  onIndexChange={setIndex}\n/>\n\n<ImageCompare\n  label=\"Color grading\"\n  before={{ src: '/media/raw.jpg', alt: 'The photo before grading' }}\n  after={{ src: '/media/graded.jpg', alt: 'The photo after grading' }}\n/>",
  a11yCaption: 'How the image components behave',
} satisfies typeof ja;
