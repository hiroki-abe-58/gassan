import type ja from '../../ja/demos/toolbarEditor';

export default {
  label: 'Formatting',
  history: 'History',
  undo: 'Undo',
  redo: 'Redo',
  text: 'Text',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  align: 'Alignment',
  alignLeft: 'Align left',
  alignCenter: 'Align center',
  alignRight: 'Align right',
  share: 'Share',
  sample: 'Tab stops on the toolbar only once. The arrow keys move between the controls inside.',
  comments: {
    disabled: 'Controls that cannot be used (disabled) are skipped by the arrow keys',
    pressed: 'The pressed state is conveyed with aria-pressed (Toolbar adds the background color)',
    end: 'From the group with align="end" onward, everything moves to the end side',
  },
} satisfies typeof ja;
