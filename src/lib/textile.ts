import { queryOptions } from '@tanstack/react-query';
import { listPrograms } from './data.functions';
import type { ClubPage } from './club-pages';
import { PROGRAMS } from './programs';

export const programsQuery = queryOptions({ queryKey: ['programs'], queryFn: () => listPrograms() });
export const TEXTILE_SLUGS = ['textile-bead-art', 'textile-beading', 'textile-embroidery', 'textile-beaded-embroidery'] as const;
type Row = Awaited<ReturnType<typeof listPrograms>>[number];

export function mergePrograms(rows: Row[]) {
  return PROGRAMS.map(p => {
    const row = rows.find(r => r.slug === p.slug);
    return p.slug === 'textile-bead-art' && row ? { ...p, title: row.title, short: row.short, description: row.description, features: row.features, cta: row.cta } : p;
  }).concat(rows.filter(r => TEXTILE_SLUGS.slice(1).some(s => s === r.slug)).map(r => ({
    ...(PROGRAMS.find(p => p.slug === 'textile-bead-art') ?? PROGRAMS[0]),
    slug: r.slug, title: r.title, short: r.short, description: r.description, features: r.features, cta: r.cta,
  })));
}

export function textileClub(club: ClubPage, rows: Row[]): ClubPage {
  if (club.slug !== 'textile-bead-art') return club;
  const row = rows.find(r => r.slug === club.slug);
  return { ...club, name: row?.title ?? club.name, intro: row?.description ?? club.intro, line: row?.short ?? club.line,
    sections: club.sections.filter(s => rows.some(r => r.slug === s.programSlug)).map(s => {
      const r = rows.find(r => r.slug === s.programSlug);
      return r ? { ...s, name: r.title, line: r.short, whoFor: r.description, whatTheyDo: r.features } : s;
    }) };
}