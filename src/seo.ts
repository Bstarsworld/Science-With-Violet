// Structured data (JSON-LD) for each page, written into the HTML at build time for Google.
import { SITE, metaFor } from './router';
import { EXPERIMENTS, bySlug, thumb, embed, isoDuration, watchUrl, PLAYLIST_URL, hasSteps, type Experiment } from './data/videos';
import { SCIENCE_NODES } from './data/scienceData';

const ORG = {
  '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Science with Violet', url: `${SITE}/`,
  logo: `${SITE}/apple-touch-icon.png`, email: 'info@intrepidmediagiant.com',
  sameAs: [PLAYLIST_URL],
  parentOrganization: { '@type': 'Organization', name: 'Intrepid Media Giant', url: 'https://intrepidmediagiant.com/' },
};
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Science with Violet', publisher: { '@id': `${SITE}/#org` }, inLanguage: 'en-US', audience: { '@type': 'PeopleAudience', suggestedMinAge: 4, suggestedMaxAge: 11 } };
const SERIES = {
  '@type': 'CreativeWorkSeries', '@id': `${SITE}/#show`, name: 'Science with Violet', url: `${SITE}/`,
  description: 'A science show for kids: Violet, a young scientist in Los Angeles, does real experiments and science field trips.',
  genre: ['Science', 'Education', 'Kids'], inLanguage: 'en', isFamilyFriendly: true, productionCompany: { '@type': 'Organization', name: 'Intrepid Media Giant', url: 'https://intrepidmediagiant.com/' },
};

const crumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

const video = (e: Experiment) => e.date ? {
  '@type': 'VideoObject', name: e.ytTitle, description: e.blurb, thumbnailUrl: [thumb(e)], uploadDate: e.date,
  duration: isoDuration(e.seconds), embedUrl: embed(e.id, false), contentUrl: watchUrl(e.id), isFamilyFriendly: true,
  partOfSeries: { '@id': `${SITE}/#show` },
} : null;

export function jsonLd(path: string): object {
  const graph: object[] = [ORG, WEBSITE];
  const m = metaFor(path);
  if (path === '/') graph.push(SERIES);
  if (path === '/videos/') {
    graph.push({ '@type': 'ItemList', name: 'Science with Violet episodes', itemListElement: EXPERIMENTS.filter((e) => e.date).map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/experiments/${e.slug}/`, item: video(e) })) });
  }
  if (path.startsWith('/experiments/') && path !== '/experiments/') {
    const e = bySlug(path.split('/')[2]);
    if (e) {
      graph.push(crumbs([['Home', '/'], ['Experiments', '/experiments/'], [e.title, path]]));
      const v = video(e);
      if (v) graph.push(v);
      if (hasSteps(e)) graph.push({
        '@type': 'HowTo', name: `${e.title} experiment for kids`, description: e.blurb, image: thumb(e), totalTime: undefined,
        supply: e.materials!.map((x) => ({ '@type': 'HowToSupply', name: x })),
        step: e.steps!.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })),
        ...(v ? { video: v } : {}),
      });
    }
  }
  if (path.startsWith('/worlds/') && path !== '/worlds/') {
    const n = SCIENCE_NODES.find((x) => x.id === path.split('/')[2]);
    if (n) graph.push(crumbs([['Home', '/'], ['Worlds', '/worlds/'], [m.title.split(' for Kids')[0], path]]));
  }
  if (path === '/play/' || path === '/lab/' || path === '/games/') {
    graph.push({ '@type': 'VideoGame', name: m.title.split(' | ')[0], description: m.description, url: SITE + path, genre: ['Educational', 'Science'], gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', isFamilyFriendly: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': `${SITE}/#org` } });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
