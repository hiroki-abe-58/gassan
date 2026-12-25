import type ja from '../ja/uiGeneration';

export default {
  lead: 'Components for generative AI creation screens: a queue of the generations that were requested, and a grid of thumbnails for the finished images. Your app holds the contents of both. The components do not generate anything; they only render, and clean up after something is pressed or disappears.',
  queue: {
    title: 'Generation queue',
    intro: '`GenerationQueue` lists the requested generations, one per row, and writes the number remaining and the number failed to a live region. The rows are built the same way as in `UploadList`: pass each one’s status (`status`) and progress (`progress`, from 0 to 1).',
    exampleTitle: 'Request three',
    exampleDescription: 'They run one at a time, and the second fails partway through. Try a failed row again with “Retry”. “×” cancels a row that is waiting or generating, and removes a row that has finished.',
    notes: [
      'The row’s name (`name`) also goes into the names of its buttons (“Cancel generation of Night harbor”). Do not put the whole prompt in it; keep it short, such as the opening words or a title.',
      'While the progress is unknown, do not pass `progress`. The line sweeps along the track to show that the amount done is unknown, and the status is written in words.',
      'The summary says how many have not finished yet, as in “2 remaining, 1 failed”. Whether to keep the finished rows, or to move them to a list of results and remove the rows, is up to your app.',
      'Keep the live region in place even when the list is empty. On a screen where the queue comes and goes, do not unmount the component; pass an empty `items` instead (a live region added later may not be announced).',
    ],
  },
  thumbnails: {
    title: 'Thumbnail grid',
    intro: '`ThumbnailGrid` lays images out in a grid that fits the width of the container. Besides generated images, it can be used for a photo library or a list of assets. Pass `onOpen`, and each image becomes a button that reports the index of the image that was pressed.',
    exampleTitle: 'Open and delete images',
    exampleDescription: 'Press an image, and the viewer opens at that image. Press “Delete”, and the cell disappears and focus moves to the image now in the same position.',
    notes: [
      'The name of an image’s button is its `alt`. Write text that says what the image shows (not “Image 1”).',
      'The caption (`caption`) and the actions (`actions`) go below the image. They are not laid over the image and shown only on hover (that is hard to find with a finger or a keyboard).',
      'Put which image it is about into the name of each action button. Even when the visible text is the same “Delete”, tell the buttons apart with `aria-label` (Delete “The whole set”).',
      'When an action removes its image from the list, focus moves to the image now in the same position (or to the list itself when no cells are left). When a confirmation dialog comes in between, decide on the dialog where focus goes after it closes.',
      'The ratio of a cell is `ratio` (a square by default). By default, an image with a different ratio fills the cell and its edges are cropped (`fit="cover"`). To show the whole image (when comparing generated images), use `fit="contain"`.',
      'Images outside the viewport are not loaded until they come near (`loading="lazy"`).',
    ],
  },
  choose: {
    title: 'Which to use',
    tableCaption: 'Choosing between the components that show progress and the ones that lay out images',
    head: { part: 'Component', when: 'When to use' },
    rows: [
      { part: 'GenerationQueue', when: 'Where the progress of each requested generation (a long-running job) is shown' },
      { part: 'UploadList', when: 'Where the progress of each chosen file is shown while it uploads' },
      { part: 'ThumbnailGrid', when: 'Where images are laid out in a grid to be opened and acted on one by one (generation results, photo libraries)' },
      { part: 'ImageViewer', when: 'Where one image is viewed large, zoomed, and paged to the previous or next (where pressing a thumbnail leads)' },
      { part: 'ProductGrid', when: 'Where an image comes with a name, a price and a link, as with products' },
    ],
  },
  codeCaption: 'Usage',
  code: `import { Button, GenerationQueue, ImageViewer, ThumbnailGrid } from '@genelab/gassan';

<GenerationQueue
  items={jobs} // [{ id, name: 'Night harbor', detail: '4 images', status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>

<ThumbnailGrid
  label="Generated images"
  items={images} // [{ id, src, alt, caption: 'Seed 1201' }, ...]
  fit="contain"
  onOpen={setViewing} // the index of the pressed image
  actions={(image) => (
    <Button size="sm" aria-label={\`Delete “\${image.alt}”\`} onClick={() => remove(image.id)}>
      Delete
    </Button>
  )}
/>
<ImageViewer open={viewing !== null} onOpenChange={() => setViewing(null)} label="Generated images" images={images} index={viewing ?? 0} onIndexChange={setViewing} />`,
  a11yCaption: 'How the generation queue and the thumbnail grid behave',
} satisfies typeof ja;
