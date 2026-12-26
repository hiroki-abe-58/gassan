import type ja from '../../ja/demos/mixerLive';

export default {
  label: 'Sample mixer',
  channels: { bass: 'Bass', pad: 'Pad', bell: 'Bell', master: 'Master' },
  play: 'Play sound',
  stop: 'Stop',
  note: 'Press “Play sound”, and three sounds of different pitches play. Mind your volume. The thumbs and buttons can be moved even before the sound plays.',
  comments: {
    master: 'The master volume. Pan and solo are not passed, so those controls do not appear, and another solo does not silence it',
    sides: 'The master meter has two bars, left and right. Splits the sound into left and right and measures the amplitude of each',
    chain: 'Sound → volume (gain) → left-right (pan) → measuring point (meter) → master',
    apply: 'Applies the values to the sound every time they change. mixerGain returns the volume with mute and solo taken into account',
    meter: 'While the sound plays, reads the current amplitude (0 to 1) on every draw',
    shown: 'Adds the name and the current amplitude before passing. A channel that is passed an amplitude gets a meter',
    change: 'The array after the change arrives. The component holds no values',
  },
} satisfies typeof ja;
