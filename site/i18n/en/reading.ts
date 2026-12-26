import type ja from '../ja/reading';

export default {
  lead: 'An article list, an article and a documentation page. Three pages for reading text, such as a blog, announcements or a product manual. The article data, the body and the paging stay with your app; the pages take care of the layout, a readable width for the body, the table of contents and the previous and next links. The header and footer are drawn by the site frame (SiteLayout).',
  list: {
    title: 'Article list',
    variants: { first: 'The first page', empty: 'When there are no articles' },
    intro:
      'Below the heading come the category navigation and the article cards. The heading of each card is an `h2`, and the hit area of the title link is stretched over the whole card. The one article passed as `featured` is shown large, with the image at the side when the container is wide (pass it only on the first page). Paging is done by your app (the server); pass `getPageHref`, and the pagination is rendered as links (the page of the list is kept in the address). Your app passes the categories, “All” included, and `currentCategory` marks the one being viewed.',
    code: `import { ArticleListPage } from '@genelab/gassan';

export function Blog({ articles, featured, page, pageCount }) {
  return (
    <ArticleListPage
      description="Designing components, and what we learned while building them."
      articles={articles}
      featured={page === 1 ? featured : undefined}
      categories={[
        { label: 'All', href: '/blog' },
        { label: 'Design', href: '/blog/category/design' },
        { label: 'Forms', href: '/blog/category/forms' },
      ]}
      currentCategory="/blog"
      page={page}
      pageCount={pageCount}
      getPageHref={(n) => (n === 1 ? '/blog' : \`/blog?page=\${n}\`)}
      feedHref="/blog/feed.xml"
    />
  );
}`,
  },
  article: {
    title: 'Article',
    variants: { long: 'An article with a table of contents', short: 'A short article' },
    intro:
      'After the title, the lead, the author, the published and updated dates, the reading time and the image, the body is set at a readable line length (46rem). The body is `children`, and its headings start at `h2`. Pass the headings of the body as `toc`, and a table of contents (`TableOfContents`) appears; when the container is wide, it sits beside the body and follows as you scroll. The section being read gets `aria-current="location"` in the table of contents. After the body come the tags, a note about the author (when `author.bio` is passed), the previous and next articles, and the related articles.',
    code: `import { ArticlePage } from '@genelab/gassan';

export function Post({ post }) {
  return (
    <ArticlePage
      title={post.title}
      description={post.lead}
      category={{ label: 'Design', href: '/blog/category/design' }}
      author={{ name: 'Aoi Sato', href: '/authors/sato', bio: 'Design engineer.' }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: post.cover, alt: '', caption: 'Time slots laid out in columns of equal width' }}
      toc={post.headings}
      tags={[{ label: 'Booking', href: '/blog/tag/booking' }]}
      previous={post.previous}
      next={post.next}
      related={post.related}
    >
      {post.body}
    </ArticlePage>
  );
}`,
  },
  outline: {
    title: 'Building the table of contents from the body',
    intro:
      'If the body is HTML written with `RichTextEditor` (or HTML that came from a CMS), `richTextOutline` returns the headings (`h2` and `h3`) in the order they appear. Pass the same `idPrefix` to `RichTextContent` as `headingIdPrefix`, and the headings get the same ids, so the table of contents can jump to them. The ids are built from numbers in order of appearance, so two headings with the same text do not collide. If you write the body yourself (in MDX, for example), put ids on the headings and list `{ id, title, level }` in `toc`.',
    code: `import { ArticlePage, RichTextContent, richTextOutline } from '@genelab/gassan';

export function Post({ post }) {
  // [{ id: 'sec-1', title: 'Do not remove slots', level: 2 }, …]
  const toc = richTextOutline(post.html, { idPrefix: 'sec' });

  return (
    <ArticlePage title={post.title} toc={toc}>
      <RichTextContent html={post.html} headingIdPrefix="sec" />
    </ArticlePage>
  );
}`,
  },
  docs: {
    title: 'Documentation',
    intro:
      'The list of pages sits at the side, the body in the middle and, when the container is wide, the table of contents on the right. Pass the pages of each group as `nav` and mark the current page with `href`, and the breadcrumbs and the previous and next pages are built from the order of the navigation (`previous` and `next` replace them, and `null` hides them). When the container is narrow, the side navigation folds away and opens in a side panel from the “All pages” button. Pass `updated` and `editHref`, and the last updated date and “Edit this page” appear after the body.',
    code: `import { DocsPage } from '@genelab/gassan';

const nav = [
  { title: 'Getting started', items: [
    { label: 'Overview', href: '/docs' },
    { label: 'Installation', href: '/docs/install' },
  ] },
  { title: 'Guides', items: [
    { label: 'Forms', href: '/docs/forms', items: [
      { label: 'Validation', href: '/docs/forms/validation' },
    ] },
  ] },
];

export function Doc({ doc }) {
  return (
    <DocsPage
      title={doc.title}
      description={doc.description}
      nav={nav}
      href={doc.href}
      toc={doc.headings}
      updated={doc.updated}
      editHref={\`https://example.com/edit/\${doc.file}\`}
    >
      {doc.body}
    </DocsPage>
  );
}`,
  },
  a11yCaption: 'Specification items the article list, the article and the documentation page satisfy',
  samples: {
    blog: {
      description: 'Designing components, and what we learned while building them.',
      categories: { all: 'All', design: 'Design', forms: 'Forms', a11y: 'Accessibility' },
      authors: { sato: 'Aoi Sato', mori: 'Haruto Mori' },
      articles: {
        slots: { title: 'Showing booking slots without removing the taken ones', excerpt: 'Remove the taken slots, and the other slots move. The slot you were about to press turns into a different time under your finger. Here is why we decided to keep them, struck through.' },
        birthDate: { title: 'Why the date of birth field is split into 3', excerpt: 'A date of birth is not picked from a calendar. Typing the digits is faster than going back to a month decades ago.' },
        close: { title: 'Counting the ways to close a modal', excerpt: 'Esc, the scrim, the close button, the back button. Which of the 4 ways to keep depends on the kind of modal.' },
        toast: { title: 'Can a toast be read before it disappears?', excerpt: 'The time it stays up is decided from the number of characters. It must not disappear before the screen reader has finished reading it.' },
        lineBreak: { title: 'Deciding Japanese line breaks by phrase', excerpt: 'What we did so that text does not break as in “ご注文ありがとうござ / います”.' },
        contrast: { title: 'Keeping text readable when the accent color changes', excerpt: 'We made it so that passing a single brand color keeps the contrast between the text and the background.' },
        table: { title: 'Folding table columns by the width of the container', excerpt: 'The shape changes with the width of the place where the table is put, not the width of the screen.' },
      },
    },
    post: {
      lead: 'Remove the taken slots, and the other slots move. The slot you were about to press turns into a different time under your finger.',
      caption: 'Time slots laid out in columns of equal width',
      bio: 'Design engineer. Works on the design of forms and booking.',
      tags: { booking: 'Booking', a11y: 'Accessibility', forms: 'Forms' },
      html: '<p>When you build a booking page, the first thing to decide is “how to show the slots that are not open”. Removing them makes the screen tidier, but something is lost.</p><h2>Do not remove slots</h2><p>When taken slots are removed, the remaining slots close up. The order changes every time the availability is checked again, so <strong>the slot you were about to press can turn into a different time under your finger</strong>.</p><p>So we decided to lay the slots out in the order they are passed, and to keep the taken slots in place in a state that cannot be pressed.</p><h3>Say it with a strikethrough</h3><p>A slot that cannot be pressed is not only made paler; its time is also struck through. This is so that it does not depend on telling colors apart.</p><h3>The same for screen readers</h3><p>Every slot is a radio button, so a taken slot is read as “unavailable”. The number of open slots is given in a single line above the slots.</p><h2>Clear the time when the day changes</h2><p>Changing the day changes the list of slots. If the time chosen on the previous day is kept, it can be submitted even though that time is not open.</p><ul><li>When the day changes, clear the chosen time</li><li>Treat a slot that is taken after it was chosen as not chosen</li></ul><h2>Days with no open slots</h2><p>Even on a day with no open slots at all, the slots are not removed. The page says “No times are available on this day” and shows every slot in a state that cannot be pressed.</p><h2>Summary</h2><p>Do not move the slots, do not say it with color alone, and do not leave a stale chosen time in place. Keep to these 3, and people can choose a booking calmly.</p>',
    },
    docs: {
      sections: { start: 'Getting started', guides: 'Guides', reference: 'Reference' },
      pages: {
        overview: 'Overview',
        install: 'Installation',
        firstScreen: 'Your first screen',
        theme: 'Theme',
        forms: 'Forms',
        validation: 'Validation',
        submit: 'Submit flow',
        i18n: 'Internationalization',
        components: 'All components',
        changelog: 'Changelog',
      },
      description: 'From installing the package and loading the styles to putting your first component on the screen.',
      headings: { requirements: 'Requirements', install: 'Install the package', styles: 'Load the styles', templates: 'When you use the templates', check: 'Check that it works', next: 'What to read next' },
      body: {
        requirements: 'React 18.2 or later is required. There are no other dependencies.',
        install: 'Install it with your package manager.',
        styles: 'Load the styles once, at the entry point of your app.',
        templates: 'If you use the page templates, load the template styles as well. If you do not, they are not needed.',
        check: 'Place one button and check that it appears on the screen.',
        checkNote: 'If the button appears with a border and padding, the styles have loaded.',
        next: 'Next, in “Your first screen”, put together the page frame and a form. To change the colors, read “Theme”.',
      },
      placeholder: 'This page is a sample, so it has no body. For an example of a body, see the “Installation” page.',
    },
  },
} satisfies typeof ja;
