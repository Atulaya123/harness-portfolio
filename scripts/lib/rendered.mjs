import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

// Reads the built page in Chromium with scripting and network disabled, so audits see
// exactly the static HTML a visitor's browser parses before any client code runs.
export async function readRendered(file = 'dist/index.html') {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.route('**/*', route => route.abort());
    const page = await context.newPage();
    await page.setContent(readFileSync(file, 'utf8'), { waitUntil: 'domcontentloaded' });
    return await page.evaluate(() => {
      const clean = text => text.trim().replace(/\s+/g, ' ');
      const one = (selector, root = document) => root.querySelector(selector);
      const all = (selector, root = document) => [...root.querySelectorAll(selector)];
      const directText = element => clean([...element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.data).join(''));
      const rendered = {
        title: clean(document.title),
        description: one('meta[name=description]')?.getAttribute('content') ?? null,
        telephoneLinks: all('[href^="tel:"]').length,
        claims: all('[data-claim]').map(element => ({ id: element.dataset.claim, text: element.textContent.trim() })),
        contacts: all('[data-contact]').map(element => ({ id: element.dataset.contact, href: element.getAttribute('href') })),
        metrics: all('[data-metric]').map(card => ({
          id: card.dataset.metric,
          value: clean(one('.metric-value', card).textContent),
          label: one('h3', card).textContent,
          detail: all('p', card).at(-1).textContent,
          href: one('a', card).getAttribute('href'),
        })),
        matrices: all('[data-matrix]').map(section => ({
          id: section.dataset.matrix,
          label: one('caption', section).textContent,
          context: one('p', section).textContent,
          source: one('a', section).getAttribute('href'),
          columns: all('thead th', section).map(cell => cell.textContent),
          rows: all('tbody tr', section).map(row => ({ label: one('th', row).textContent, cells: all('td', row).map(cell => cell.textContent) })),
        })),
        traces: all('[data-trace]').map(panel => {
          const context = one('.trace-context', panel);
          return {
            id: panel.dataset.trace,
            hidden: panel.hidden,
            label: one('.trace-label', panel)?.textContent ?? null,
            source: one('a', context)?.getAttribute('href') ?? null,
            context: directText(context),
            steps: all('[data-step]', panel).map(row => ({
              index: Number(row.dataset.step),
              event: one('code', row).textContent,
              state: one('.badge', row).textContent,
              detail: one('p', row).textContent,
            })),
          };
        }),
        replays: all('[data-replay]').map(element => ({ index: Number(element.dataset.replay), text: element.textContent })),
        payloadCounts: all('[data-payload-count]').map(element => element.textContent.trim()),
        hrefs: all('a[href]').map(anchor => anchor.getAttribute('href')),
        ids: all('[id]').map(element => element.id),
      };

      // Remove every audited value so whatever text remains is editorial copy only.
      all('[data-claim], [data-matrix], [data-replay], [data-payload-count]').forEach(element => element.replaceChildren());
      all('[data-metric] .metric-value, [data-metric] h3, [data-metric] p').forEach(element => element.replaceChildren());
      all('.trace-context, .trace-label, [data-step], script, style').forEach(element => element.remove());
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const editorial = new Set();
      while (walker.nextNode()) {
        const text = clean(walker.currentNode.data);
        if (text) editorial.add(text);
      }
      rendered.editorial = [...editorial].sort();
      return rendered;
    });
  } finally {
    await browser.close();
  }
}
