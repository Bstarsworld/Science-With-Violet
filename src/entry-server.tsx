import { renderToString } from 'react-dom/server';
import App from './App';
import { setSsrPath, ROUTES, metaFor, SITE } from './router';
import { jsonLd } from './seo';

export { ROUTES, metaFor, SITE, jsonLd };
export function render(path: string) {
  setSsrPath(path);
  return renderToString(<App />);
}
