import { test } from 'node:test';
import { deepStrictEqual, strictEqual } from 'node:assert';
import { TEXTILE_SLUGS, mergePrograms, textileClub } from './textile';
import { CLUB_PAGE_BY_SLUG } from './club-pages';
const rows = TEXTILE_SLUGS.map((slug, i) => ({ slug, title: ['Textile & Bead Art', 'Beading Club', 'Embroidery Club', 'Beaded Embroidery'][i], short: 'Updated summary', description: 'Updated programme information', features: ['Updated activity'], cta: 'Request a quote', color: 'yellow', icon: 'Sparkles', sort_order: i }));
test('All three textile programme areas are independently bookable', () => {
  deepStrictEqual(mergePrograms(rows).filter(p => TEXTILE_SLUGS.slice(1).some(s => s === p.slug)).map(p => p.title), ['Beading Club', 'Embroidery Club', 'Beaded Embroidery']);
});
test('Programme edits populate the textile club and area details', () => {
  const club = textileClub(CLUB_PAGE_BY_SLUG['textile-bead-art'], rows);
  strictEqual(club.intro, 'Updated programme information');
  deepStrictEqual(club.sections[0].whatTheyDo, ['Updated activity']);
});
test('Unpublished textile areas are absent from the club', () => {
  strictEqual(textileClub(CLUB_PAGE_BY_SLUG['textile-bead-art'], rows.slice(0, 1)).sections.length, 0);
});