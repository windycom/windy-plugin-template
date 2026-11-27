import { httpUrl, nonEmptyString, parseDate, parseXml } from './validate';

import type { NewsItem } from '../model';

const MAX_ITEMS = 20;
const MAX_TEXT_LENGTH = 300;
const MEDIA_NS = 'http://search.yahoo.com/mrss/';
const BLOCK_TAGS = /<\/?(p|br|div|li|ul|ol|h[1-6]|blockquote|tr|td|th|figure|figcaption)\b[^>]*>/gi;

/**
 * Parses an RSS 2.0 or Atom feed into plain-text items, newest first, at most 20.
 * Items without a valid time, or without both title and text, are skipped with a warning.
 */
export function parseFeed(text: string): NewsItem[] {
    const doc = parseXml(text);
    const root = doc.documentElement.localName;
    let elements: Element[];
    let parse: (el: Element) => NewsItem | undefined;
    if (root === 'rss') {
        elements = Array.from(doc.getElementsByTagName('item'));
        parse = parseRssItem;
    } else if (root === 'feed') {
        elements = Array.from(doc.getElementsByTagNameNS('*', 'entry'));
        parse = parseAtomEntry;
    } else {
        throw new Error(`Feed: unsupported root element <${root}>`);
    }

    const items: NewsItem[] = [];
    const ids = new Set<string>();
    for (const el of elements) {
        const item = parse(el);
        if (item === undefined) {
            console.warn('Feed: skipping an item without valid time or content');
        } else if (ids.has(item.id)) {
            console.warn(`Feed: skipping duplicate id "${item.id}"`);
        } else {
            ids.add(item.id);
            items.push(item);
        }
    }
    return items.sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, MAX_ITEMS);
}

function parseRssItem(el: Element): NewsItem | undefined {
    const link = httpUrl(childText(el, 'link'));
    const enclosure = childElements(el, 'enclosure').find(e =>
        (e.getAttribute('type') ?? '').startsWith('image/'),
    );
    return createItem({
        id: childText(el, 'guid') ?? link,
        title: childText(el, 'title'),
        time: childText(el, 'pubDate') ?? childText(el, 'date'),
        html: childText(el, 'description'),
        link,
        image: httpUrl(enclosure?.getAttribute('url')) ?? mediaImage(el),
    });
}

function parseAtomEntry(el: Element): NewsItem | undefined {
    const links = childElements(el, 'link');
    const alternate = links.find(l => (l.getAttribute('rel') ?? 'alternate') === 'alternate');
    const enclosure = links.find(
        l =>
            l.getAttribute('rel') === 'enclosure' &&
            (l.getAttribute('type') ?? '').startsWith('image/'),
    );
    const link = httpUrl(alternate?.getAttribute('href'));
    return createItem({
        id: childText(el, 'id') ?? link,
        title: childText(el, 'title'),
        time: childText(el, 'published') ?? childText(el, 'updated'),
        html: childText(el, 'summary') ?? childText(el, 'content'),
        link,
        image: httpUrl(enclosure?.getAttribute('href')) ?? mediaImage(el),
    });
}

function createItem(raw: {
    id?: string;
    title?: string;
    time?: string;
    html?: string;
    link?: string;
    image?: string;
}): NewsItem | undefined {
    const time = parseDate(raw.time);
    const title = raw.title !== undefined ? nonEmptyString(htmlToText(raw.title)) : undefined;
    const text = shorten(htmlToText(raw.html ?? ''), MAX_TEXT_LENGTH);
    if (time === undefined || (title === undefined && text === '')) {
        return undefined;
    }
    return {
        id: raw.id ?? `${time.toISOString()} ${title ?? text}`,
        title,
        time,
        text,
        link: raw.link,
        image: raw.image,
    };
}

/** The first `<media:content>` image, if any. */
function mediaImage(el: Element): string | undefined {
    const media = Array.from(el.getElementsByTagNameNS(MEDIA_NS, 'content')).find(m => {
        const medium = m.getAttribute('medium');
        const type = m.getAttribute('type') ?? '';
        return medium === 'image' || type.startsWith('image/');
    });
    return httpUrl(media?.getAttribute('url'));
}

function childElements(el: Element, name: string): Element[] {
    return Array.from(el.children).filter(child => child.localName === name);
}

function childText(el: Element, name: string): string | undefined {
    return nonEmptyString(childElements(el, name)[0]?.textContent);
}

/**
 * Converts feed HTML to plain text. The HTML is parsed into an inert document (no scripts run, no
 * images load) and only its text is used, without scripts and styles; block elements become spaces.
 */
export function htmlToText(html: string): string {
    const doc = new DOMParser().parseFromString(html.replace(BLOCK_TAGS, ' '), 'text/html');
    doc.querySelectorAll('script, style, noscript, template').forEach(el => el.remove());
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Shortens text to at most `max` characters at a word boundary, adding an ellipsis. */
export function shorten(text: string, max: number): string {
    if (text.length <= max) {
        return text;
    }
    // Room for the ellipsis; the next character tells whether the last word is complete.
    let cut = text.slice(0, max - 1);
    const space = cut.lastIndexOf(' ');
    if (text[max - 1] !== ' ' && space > max / 2) {
        cut = cut.slice(0, space);
    }
    return `${cut.replace(/[\s,.;:]+$/, '')}…`;
}
