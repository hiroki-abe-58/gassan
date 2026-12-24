import type ja from '../../ja/demos/imageCropperBasic';

export default {
  aspect: 'Aspect ratio',
  free: 'Free',
  label: 'Crop photo',
  alt: 'The image before cropping. A swirling pattern',
  render: 'Crop and export',
  resultAlt: 'The cropped image',
  comments: {
    aspect: 'Width ÷ height. Pass it, and the aspect ratio of the crop area is locked',
    value: 'The value is a fraction (0 to 1) of the image after it has been rotated and flipped, plus the rotation and flip',
    render: 'Crops with Canvas 2D and returns a Blob. The longer side is at most 640 pixels',
  },
} satisfies typeof ja;
