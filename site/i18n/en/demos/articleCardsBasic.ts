import type ja from '../../ja/demos/articleCardsBasic';

export default {
  label: 'New articles',
  categories: { design: 'Design', forms: 'Forms' },
  titles: {
    slots: 'Showing booking slots without removing the taken ones',
    birthDate: 'Why the date of birth field is split into 3',
    close: 'Counting the ways to close a modal',
    toast: 'Can a toast be read before it disappears?',
  },
  excerpts: {
    slots: 'Remove the taken slots, and the other slots move. Here is why we decided to keep them, struck through.',
    birthDate: 'A date of birth is not picked from a calendar. Typing the digits is faster.',
    close: 'Esc, the scrim, the close button, the back button. Which ones to keep depends on the kind of modal.',
    toast: 'The time it stays up is decided from the number of characters.',
  },
  authors: { sato: 'Aoi Sato', mori: 'Haruto Mori' },
  comments: {
    horizontal: 'A horizontal card puts the image at the side when its own width is wide enough',
    grid: 'ArticleGrid is a named list. Each card becomes an item',
    date: "date is a Date or 'YYYY-MM-DD'. It is written as a time element",
  },
} satisfies typeof ja;
