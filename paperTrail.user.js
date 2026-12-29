// ==UserScript==
// @name         Paper Trail
// @namespace    local.paper-reading-tracker
// @version      0.16.0
// @description  Paper Trail records papers you open and groups visits by DOI.
// @description:zh-CN  Paper Trail 自动记录打开的论文，按 DOI 去重。
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5NiIgaGVpZ2h0PSI5NiIgdmlld0JveD0iMCAwIDk2IDk2Ij4KICA8dGl0bGU+UGFwZXIgVHJhaWw8L3RpdGxlPgogIDxkZWZzPgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJibHVlIiB4Mj0iMCIgeTI9IjEiPgogICAgICA8c3RvcCBzdG9wLWNvbG9yPSIjNTNhY2ZmIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzA3NjdkZiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiByeD0iMjguOCIgZmlsbD0idXJsKCNibHVlKSIvPgogIDxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik03NyAxNkMzMSAxNyAxMiAzMyA0MiA0OVM2MSA2NyAxNyA4MEM2NiA3OSA4NiA2MiA1NiA0NlMzNSAyOSA3NyAxNloiLz4KICA8Y2lyY2xlIGZpbGw9IiNmZmYiIGN4PSIyNiIgY3k9IjU3IiByPSI1LjUiLz4KPC9zdmc+Cg==
// @homepageURL  https://github.com/pasiooooo/chrome-paperTrail
// @supportURL   https://github.com/pasiooooo/chrome-paperTrail/issues
// @updateURL    https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js
// @downloadURL  https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js
// @include      /^https?:\/\/(?:[\w-]+\.)*(?:sciencedirect\.com|elsevier\.com|springer\.com|springernature\.com|nature\.com|biomedcentral\.com|wiley\.com|tandfonline\.com|sagepub\.com|scitation\.org|aip\.org|aps\.org|acs\.org|rsc\.org|iop\.org|ieee\.org|acm\.org|ascelibrary\.org|asme\.org|icevirtuallibrary\.com|geoscienceworld\.org|onepetro\.org|agu\.org|copernicus\.org|seg\.org|aapg\.org|sciengine\.com|sciencemag\.org|science\.org|pnas\.org|cell\.com|thelancet\.com|nejm\.org|bmj\.com|jamanetwork\.com|oup\.com|cambridge\.org|jstor\.org|emerald\.com|degruyter(?:brill)?\.com|mdpi\.com|frontiersin\.org|plos\.org|hindawi\.com|peerj\.com|sciopen\.com|scielo\.org|scielo\.br|jst\.go\.jp|kci\.go\.kr|arxiv\.org|biorxiv\.org|medrxiv\.org|openreview\.net|ssrn\.com|osf\.io|zenodo\.org|hal\.science|nih\.gov|europepmc\.org|crossref\.org|doi\.org|openalex\.org|semanticscholar\.org|researchgate\.net|orcid\.org|scopus\.com|webofscience\.com|cnki\.net|cnki\.com\.cn|wanfangdata\.com\.cn|cqvip\.com|chinaxiv\.org|cas\.cn|csiro\.au)\/.*$/
// @include      /^https?:\/\/(?:[\w-]+\.)*(?:edu(?:\.[a-z]{2})?|ac\.[a-z]{2}|uni-[\w-]+\.[a-z]{2,}|univ-[\w-]+\.[a-z]{2,})\/.*$/
// @include      /^https?:\/\/(?:scholar\.google\.[a-z.]+|(?:[\w-]+\.)*(?:journals?|research|academic|repository|scholars?|papers?|faculty|publications?)\.[\w.-]+)\/.*$/
// @include      /^https?:\/\/[^/?#]+\/(?:[^?#]*\/)?(?:10\.\d{4,9}\/|(?:doi|articles?|papers?|abstract|chapters?|preprints?|publications?|researchers?|faculty|staff|people|profiles?|teachers?|person|handle|eprints?|record|thesis|theses|journals?|abs|fulltext|manuscript|document|CN|EN)(?:\/|\.|\?|$)).*$/
// @include      /^https?:\/\/[^/?#]+\/[^#]*[?&](?:doi|DOI|article_id|articleId|paperId|pmid)=.+$/
// @include      /^https?:\/\/html\.rhhz\.net\/dqwlxb\/[^/?#]+\.html?(?:[?#].*)?$/
// @include      https://github.com/robots.txt*
// @exclude      /^https?:\/\/(?:[\w-]+\.)*(?:(?:x|twitter|facebook|instagram|linkedin|reddit|youtube|tiktok)\.com|threads\.net|bsky\.app)\/.*$/
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_getTab
// @grant        GM_saveTab
// @grant        GM_xmlhttpRequest
// @connect      api.ror.org
// @connect      t2.gstatic.com
// @connect      127.0.0.1
// ==/UserScript==

(() => {
  'use strict';

  const STORAGE_KEY = 'paper-reading-tracker.records.v1';
  const REVISION_KEY = `${STORAGE_KEY}.revision`;
  const WIDGET_ID = 'paper-trail-widget';
  const LIBRARY_URL = 'https://github.com/robots.txt#paper-trail-library';
  const DAV_SETUP_URL = `${LIBRARY_URL}/webdav`;
  const libraryMode = globalThis.location?.href === LIBRARY_URL || globalThis.location?.href === DAV_SETUP_URL;
  const MAX_RECORDS = 5000;
  const DOI_PATTERN = /10\.\d{4,9}\/[\-._;()/:A-Z0-9]+/i;
  const NON_PAPER_HOST_PATTERN = /(^|\.)((?:x|twitter|facebook|instagram|linkedin|reddit|youtube|tiktok)\.com|threads\.net|bsky\.app)$/i;
  const TAB_VISITS_KEY = 'paperTrail.visitDays.v1';
  const DATE_PATTERN = /(?:\d{4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})/i;
  const MONTHS = {
    jan: 1, january: 1,
    feb: 2, february: 2,
    mar: 3, march: 3,
    apr: 4, april: 4,
    may: 5,
    jun: 6, june: 6,
    jul: 7, july: 7,
    aug: 8, august: 8,
    sep: 9, sept: 9, september: 9,
    oct: 10, october: 10,
    nov: 11, november: 11,
    dec: 12, december: 12,
  };

  let records = [];
  const seenInDocument = new Set();
  let loadedRevision = '';
  let dataGeneration = 0;
  let pageObserver, routeActive = true, listening = false, pageDirty = true;
  let metaSnapshot;
  const removedInDocument = new Set();
  let navigationToken = 0;
  let trackedToken = -1;
  let trackedRecord = null;
  let currentPaper = null;
  let zoteroCheck = null;
  let trackTimer = null;
  let revealToken = -1;
  const attemptedEmails = new Set();
  let pendingEmail = null;
  const disclosureOwners = new WeakMap();
  let matchedProfile = null;
  let profileNotice = '';
  let widget = null;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function cleanText(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim();
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function readMeta() {
    return Array.from(document.querySelectorAll('meta'), (element) => [
      cleanText(element.getAttribute('name') || element.getAttribute('property')).toLowerCase(),
      cleanText(element.getAttribute('content')),
    ]);
  }

  function getMetaValues(...names) {
    const wanted = new Set(names.map((name) => name.toLowerCase()));
    return (metaSnapshot || readMeta()).filter(([key, value]) => value && wanted.has(key)).map(([, value]) => value);
  }

  function getFirstMeta(...names) {
    return getMetaValues(...names)[0] || '';
  }

  function normalizeDoi(value) {
    const match = String(value ?? '').match(DOI_PATTERN);
    if (!match) return '';
    return match[0]
      .replace(/[.,;:!?)}\]>"']+$/g, '')
      .toLowerCase();
  }

  function normalizeUrl(value) {
    try {
      const url = new URL(value, location.href);
      url.hash = '';
      for (const key of [...url.searchParams.keys()]) {
        if (/^(utm_|fbclid$|gclid$|mc_cid$|mc_eid$|ref$|source$|download$)/i.test(key)) {
          url.searchParams.delete(key);
        }
      }
      return url.toString().replace(/\/$/, '');
    } catch {
      return cleanText(value);
    }
  }

  function flattenJsonLd(value, output = []) {
    if (Array.isArray(value)) {
      for (const item of value) flattenJsonLd(item, output);
    } else if (value && typeof value === 'object') {
      output.push(value);
      if (value['@graph']) flattenJsonLd(value['@graph'], output);
    }
    return output;
  }

  function readJsonLd() {
    const items = [];
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        flattenJsonLd(JSON.parse(script.textContent), items);
      } catch {
        // Some publishers put invalid JSON-LD on the page. Ignore it.
      }
    }
    return items;
  }

  function jsonLdTypes(item) {
    const type = item?.['@type'];
    return (Array.isArray(type) ? type : [type])
      .filter(Boolean)
      .map((value) => String(value).toLowerCase());
  }

  function findArticleJsonLd(items) {
    const current = normalizeDoi(getFirstMeta('citation_doi', 'prism.doi', 'article:doi')) || normalizeDoi(location.pathname);
    let best = null, score = 0;
    for (const item of items) {
      const types = jsonLdTypes(item);
      const chapter = types.some((t) => /^(?:chapter|bookchapter)$/.test(t));
      const scholarly = types.some((t) => /^(?:medical)?scholarlyarticle$/.test(t));
      const article = types.includes('article') && !types.some((t) => /newsarticle|blogposting|socialmediapost/.test(t));
      if (!chapter && !scholarly && !article) continue;
      const doi = [item.doi, ...values(item.identifier).map((id) => id?.value || id?.['@id'] || id), item.url, item['@id']]
        .map(normalizeDoi).find(Boolean);
      if (current && doi && current !== doi) continue;
      const rank = (doi && current ? 5 : 0) + (chapter && isScienceDirectChapter() ? 4 : scholarly ? 3 : chapter ? 2 : 1);
      if (rank > score) { best = item; score = rank; }
    }
    return best;
  }

  function values(value) {
    return Array.isArray(value) ? value : value == null ? [] : [value];
  }

  function labelOf(value) {
    return cleanText(typeof value === 'string' ? value : value?.name || value?.['@value']);
  }

  const graphIndexes = new WeakMap();
  function resolveNode(node, items) {
    if (!node?.['@id']) return node;
    if (!graphIndexes.has(items)) {
      const index = new Map();
      for (const item of items) {
        const id = item['@id'];
        if (id && item['@type'] && !index.has(id)) index.set(id, item);
      }
      graphIndexes.set(items, index);
    }
    return graphIndexes.get(items).get(node['@id']) || node;
  }

  const venueNodes = {
    journal: '.publication-title a[href], a.publication-title, .journal-title a[href], a.journal-title, .journal-name a[href], a.journal-name, a.item-meta-data__journal-title-link[href], [itemprop="isPartOf"] a[href], a[itemprop="isPartOf"], .publication-brand a[href*="/journal/"]',
    publisher: '[itemprop="publisher"] a[href], a[itemprop="publisher"], .publisher-name a[href], a.publisher-name, a.publisher-link, .publisher a[href], a[rel~="publisher"]',
  };
  const venueKey = (label) => cleanText(label).normalize('NFKC').toLowerCase();

  function venueLink(value) {
    if (typeof value !== 'string' || !/^(?:https?:\/\/|\.{0,2}\/)/i.test(value)) return '';
    const href = webLink(value);
    if (!href) return '';
    const url = new URL(href);
    url.hash = '';
    for (const param of [...url.searchParams.keys()]) {
      if (!/^(?:id|issn|journal|journalid|publisher|publisherid|title)$/i.test(param)) url.searchParams.delete(param);
    }
    return url.href.length <= 1000 && normalizeUrl(url.href) !== normalizeUrl(location.href) ? url.href : '';
  }

  function venueUpdates(record, paper) {
    const patch = {};
    for (const field of Object.keys(venueNodes)) {
      const url = `${field}Url`;
      if (!paper[field]) continue;
      const renamed = venueKey(record[field]) !== venueKey(paper[field]);
      if (record[field] !== paper[field]) patch[field] = paper[field];
      // Never attach an old journal's site to a newly corrected journal.
      if (paper[url] && record[url] !== paper[url]) patch[url] = paper[url];
      else if (renamed && record[url] && !paper[url]) patch[url] = '';
    }
    return patch;
  }

  function venuePapers(rows, field, label) {
    const key = venueKey(label);
    return key ? rows.filter((row) => venueKey(row[field]) === key) : [];
  }

  function publicationInfo(article, items) {
    // A journal may be nested under issue and volume in a JSON-LD graph.
    let container = article?.isPartOf;
    let journal;
    let publisher = resolveNode(values(article?.publisher)[0], items);
    for (let depth = 0; container && depth < 5; depth++) {
      const part = resolveNode(values(container)[0], items);
      if (!jsonLdTypes(part).some((type) => /publication(issue|volume)/.test(type))) {
        if (labelOf(part)) journal = part;
      }
      publisher ||= resolveNode(values(part?.publisher)[0], items);
      if (jsonLdTypes(part).some((type) => /periodical|journal/.test(type))) break;
      container = part?.isPartOf;
    }
    const info = {
      journal: getFirstMeta('citation_journal_title', 'prism.publicationName', 'citation_journal') || labelOf(journal) ||
        getFirstMeta('citation_conference_title', 'citation_book_title', 'dc.source'),
      publisher: getFirstMeta('citation_publisher', 'prism.publisher', 'dc.publisher', 'dcterms.publisher') || labelOf(publisher),
    };
    // Bilingual archive headers use dc.publisher for the two journal names.
    if (!info.journal && /学报$/.test(info.publisher) && document.querySelector('.article .author_name_list')) {
      info.journal = info.publisher;
      info.publisher = '';
    }
    for (const [field, node] of Object.entries({ journal, publisher })) {
      const links = Array.from(document.querySelectorAll(venueNodes[field])).filter((a) => !a.closest(unrelated));
      const label = (a) => textOf(a) || cleanText(a.getAttribute('aria-label') || a.querySelector('img')?.alt);
      if (!info[field] && links.length === 1) info[field] = label(links[0]);
      if (!info[field]) continue;
      const matches = (s) => venueKey(s) === venueKey(info[field]);
      const urls = [getFirstMeta(`citation_${field}_url`, `prism.${field}Url`)];
      if (matches(labelOf(node))) urls.push(...values(node?.url), node?.['@id']);
      for (const link of links) if (matches(label(link))) urls.push(link.href);
      const url = urls.map(venueLink).find(Boolean);
      if (url) info[`${field}Url`] = url;
    }
    return info;
  }

  function parseDate(value) {
    const raw = cleanText(value).replace(/(\d{4})年\s*(\d{1,2})月\s*(\d{1,2})日?/, '$1-$2-$3')
      .replace(/([a-z])\.\s/ig, '$1 ').replace(/(\d{1,2})(?:st|nd|rd|th)\b/i, '$1');
    if (!raw) return '';

    const direct = raw.match(/\b\d{4}[-/.]\d{1,2}(?:[-/.]\d{1,2})?/);
    if (direct) {
      const parts = direct[0].split(/[-/.]/).map(Number);
      if (parts.length === 3) {
        return `${String(parts[0]).padStart(4, '0')}-${String(parts[1]).padStart(2, '0')}-${String(parts[2]).padStart(2, '0')}`;
      }
      return String(parts[0]);
    }

    const dayMonthYear = raw.match(/\b(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\b/);
    if (dayMonthYear) {
      const month = MONTHS[dayMonthYear[2].toLowerCase()];
      if (month) {
        return `${dayMonthYear[3]}-${String(month).padStart(2, '0')}-${String(Number(dayMonthYear[1])).padStart(2, '0')}`;
      }
    }

    const monthDayYear = raw.match(/\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b/);
    if (monthDayYear) {
      const month = MONTHS[monthDayYear[1].toLowerCase()];
      if (month) {
        return `${monthDayYear[3]}-${String(month).padStart(2, '0')}-${String(Number(monthDayYear[2])).padStart(2, '0')}`;
      }
    }

    const year = raw.match(/\b(19|20)\d{2}\b/);
    return year ? year[0] : raw;
  }

  const dateLabels = {
    revisedDate: /received in revised form|revision received|revised(?: manuscript received)?|修回(?:日期)?|修订(?:日期)?/i,
    receivedDate: /received|submitted|收稿(?:日期)?|投稿(?:日期)?/i,
    acceptedDate: /accepted(?! manuscript online)|接收(?:日期)?|接受(?:日期)?|录用(?:日期)?/i,
    availableOnlineDate: /accepted manuscript online|available online|(?:first )?published online|first posted online|online publication|online first|first online|网络首发|网络出版(?:日期)?|在线发表|在线出版/i,
    versionOfRecordDate: /version of record(?: online)?|正式版本|正式出版/i,
    publishedDate: /first published|published(?: in (?:issue|print))?|publication date|出版日期|刊出日期|发表日期/i,
  };
  const dateFields = Object.keys(dateLabels);
  const historyLabel = new RegExp(`(?:^|[^a-z])(${Object.values(dateLabels).map((r) => r.source).join('|')})(?:\\s+date)?\\s*(?:on\\s*)?[:：,;–—-]?\\s*(${DATE_PATTERN.source}|\\d{4}年\\s*\\d{1,2}月\\s*\\d{1,2}日?)`, 'gi');

  function historyDates(value) {
    const result = {};
    const line = cleanText(value).replace(/([a-z])\.\s/gi, '$1 ').replace(/(\d)(?:st|nd|rd|th)\b/gi, '$1');
    // Match the date immediately after its label, never the first date of the parent paragraph.
    for (const [, label, raw] of line.matchAll(historyLabel)) {
      const key = dateFields.find((field) => dateLabels[field].test(label));
      const date = parseDate(raw);
      if (key && (!result[key] || (key === 'revisedDate' && date > result[key]))) result[key] = date;
    }
    return result;
  }

  const historyNodes = '[class*="history" i], [id*="history" i], .core-history > div, .Dates, .dates, .article-dates, .article-info, [data-testid*="date" i], #divPanel .code-style > li > span, .article_meta_other .receivedate';

  const historyHint = /received|revised|accepted|submitted|published|publication date|available online|first (?:posted )?online|version of record|收稿|修回|修订|投稿|录用|接收|接受|出版|刊出|发表|网络首发|正式版本/i;

  function collectHistory(result, dates) {
    for (const [key, date] of Object.entries(dates)) {
      if (!result[key] || (key === 'revisedDate' && date > result[key])) result[key] = date;
    }
  }

  function pageHistory() {
    const result = {};
    for (const node of document.querySelectorAll(historyNodes)) {
      if (node.closest?.(unrelated) || node.textContent.length > 3000) continue;
      const line = node.textContent.replace(/(\d{4}-\d{1,2}-\d{1,2})\s*收修定稿/g, '修回日期: $1');
      collectHistory(result, historyDates(line));
    }
    if (milestoneFields.every((field) => result[field])) return result;
    // Only inspect the parents of possible labels, not textContent on every ancestor.
    const candidates = new Set();
    if (document.createTreeWalker && document.body) {
      const walker = document.createTreeWalker(document.body, 4 /* SHOW_TEXT */);
      for (let text; (text = walker.nextNode());) {
        if (text.length > 600 || !historyHint.test(text.data)) continue;
        const parent = text.parentElement;
        if (!parent || parent.matches('script, style, noscript, textarea, code')) continue;
        // Some advance-publication notices are bare text inside a long header.
        if (/first posted online/i.test(text.data) && !parent.closest(unrelated)) collectHistory(result, historyDates(text.data));
        candidates.add(parent);
        if (parent.parentElement?.childElementCount <= 15) candidates.add(parent.parentElement);
      }
    } else {
      for (const node of document.querySelectorAll('dt, dd, th, td, p, li, div, span, strong, b, time')) candidates.add(node);
    }
    for (const node of candidates) {
      if (node.childElementCount > 15) continue;
      const source = node.textContent;
      if (!source || source.length > 600 || !historyHint.test(source) || node.closest?.(unrelated)) continue;
      collectHistory(result, historyDates(source));
      const next = node.nextElementSibling;
      if (next && source.length < 45 && next.textContent.length < 60) {
        collectHistory(result, historyDates(`${source} ${next.getAttribute?.('datetime') || next.textContent}`));
      }
    }
    return result;
  }

  function extractDoi(jsonLd, canonicalUrl) {
    const metadataValues = [
      ...getMetaValues('citation_doi', 'prism.doi', 'article:doi'),
      ...getMetaValues('dc.identifier', 'dcterms.identifier')
        .filter((value) => DOI_PATTERN.test(value)),
    ];

    const identifiers = Array.isArray(jsonLd?.identifier) ? jsonLd.identifier : [jsonLd?.identifier];
    for (const identifier of identifiers) {
      if (typeof identifier === 'string') {
        metadataValues.push(identifier);
      } else if (identifier && typeof identifier === 'object' && /doi/i.test(String(identifier.propertyID || identifier.name || ''))) {
        metadataValues.push(identifier.value || identifier['@value'] || '');
      }
    }

    for (const value of metadataValues) {
      const doi = normalizeDoi(value);
      if (doi) return { doi, lookupDoi: zoteroDoi(value) };
    }

    // Only inspect URLs that identify the current page as a DOI page. Do not
    // scan every link: a social profile may contain a link to somebody else's DOI.
    for (const value of [canonicalUrl, location.href]) {
      try {
        const url = new URL(value, location.href);
        const isDoiUrl = /(^|\.)doi\.org$/i.test(url.hostname) ||
          /\/doi(?:\/|$)/i.test(url.pathname) ||
          DOI_PATTERN.test(url.pathname);
        if (!isDoiUrl) continue;
        const doi = normalizeDoi(value);
        if (doi) return { doi, lookupDoi: zoteroDoi(url.pathname.match(/10\.\d{4,9}\/.+$/i)?.[0]) };
      } catch {
        // Ignore malformed canonical URLs.
      }
    }

    return { doi: '' };
  }

  function isScienceDirectArticle() {
    return /(^|\.)sciencedirect\.com$/i.test(location.hostname) && /^\/science\/(?:article|chapter)\//i.test(location.pathname);
  }

  function isScienceDirectChapter() {
    return isScienceDirectArticle() && /^\/science\/chapter\//i.test(location.pathname);
  }

  function webLink(value) {
    if (typeof value !== 'string' || !value.trim() || value.trim().startsWith('#')) return '';
    try {
      const url = new URL(value, location.href);
      if (!/^https?:$/.test(url.protocol) || url.username || url.password) return '';
      return url.href;
    } catch { return ''; }
  }

  function authorLink(value) {
    const href = webLink(value);
    if (!href) return '';
    const url = new URL(href);
    if (/%7B%7B/i.test(url.pathname) || (/^(?:www\.)?orcid\.org$/i.test(url.hostname) && !validOrcid(url.pathname.slice(1)))) return '';
    if (/^scholar\.google\./.test(url.hostname) && (url.searchParams.has('view_op') || url.searchParams.has('citation_for_view'))) return '';
    url.hash = '';
    // Keep identity parameters, never tracking, login or signed query strings.
    for (const param of [...url.searchParams.keys()]) {
      if (!/^(user|id|authorID|personID|uid|auid|ContribAuthorRaw|author|profile|slug)$/i.test(param)) url.searchParams.delete(param);
    }
    url.searchParams.sort();
    return url.href;
  }

  function validOrcid(value) {
    const digits = cleanText(value).replace(/^(?:https?:\/\/(?:www\.)?orcid\.org\/|orcid(?:\s+id)?\s*:?\s*)/i, '')
      .replace(/\/?[?#].*$/, '').replace(/\/$/, '').replace(/-/g, '').toUpperCase();
    if (!/^\d{15}[\dX]$/.test(digits)) return '';
    let total = 0;
    for (const digit of digits.slice(0, 15)) total = (total + Number(digit)) * 2;
    const check = (12 - total % 11) % 11;
    return digits[15] === (check === 10 ? 'X' : String(check)) ? digits.match(/.{4}/g).join('-') : '';
  }

  const pendingField = /\{\{[^{}]+\}\}|^(?:loading|please wait|not available|n\/a|undefined|null|\[object Object\]|正在加载|加载中|暂无)[.。…\s]*$/i;

  function emailOf(value) {
    let email = cleanText(value).replace(/^mailto:/i, '').split('?')[0];
    try { email = decodeURIComponent(email); } catch { /* keep the original */ }
    email = email.toLowerCase();
    return !/[*…•{}\[\]]|\.\./.test(email) && /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email) ? email : '';
  }

  function nameKey(name) {
    return cleanText(name).normalize('NFKC').toLowerCase().replace(/^([^,]+),\s*([^,]+)$/, '$2 $1');
  }

  const personFields = ['aliases', 'emails', 'affiliations', 'affiliationDetails', 'profileAffiliations', 'links', 'roles', 'subjects', 'sources'];

  // Keep the original affiliation string for exports and old histories. Only
  // separate address components when the source marks them or supplies a clear suffix.
  const unitPattern = /\b(?:university|universit[éeä]t?|institute|college|hospital|school|academy|department|faculty|division|labs?|laborator(?:y|ies)|centre|center|research|foundation|company|inc|ltd|ministry of)\b|大学|学院|研究[所院]|实验室|医院|中心|公司/i;
  const placeNodes = '[itemprop="addressLocality"], [itemprop="addressRegion"], [itemprop="addressCountry"], .city, .country, .region, .state, [data-location]';

  // ISO 3166-1 alpha-2 + alpha-3 pairs. Display names come from the browser's
  // CLDR data, not a network service. Read codes only in a country position.
  const regionPairs = `ADAND AEARE AFAFG AGATG AIAIA ALALB AMARM AOAGO AQATA ARARG ASASM ATAUT AUAUS AWABW AXALA AZAZE
    BABIH BBBRB BDBGD BEBEL BFBFA BGBGR BHBHR BIBDI BJBEN BLBLM BMBMU BNBRN BOBOL BQBES BRBRA BSBHS BTBTN BVBVT BWBWA BYBLR BZBLZ
    CACAN CCCCK CDCOD CFCAF CGCOG CHCHE CICIV CKCOK CLCHL CMCMR CNCHN COCOL CRCRI CUCUB CVCPV CWCUW CXCXR CYCYP CZCZE
    DEDEU DJDJI DKDNK DMDMA DODOM DZDZA ECECU EEEST EGEGY EHESH ERERI ESESP ETETH FIFIN FJFJI FKFLK FMFSM FOFRO FRFRA
    GAGAB GBGBR GDGRD GEGEO GFGUF GGGGY GHGHA GIGIB GLGRL GMGMB GNGIN GPGLP GQGNQ GRGRC GSSGS GTGTM GUGUM GWGNB GYGUY
    HKHKG HMHMD HNHND HRHRV HTHTI HUHUN IDIDN IEIRL ILISR IMIMN ININD IOIOT IQIRQ IRIRN ISISL ITITA JEJEY JMJAM JOJOR JPJPN
    KEKEN KGKGZ KHKHM KIKIR KMCOM KNKNA KPPRK KRKOR KWKWT KYCYM KZKAZ LALAO LBLBN LCLCA LILIE LKLKA LRLBR LSLSO LTLTU LULUX LVLVA LYLBY
    MAMAR MCMCO MDMDA MEMNE MFMAF MGMDG MHMHL MKMKD MLMLI MMMMR MNMNG MOMAC MPMNP MQMTQ MRMRT MSMSR MTMLT MUMUS MVMDV MWMWI MXMEX MYMYS MZMOZ
    NANAM NCNCL NENER NFNFK NGNGA NINIC NLNLD NONOR NPNPL NRNRU NUNIU NZNZL OMOMN PAPAN PEPER PFPYF PGPNG PHPHL PKPAK PLPOL PMSPM PNPCN PRPRI PSPSE PTPRT PWPLW PYPRY
    QAQAT REREU ROROU RSSRB RURUS RWRWA SASAU SBSLB SCSYC SDSDN SESWE SGSGP SHSHN SISVN SJSJM SKSVK SLSLE SMSMR SNSEN SOSOM SRSUR SSSSD STSTP SVSLV SXSXM SYSYR SZSWZ
    TCTCA TDTCD TFATF TGTGO THTHA TJTJK TKTKL TLTLS TMTKM TNTUN TOTON TRTUR TTTTO TVTUV TWTWN TZTZA UAUKR UGUGA UMUMI USUSA UYURY UZUZB
    VAVAT VCVCT VEVEN VGVGB VIVIR VNVNM VUVUT WFWLF WSWSM YEYEM YTMYT ZAZAF ZMZMB ZWZWE`;
  const countries = new Map();
  const countryKey = (s) => venueKey(s).replace(/[. '’\-]/g, '');
  function countryInfo(label) {
    if (!label) return null;
    if (!countries.size) {
      const en = new Intl.DisplayNames('en', { type: 'region' });
      const zh = new Intl.DisplayNames('zh-CN', { type: 'region' });
      for (const pair of regionPairs.split(/\s+/)) {
        const code = pair.slice(0, 2);
        const name = en.of(code);
        for (const key of [code, pair.slice(2), name, zh.of(code)]) countries.set(countryKey(key), { code, name });
      }
      for (const [alias, code] of Object.entries({ UK: 'GB', 'United States of America': 'US', 'Great Britain': 'GB',
        PRC: 'CN', 'P.R. China': 'CN', 'People’s Republic of China': 'CN', 'Republic of Korea': 'KR', 'Russian Federation': 'RU',
        'Czech Republic': 'CZ', Turkey: 'TR', UAE: 'AE', '中华人民共和国': 'CN' })) countries.set(countryKey(alias), countries.get(code.toLowerCase()));
    }
    return countries.get(countryKey(label)) || null;
  }

  // Publishers sometimes concatenate their formatted, structured and original
  // addresses. Compare letters/digits without punctuation but keep the source text.
  function singleAddress(text) {
    const chars = [...text.matchAll(/[\p{L}\p{N}]/gu)];
    const key = chars.map((m) => m[0]).join('').toLowerCase();
    if (key.length < 40) return text;
    const next = key.indexOf(key.slice(0, 20), 20);
    if (next < 0 || key.slice(next, next + Math.floor(next * .75)) !== key.slice(0, Math.floor(next * .75))) return text;
    const first = text.slice(0, chars[next].index).replace(/[,，;\s]+$/, '');
    const rest = text.slice(chars[next].index);
    return /[,，]/.test(first) || !/[,，]/.test(rest) ? first : singleAddress(rest);
  }

  const university = /\b(?:university|universit[éeä]t?|universitas|universidad|universidade|universiteit|polytechnic|academy of sciences|institute of technology)\b|\buniversit[àé](?!\p{L})|大学|科学院/iu;
  const localPlace = /^(?:(?:university|college) (?:park|station|city|place)|state college|大学帕克|大学公园|大学城|州学院市)(?:\s+(?:[a-z.]{2,5}|\d{4,6}(?:-\d{4})?))*$/i;
  const usState = /^(?:AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)$/;
  // UI aliases are separate from the original byline, URLs and export data.
  // A postal abbreviation is a region only within the right address context.
  function nameIndex(lines, key = (name) => venueKey(name).replace(/\./g, '')) {
    // On non-article pages and in collapsed lists, keep the dictionaries as text.
    const index = new Map();
    function get(k) {
      if (lines) {
        for (const line of lines.trim().split(/\s*;\s*|\n\s*/)) {
          const [en, zh, ...aliases] = line.trim().split('|');
          if (!en || !zh) continue;
          const pair = { en, zh };
          for (const name of [en, zh, ...aliases]) index.set(key(name), pair);
        }
        lines = '';
      }
      return index.get(k);
    }
    return { get, has: (k) => Boolean(get(k)), set: (k, value) => index.set(k, value) };
  }

  const states = nameIndex(`
    Alabama|阿拉巴马州|AL;Alaska|阿拉斯加州|AK;Arizona|亚利桑那州|AZ;Arkansas|阿肯色州|AR
    California|加利福尼亚州|CA|加州;Colorado|科罗拉多州|CO;Connecticut|康涅狄格州|CT;Delaware|特拉华州|DE
    District of Columbia|哥伦比亚特区|DC;Florida|佛罗里达州|FL;Georgia|佐治亚州|GA;Hawaii|夏威夷州|HI
    Idaho|爱达荷州|ID;Illinois|伊利诺伊州|IL;Indiana|印第安纳州|IN;Iowa|艾奥瓦州|IA|爱荷华州
    Kansas|堪萨斯州|KS;Kentucky|肯塔基州|KY;Louisiana|路易斯安那州|LA;Maine|缅因州|ME
    Maryland|马里兰州|MD;Massachusetts|马萨诸塞州|MA|麻省;Michigan|密歇根州|MI;Minnesota|明尼苏达州|MN
    Mississippi|密西西比州|MS;Missouri|密苏里州|MO;Montana|蒙大拿州|MT;Nebraska|内布拉斯加州|NE
    Nevada|内华达州|NV;New Hampshire|新罕布什尔州|NH;New Jersey|新泽西州|NJ;New Mexico|新墨西哥州|NM
    New York State|纽约州|NY|New York;North Carolina|北卡罗来纳州|NC;North Dakota|北达科他州|ND;Ohio|俄亥俄州|OH
    Oklahoma|俄克拉何马州|OK;Oregon|俄勒冈州|OR;Pennsylvania|宾夕法尼亚州|PA|宾州;Rhode Island|罗得岛州|RI
    South Carolina|南卡罗来纳州|SC;South Dakota|南达科他州|SD;Tennessee|田纳西州|TN;Texas|得克萨斯州|TX|德克萨斯州|德州
    Utah|犹他州|UT;Vermont|佛蒙特州|VT;Virginia|弗吉尼亚州|VA;Washington State|华盛顿州|WA|Washington
    West Virginia|西弗吉尼亚州|WV;Wisconsin|威斯康星州|WI;Wyoming|怀俄明州|WY`);
  const usCampusCodes = new Map();
  const cities = nameIndex(`
    University Park|University Park|大学帕克|大学公园;State College|州学院市;Pittsburgh|匹兹堡;Philadelphia|费城;New York City|纽约市|NYC|New York|纽约
    Crawley|克劳利;Bentley|本特利;Clayton|克莱顿;Parkville|帕克维尔;St Lucia|圣卢西亚|Saint Lucia;Kensington|肯辛顿;Callaghan|卡拉汉;Wollongong|卧龙岗;Newcastle|纽卡斯尔;Hobart|霍巴特;Darwin|达尔文;Geelong|吉朗;Gold Coast|黄金海岸;Townsville|汤斯维尔;Adelaide|阿德莱德;Kalgoorlie|卡尔古利;Bundoora|邦杜拉;North Ryde|北赖德;Joondalup|琼达卢普;Brisbane|布里斯班;Wellington|惠灵顿;Christchurch|基督城;Dunedin|达尼丁
    Kowloon|九龙;Hung Hom|红磡;Sha Tin|沙田|Shatin;Clear Water Bay|清水湾;Hsinchu|新竹;Tainan|台南;Kaohsiung|高雄;Taichung|台中;Tsukuba|筑波;Fukuoka|福冈;Yokohama|横滨;Sendai|仙台;Sapporo|札幌;Nagoya|名古屋;Kobe|神户;Hiroshima|广岛;Pohang|浦项;Busan|釜山;Daejeon|大田;Suwon|水原;Daegu|大邱
    Weihai|威海;Yantai|烟台;Wenzhou|温州;Quanzhou|泉州;Baoding|保定;Xiangtan|湘潭;Zhuzhou|株洲;Dongying|东营;Yichang|宜昌;Chongqing|重庆;Xining|西宁;Hohhot|呼和浩特;Yinchuan|银川;Zhenjiang|镇江;Xiangyang|襄阳;Foshan|佛山;Zhuhai|珠海;Dongguan|东莞;Guilin|桂林;Luoyang|洛阳;Wuhu|芜湖;Daqing|大庆;Fuxin|阜新;Anshan|鞍山;Qingdao|青岛;Beijing|北京|BJ|Peking
    Cardiff|卡迪夫;Exeter|埃克塞特;Nottingham|诺丁汉;Liverpool|利物浦;Southampton|南安普敦;Coventry|考文垂;Leicester|莱斯特;Durham|达勒姆;Aberdeen|阿伯丁;Bath|巴斯;Belfast|贝尔法斯特;York|约克;Reading|雷丁;Lancaster|兰开斯特;Brighton|布莱顿;Dublin|都柏林;Cork|科克
    Aachen|亚琛;Bochum|波鸿;Freiberg|弗赖贝格;Freiburg|弗赖堡;Karlsruhe|卡尔斯鲁厄;Darmstadt|达姆施塔特;Stuttgart|斯图加特;Hamburg|汉堡;Hanover|汉诺威|Hannover;Dresden|德累斯顿;Cologne|科隆|Köln;Frankfurt|法兰克福;Heidelberg|海德堡;Bonn|波恩;Göttingen|哥廷根|Goettingen;Leipzig|莱比锡;Potsdam|波茨坦;Kiel|基尔;Dortmund|多特蒙德
    Leiden|莱顿;Utrecht|乌得勒支;Rotterdam|鹿特丹;Wageningen|瓦赫宁根;Groningen|格罗宁根;Eindhoven|埃因霍温;Enschede|恩斯赫德;Leuven|鲁汶;Ghent|根特|Gent;Brussels|布鲁塞尔;Antwerp|安特卫普;Lyon|里昂;Toulouse|图卢兹;Bordeaux|波尔多;Strasbourg|斯特拉斯堡;Marseille|马赛;Nice|尼斯;Nancy|南锡;Geneva|日内瓦|Genève;Basel|巴塞尔;Bern|伯尔尼;Graz|格拉茨;Innsbruck|因斯布鲁克;Leoben|莱奥本
    Helsinki|赫尔辛基;Espoo|埃斯波;Oulu|奥卢;Gothenburg|哥德堡|Göteborg;Lund|隆德;Uppsala|乌普萨拉;Luleå|吕勒奥|Lulea;Trondheim|特隆赫姆;Bergen|卑尔根;Copenhagen|哥本哈根;Aarhus|奥胡斯;Lisbon|里斯本|Lisboa;Porto|波尔图;Bologna|博洛尼亚;Turin|都灵|Torino;Padua|帕多瓦|Padova;Naples|那不勒斯|Napoli;Florence|佛罗伦萨;Valencia|瓦伦西亚;Granada|格拉纳达;Warsaw|华沙;Kraków|克拉科夫|Krakow;Prague|布拉格;Budapest|布达佩斯;Moscow|莫斯科;Saint Petersburg|圣彼得堡|St Petersburg
    Tucson|图森;Tempe|坦佩;Phoenix|菲尼克斯;Tucson|图森;College Park|College Park;Champaign|香槟;Urbana|厄巴纳;West Lafayette|西拉法叶;Blacksburg|布莱克斯堡;Raleigh|罗利;Chapel Hill|教堂山;Charlottesville|夏洛茨维尔;New Haven|纽黑文;Columbus|哥伦布;Corvallis|科瓦利斯;Fort Collins|柯林斯堡;Lafayette|拉斐特;Reno|里诺;Salt Lake City|盐湖城;Houston|休斯敦|休斯顿;Miami|迈阿密;Gainesville|盖恩斯维尔;Orlando|奥兰多;Newark|纽瓦克;Buffalo|布法罗;Rochester|罗切斯特;Providence|普罗维登斯;Evanston|埃文斯顿;Boulder|博尔德;East Lansing|东兰辛;Ames|艾奥瓦州艾姆斯;St Louis|圣路易斯|Saint Louis;Iowa City|艾奥瓦城;Knoxville|诺克斯维尔;Nashville|纳什维尔
    Kingston|金斯顿;Quebec City|魁北克市|Québec City;Winnipeg|温尼伯;Saskatoon|萨斯卡通;Hamilton|汉密尔顿;Halifax|哈利法克斯;Burnaby|本拿比;Sudbury|萨德伯里;Mexico City|墨西哥城;São Paulo|圣保罗|Sao Paulo;Campinas|坎皮纳斯;Rio de Janeiro|里约热内卢;Belo Horizonte|贝洛奥里藏特;Santiago|圣地亚哥;Buenos Aires|布宜诺斯艾利斯;Bogotá|波哥大|Bogota;Lima|利马
    Los Angeles|洛杉矶|LA;San Francisco|旧金山|SF|San Fran;San Diego|圣迭戈;Washington, DC|华盛顿特区|Washington DC
    Seattle|西雅图;Boston|波士顿;Cambridge|剑桥;Berkeley|伯克利;Stanford|斯坦福;Pasadena|帕萨迪纳;Denver|丹佛;Boulder|博尔德
    Chicago|芝加哥;Houston|休斯敦|休斯顿;Austin|奥斯汀;Dallas|达拉斯;Golden|戈尔登;Ann Arbor|安娜堡;Baltimore|巴尔的摩
    Ithaca|伊萨卡;Princeton|普林斯顿;Atlanta|亚特兰大;Columbus|哥伦布;Minneapolis|明尼阿波利斯;Madison|麦迪逊;College Station|大学城
    Athens|雅典;Tbilisi|第比利斯;New Orleans|新奥尔良;Baton Rouge|巴吞鲁日;Washington|华盛顿;Victoria|维多利亚
    Toronto|多伦多;Vancouver|温哥华;Ottawa|渥太华;Montreal|蒙特利尔|Montréal;Edmonton|埃德蒙顿;Calgary|卡尔加里;Waterloo|滑铁卢
    London|伦敦|LDN;Oxford|牛津;Manchester|曼彻斯特;Birmingham|伯明翰;Sheffield|谢菲尔德;Edinburgh|爱丁堡;Glasgow|格拉斯哥;Leeds|利兹;Bristol|布里斯托尔
    Paris|巴黎;Grenoble|格勒诺布尔;Berlin|柏林;Munich|慕尼黑|München;Zurich|苏黎世|Zürich;Lausanne|洛桑;Vienna|维也纳|Wien;Delft|代尔夫特;Amsterdam|阿姆斯特丹;Stockholm|斯德哥尔摩;Oslo|奥斯陆;Madrid|马德里;Barcelona|巴塞罗那;Rome|罗马|Roma;Milan|米兰|Milano
    Sydney|悉尼;Melbourne|墨尔本;Perth|珀斯;Canberra|堪培拉;Brisbane|布里斯班;Adelaide|阿德莱德;Auckland|奥克兰
    Singapore|新加坡;Tokyo|东京;Kyoto|京都;Osaka|大阪;Seoul|首尔;Daejeon|大田;New Delhi|新德里;Mumbai|孟买;Bengaluru|班加罗尔|Bangalore
    Beijing|北京|BJ|Peking;Shanghai|上海|SH;Tianjin|天津|TJ;Chongqing|重庆|CQ;Guangzhou|广州|GZ;Shenzhen|深圳|SZ;Hong Kong|香港|HK;Macao|澳门|Macau;Taipei|台北
    Nanjing|南京;Wuhan|武汉;Chengdu|成都;Xi'an|西安|Xian|Xi’an;Hangzhou|杭州;Jinan|济南;Qingdao|青岛;Xuzhou|徐州;Hefei|合肥;Changsha|长沙;Zhengzhou|郑州;Dalian|大连;Shenyang|沈阳
    Harbin|哈尔滨;Changchun|长春;Taiyuan|太原;Shijiazhuang|石家庄;Kunming|昆明;Guiyang|贵阳;Lanzhou|兰州;Urumqi|乌鲁木齐|Ürümqi;Nanchang|南昌;Fuzhou|福州;Xiamen|厦门;Suzhou|苏州;Ningbo|宁波;Wuxi|无锡;Nanning|南宁;Haikou|海口;Qinhuangdao|秦皇岛;Jiaozuo|焦作;Huainan|淮南;Tangshan|唐山`);
  const schoolKey = (name) => venueKey(name).replace(/^the /, '').replace(/\./g, '')
    .replace(/mining\s*&\s*technology/g, 'mining and technology').replace(/\s*\(\s*/g, ' (').replace(/\s*\)/g, ')')
    .replace(/\s*[–—-]\s*/g, '-');
  const schools = nameIndex(`
    Pennsylvania State University|宾夕法尼亚州立大学|Penn State|Penn State University|宾州州立大学;University of Pennsylvania|宾夕法尼亚大学|宾大
    Massachusetts Institute of Technology|麻省理工学院|MIT;California Institute of Technology|加州理工学院|Caltech;Stanford University|斯坦福大学;Harvard University|哈佛大学;Princeton University|普林斯顿大学;Cornell University|康奈尔大学
    University of California|加利福尼亚大学|加州大学
    University of Wollongong|伍伦贡大学|卧龙岗大学;University of Newcastle|纽卡斯尔大学;University of Tasmania|塔斯马尼亚大学;University of Adelaide|阿德莱德大学;University of South Australia|南澳大学;University of Technology Sydney|悉尼科技大学|University of Technology, Sydney;Queensland University of Technology|昆士兰科技大学;RMIT University|皇家墨尔本理工大学|Royal Melbourne Institute of Technology;Deakin University|迪肯大学;Macquarie University|麦考瑞大学;Griffith University|格里菲斯大学;La Trobe University|拉筹伯大学;Murdoch University|默多克大学;Edith Cowan University|埃迪斯科文大学;Western Sydney University|西悉尼大学;Flinders University|弗林德斯大学;James Cook University|詹姆斯库克大学;University of Auckland|奥克兰大学;University of Canterbury|坎特伯雷大学;University of Otago|奥塔哥大学;Victoria University of Wellington|惠灵顿维多利亚大学
    Beijing Institute of Technology|北京理工大学;Beihang University|北京航空航天大学|Beijing University of Aeronautics and Astronautics;Beijing Normal University|北京师范大学;Beijing Jiaotong University|北京交通大学;Beijing University of Technology|北京工业大学;University of Science and Technology Beijing|北京科技大学;China Agricultural University|中国农业大学;North China Electric Power University|华北电力大学;Renmin University of China|中国人民大学;Nankai University|南开大学;Southeast University|东南大学;Nanjing University of Aeronautics and Astronautics|南京航空航天大学;Nanjing University of Science and Technology|南京理工大学;Nanjing University of Information Science and Technology|南京信息工程大学;Nanjing Tech University|南京工业大学;East China Normal University|华东师范大学;East China University of Science and Technology|华东理工大学;Shanghai University|上海大学;ShanghaiTech University|上海科技大学;Xiamen University|厦门大学;Fuzhou University|福州大学;Zhejiang University of Technology|浙江工业大学;Ningbo University|宁波大学;Soochow University|苏州大学
    Southwest University|西南大学;Southwest University of Science and Technology|西南科技大学;Southwest Petroleum University|西南石油大学;Chengdu University of Technology|成都理工大学;University of Electronic Science and Technology of China|电子科技大学;Chang'an University|长安大学|Chang’an University;Xi'an University of Science and Technology|西安科技大学;Xi'an University of Architecture and Technology|西安建筑科技大学;Xidian University|西安电子科技大学;Northwestern Polytechnical University|西北工业大学;Lanzhou University|兰州大学;Ocean University of China|中国海洋大学;China Three Gorges University|三峡大学;Hefei University of Technology|合肥工业大学;Anhui University of Science and Technology|安徽理工大学;Henan Polytechnic University|河南理工大学;Taiyuan University of Technology|太原理工大学;Shandong University of Science and Technology|山东科技大学;Liaoning Technical University|辽宁工程技术大学;Kunming University of Science and Technology|昆明理工大学;University of Science and Technology Liaoning|辽宁科技大学;Wuhan University of Technology|武汉理工大学;Hunan University|湖南大学;Hunan University of Science and Technology|湖南科技大学;Guangxi University|广西大学;Guizhou University|贵州大学;Zhengzhou University|郑州大学;Yunnan University|云南大学;Shenzhen University|深圳大学;Southern University of Science and Technology|南方科技大学;City University of Hong Kong|香港城市大学|香港城市大學;Hong Kong Baptist University|香港浸会大学;University of Macau|澳门大学;Macau University of Science and Technology|澳门科技大学
    Institute of Rock and Soil Mechanics|岩土力学研究所;Institute of Geology and Geophysics|地质与地球物理研究所;Institute of Mechanics|力学研究所;National Cheng Kung University|成功大学;National Tsing Hua University|清华大学（新竹）;National Yang Ming Chiao Tung University|阳明交通大学;Academia Sinica|中央研究院;Tohoku University|东北大学（日本）;Osaka University|大阪大学;Hokkaido University|北海道大学;Kyushu University|九州大学;Nagoya University|名古屋大学;University of Tsukuba|筑波大学;Tokyo Institute of Technology|东京工业大学;Institute of Science Tokyo|东京科学大学;Keio University|庆应义塾大学;Waseda University|早稻田大学;Kobe University|神户大学;Hiroshima University|广岛大学;Korea Advanced Institute of Science and Technology|韩国科学技术院|KAIST;Korea University|高丽大学;Yonsei University|延世大学;Hanyang University|汉阳大学;Pohang University of Science and Technology|浦项科技大学|POSTECH;Sungkyunkwan University|成均馆大学;Indian Institute of Science|印度科学理学院;Indian Institute of Technology Bombay|印度理工学院孟买分校;Indian Institute of Technology Delhi|印度理工学院德里分校;Indian Institute of Technology Madras|印度理工学院马德拉斯分校
    University of Bristol|布里斯托大学;University of Leeds|利兹大学;University of Sheffield|谢菲尔德大学;University of Birmingham|伯明翰大学;University of Nottingham|诺丁汉大学;University of Southampton|南安普敦大学;University of Liverpool|利物浦大学;University of Glasgow|格拉斯哥大学;University of Warwick|华威大学;University of Exeter|埃克塞特大学;University of Aberdeen|阿伯丁大学;University of Bath|巴斯大学;University of Leicester|莱斯特大学;University of York|约克大学;Durham University|杜伦大学;Cardiff University|卡迪夫大学;Newcastle University|纽卡斯尔大学（英国）;Lancaster University|兰卡斯特大学;Heriot-Watt University|赫瑞瓦特大学;King's College London|伦敦国王学院;Queen Mary University of London|伦敦玛丽女王大学;Queen's University Belfast|贝尔法斯特女王大学;Trinity College Dublin|都柏林圣三一大学;University College Dublin|都柏林大学
    University of Zurich|苏黎世大学;University of Geneva|日内瓦大学;University of Bern|伯尔尼大学;University of Basel|巴塞尔大学;École Polytechnique Fédérale de Lausanne|洛桑联邦理工学院|EPFL|Swiss Federal Institute of Technology Lausanne;RWTH Aachen University|亚琛工业大学;Karlsruhe Institute of Technology|卡尔斯鲁厄理工学院;Technical University of Berlin|柏林工业大学|Technische Universität Berlin;Technical University of Darmstadt|达姆施塔特工业大学;TU Dresden|德累斯顿工业大学|Dresden University of Technology;University of Stuttgart|斯图加特大学;Ruhr University Bochum|波鸿鲁尔大学|Ruhr-Universität Bochum;TU Bergakademie Freiberg|弗赖贝格工业大学;Leibniz University Hannover|汉诺威莱布尼茨大学;Heidelberg University|海德堡大学;Ludwig Maximilian University of Munich|慕尼黑大学|LMU Munich;Humboldt University of Berlin|柏林洪堡大学;University of Freiburg|弗赖堡大学;University of Hamburg|汉堡大学;University of Bonn|波恩大学;University of Göttingen|哥廷根大学;University of Vienna|维也纳大学;TU Wien|维也纳工业大学|Vienna University of Technology;Graz University of Technology|格拉茨工业大学;Montanuniversität Leoben|莱奥本矿业大学
    University of Amsterdam|阿姆斯特丹大学;Utrecht University|乌得勒支大学;Leiden University|莱顿大学;University of Groningen|格罗宁根大学;University of Twente|特文特大学;Eindhoven University of Technology|埃因霍温理工大学;Wageningen University and Research|瓦赫宁根大学与研究中心|Wageningen University & Research;KU Leuven|鲁汶大学|Katholieke Universiteit Leuven;Ghent University|根特大学;University of Antwerp|安特卫普大学;Sorbonne University|索邦大学|Sorbonne Université;Université Paris-Saclay|巴黎萨克雷大学|Paris-Saclay University;Université Grenoble Alpes|格勒诺布尔阿尔卑斯大学|University Grenoble Alpes;École Polytechnique|巴黎综合理工学院;University of Oslo|奥斯陆大学;Norwegian University of Science and Technology|挪威科技大学|NTNU;KTH Royal Institute of Technology|瑞典皇家理工学院;Lund University|隆德大学;Uppsala University|乌普萨拉大学;Chalmers University of Technology|查尔姆斯理工大学;Luleå University of Technology|吕勒奥理工大学;Stockholm University|斯德哥尔摩大学;University of Helsinki|赫尔辛基大学;Aalto University|阿尔托大学;University of Copenhagen|哥本哈根大学;Technical University of Denmark|丹麦技术大学;Aarhus University|奥胡斯大学
    Politecnico di Milano|米兰理工大学|Polytechnic University of Milan;Politecnico di Torino|都灵理工大学;University of Padua|帕多瓦大学;University of Bologna|博洛尼亚大学;Sapienza University of Rome|罗马第一大学;University of Barcelona|巴塞罗那大学;Technical University of Madrid|马德里理工大学|Universidad Politécnica de Madrid;Polytechnic University of Catalonia|加泰罗尼亚理工大学|Universitat Politècnica de Catalunya;University of Porto|波尔图大学;University of Lisbon|里斯本大学;Lomonosov Moscow State University|莫斯科国立大学;AGH University of Krakow|克拉科夫矿冶大学|AGH University of Science and Technology;Warsaw University of Technology|华沙理工大学;National Technical University of Athens|雅典国立技术大学
    Johns Hopkins University|约翰斯·霍普金斯大学;Carnegie Mellon University|卡内基梅隆大学;Northwestern University|西北大学（美国）;University of Chicago|芝加哥大学;University of Southern California|南加州大学;New York University|纽约大学;Duke University|杜克大学;Brown University|布朗大学;Rice University|莱斯大学;Georgia Institute of Technology|佐治亚理工学院|Georgia Tech;University of Illinois Urbana-Champaign|伊利诺伊大学厄巴纳-香槟分校|University of Illinois at Urbana-Champaign|UIUC;University of Wisconsin-Madison|威斯康星大学麦迪逊分校|University of Wisconsin–Madison;University of Minnesota|明尼苏达大学;University of Maryland, College Park|马里兰大学帕克分校|University of Maryland at College Park;Texas A&M University|得克萨斯农工大学;University of Arizona|亚利桑那大学;Arizona State University|亚利桑那州立大学;Ohio State University|俄亥俄州立大学;University of Florida|佛罗里达大学;Purdue University|普渡大学;Virginia Polytechnic Institute and State University|弗吉尼亚理工大学|Virginia Tech;University of Virginia|弗吉尼亚大学;University of Colorado Boulder|科罗拉多大学博尔德分校|University of Colorado at Boulder;University of Utah|犹他大学;University of North Carolina at Chapel Hill|北卡罗来纳大学教堂山分校;North Carolina State University|北卡罗来纳州立大学;Michigan State University|密歇根州立大学;Iowa State University|艾奥瓦州立大学;Colorado State University|科罗拉多州立大学;Oregon State University|俄勒冈州立大学;University of Waterloo|滑铁卢大学;Queen's University|女王大学;University of Calgary|卡尔加里大学;McMaster University|麦克马斯特大学;University of Ottawa|渥太华大学;University of Montreal|蒙特利尔大学|Université de Montréal;University of Manitoba|曼尼托巴大学;University of Saskatchewan|萨斯喀彻温大学;Simon Fraser University|西蒙菲莎大学;Dalhousie University|达尔豪斯大学;University of São Paulo|圣保罗大学|Universidade de São Paulo;University of Campinas|坎皮纳斯州立大学|Universidade Estadual de Campinas;Federal University of Rio de Janeiro|里约热内卢联邦大学;University of Chile|智利大学|Universidad de Chile;Pontifical Catholic University of Chile|智利天主教大学;National Autonomous University of Mexico|墨西哥国立自治大学|Universidad Nacional Autónoma de México;University of Buenos Aires|布宜诺斯艾利斯大学|Universidad de Buenos Aires
    Columbia University|哥伦比亚大学;Yale University|耶鲁大学;University of Michigan|密歇根大学;University of Washington|华盛顿大学;Colorado School of Mines|科罗拉多矿业学院;University of Pittsburgh|匹兹堡大学;University of Texas at Austin|得克萨斯大学奥斯汀分校
    University of Toronto|多伦多大学;University of British Columbia|英属哥伦比亚大学;University of Alberta|阿尔伯塔大学;McGill University|麦吉尔大学
    University of Cambridge|剑桥大学|Cambridge University;University of Oxford|牛津大学|Oxford University;Imperial College London|伦敦帝国理工学院|帝国理工学院;University College London|伦敦大学学院;University of Manchester|曼彻斯特大学;University of Edinburgh|爱丁堡大学
    ETH Zurich|苏黎世联邦理工学院|ETH Zürich|Swiss Federal Institute of Technology Zurich;Delft University of Technology|代尔夫特理工大学|TU Delft;Technical University of Munich|慕尼黑工业大学
    University of Sydney|悉尼大学;University of Melbourne|墨尔本大学;University of New South Wales|新南威尔士大学|UNSW Sydney;Monash University|蒙纳士大学|莫纳什大学;University of Queensland|昆士兰大学;Curtin University|科廷大学;University of Western Australia|西澳大学;Australian National University|澳大利亚国立大学
    National University of Singapore|新加坡国立大学;Nanyang Technological University|南洋理工大学;University of Tokyo|东京大学;Kyoto University|京都大学;Seoul National University|首尔大学
    Tsinghua University|清华大学;Peking University|北京大学;Zhejiang University|浙江大学;Shanghai Jiao Tong University|上海交通大学|Shanghai Jiaotong University;Fudan University|复旦大学;Tongji University|同济大学;Nanjing University|南京大学;University of Science and Technology of China|中国科学技术大学
    Wuhan University|武汉大学;Huazhong University of Science and Technology|华中科技大学;China University of Geosciences|中国地质大学;China University of Mining and Technology|中国矿业大学|China University of Mining & Technology;China University of Petroleum|中国石油大学;University of Chinese Academy of Sciences|中国科学院大学;Chinese Academy of Sciences|中国科学院
    Central South University|中南大学;Sichuan University|四川大学;Chongqing University|重庆大学;Shandong University|山东大学;Tianjin University|天津大学;Hohai University|河海大学;Dalian University of Technology|大连理工大学;Harbin Institute of Technology|哈尔滨工业大学;Xi'an Jiaotong University|西安交通大学;Southwest Jiaotong University|西南交通大学;Sun Yat-sen University|中山大学;South China University of Technology|华南理工大学;Jilin University|吉林大学;Northeastern University|东北大学;South China Normal University|华南师范大学
    University of Hong Kong|香港大学|香港大學;Hong Kong Polytechnic University|香港理工大学|香港理工大學|PolyU|HKPU;Hong Kong University of Science and Technology|香港科技大学|香港科技大學;Chinese University of Hong Kong|香港中文大学|香港中文大學;National Taiwan University|台湾大学
    China University of Mining and Technology (Beijing)|中国矿业大学（北京）|China University of Mining and Technology - Beijing|China University of Mining and Technology Beijing|CUMTB
    China University of Mining and Technology (Xuzhou)|中国矿业大学（徐州）|China University of Mining and Technology - Xuzhou
    China University of Geosciences (Beijing)|中国地质大学（北京）|China University of Geosciences - Beijing|China University of Geosciences Beijing|CUGB
    China University of Geosciences (Wuhan)|中国地质大学（武汉）|China University of Geosciences - Wuhan|China University of Geosciences Wuhan
    China University of Petroleum (Beijing)|中国石油大学（北京）|China University of Petroleum - Beijing|China University of Petroleum Beijing|CUPB
    China University of Petroleum (East China)|中国石油大学（华东）|China University of Petroleum - East China|China University of Petroleum East China
    Harbin Institute of Technology (Shenzhen)|哈尔滨工业大学（深圳）|Harbin Institute of Technology - Shenzhen
    Harbin Institute of Technology (Weihai)|哈尔滨工业大学（威海）|Harbin Institute of Technology - Weihai
    Chinese University of Hong Kong (Shenzhen)|香港中文大学（深圳）|Chinese University of Hong Kong - Shenzhen
    Hong Kong University of Science and Technology (Guangzhou)|香港科技大学（广州）|Hong Kong University of Science and Technology - Guangzhou`, schoolKey);

  // Match a named campus, never a system-wide acronym or an arbitrary city suffix.
  for (const [campus, zh, short] of [
    ['Berkeley','伯克利','UCB'], ['Davis','戴维斯','UCD'], ['Irvine','欧文','UCI'], ['Los Angeles','洛杉矶','UCLA'],
    ['Merced','默塞德','UCM'], ['Riverside','河滨','UCR'], ['San Diego','圣迭戈','UCSD'], ['San Francisco','旧金山','UCSF'],
    ['Santa Barbara','圣塔芭芭拉','UCSB'], ['Santa Cruz','圣克鲁兹','UCSC'],
  ]) {
    const pair = { en: `University of California, ${campus}`, zh: `加利福尼亚大学${zh}分校` };
    for (const alias of [pair.en, pair.zh, `University of California at ${campus}`, `University of California ${campus}`,
      `University of California (${campus})`, `University of California-${campus}`, `UC ${campus}`, `UC-${campus}`,
      `加州大学${zh}分校`, `加州大学（${zh}）`, `加利福尼亚大学（${zh}）`]) schools.set(schoolKey(alias), pair);
    // Short forms such as UCD also name unrelated institutions outside the US.
    if (short.length >= 4) schools.set(schoolKey(short), pair);
    else usCampusCodes.set(schoolKey(short), pair);
    cities.set(venueKey(campus), { en: campus, zh });
    cities.set(zh, { en: campus, zh });
  }
  const nationalSchools = new Map([
    ['US', nameIndex('University of Georgia|佐治亚大学|乔治亚大学')],
    ['GE', nameIndex('University of Georgia|格鲁吉亚大学')],
    ['AU', nameIndex('University of Western Australia|西澳大学|西澳大利亚大学|UWA;University of New South Wales|新南威尔士大学|UNSW|UNSW Sydney;Australian National University|澳大利亚国立大学|ANU;University of Technology Sydney|悉尼科技大学|UTS|University of Technology, Sydney')],
  ]);
  function schoolNames(name, country) {
    const key = schoolKey(name);
    if (country && country !== 'US' && key === 'mit') return;
    if (country === 'US' && usCampusCodes.has(key)) return usCampusCodes.get(key);
    return nationalSchools.get(country)?.get(key) || schools.get(key);
  }
  const cityKey = (name) => venueKey(name).replace(/\./g, '').replace(/([\p{Script=Han}])市$/u, '$1');
  const regionLabels = new Intl.DisplayNames('zh-CN', {type:'region'});
  const canada = nameIndex(`Ontario|安大略省|ON;British Columbia|不列颠哥伦比亚省|BC;Quebec|魁北克省|Québec|QC;Alberta|阿尔伯塔省|AB;Manitoba|曼尼托巴省|MB;Saskatchewan|萨斯喀彻温省|SK;Nova Scotia|新斯科舍省|NS
    New Brunswick|新不伦瑞克省|NB;Newfoundland and Labrador|纽芬兰与拉布拉多省|NL;Prince Edward Island|爱德华王子岛省|PE;Northwest Territories|西北地区|NT;Nunavut|努纳武特地区|NU;Yukon|育空地区|YT`);
  const australia = nameIndex(`New South Wales|新南威尔士州|NSW;Queensland|昆士兰州|QLD;Victoria|维多利亚州|VIC;Western Australia|西澳大利亚州|WA;South Australia|南澳大利亚州|SA;Tasmania|塔斯马尼亚州|TAS;Australian Capital Territory|澳大利亚首都领地|ACT;Northern Territory|北领地|NT`);
  const regions = new Map([['US', states], ['CA', canada], ['AU', australia]]);
  const shortCities = new Map([['US', ['nyc','la','sf']], ['CN', ['bj','sh','tj','cq','gz','sz','hk']], ['GB', ['ldn']]]);
  const unitCountry = (unit) => unit?.locations?.find((p) => p.kind === 'country')?.code || '';
  function areaNames(name, kind, country) {
    const key = cityKey(name);
    const region = country ? regions.get(country)?.get(key) : states.get(key) || canada.get(key) || australia.get(key);
    if (kind === 'region') return region;
    const city = cities.get(venueKey(name)) || cities.get(key);
    if (country && city && /^[a-z]{2,3}$/.test(key) && !shortCities.get(country)?.includes(key)) return region;
    return city || region;
  }

  function displayName(type, label, locale, { kind, country, labels } = {}) {
    if (type === 'institution') {
      return schoolNames(label, country)?.[locale] || labels?.[locale] || label;
    }
    if (type !== 'location') return label;
    const nation = kind === 'country' || !kind ? countryInfo(label) : null;
    if (kind !== 'country' && /^(?:university park|大学帕克|大学公园)$/i.test(label)) return 'University Park';
    if (nation && (kind === 'country' || nation.name === label)) return locale === 'zh' ? regionLabels.of(nation.code) : nation.name;
    const area = areaNames(label, kind, country);
    if (area) return area[locale];
    return nation ? (locale === 'zh' ? regionLabels.of(nation.code) : nation.name) : label;
  }

  // Some journal addresses put the locality and postcode before the organization.
  // Parse the printed locality, without supplying a country when it wasn't printed.
  function chinesePlace(text) {
    return text.replace(/^(?:河北|山西|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|海南|四川|贵州|云南|陕西|甘肃|青海|台湾)省?\s*(?=\p{Script=Han}{2})/u, '');
  }

  function affiliationParts(raw) {
    const leading = raw.match(/^中国([\p{Script=Han} ]{2,16}?)\s*(\d{6})\s+(.+)$/u);
    if (leading) return { name: leading[3], description: '', address: [`${chinesePlace(leading[1].trim())} ${leading[2]}`, '中国'] };
    const trailing = raw.match(/^(.+?)[，,]\s*([\p{Script=Han} ]{2,16}?)\s*(\d{6})$/u);
    if (trailing) {
      const school = trailing[1].match(/^(.+?大学)\s+(.+)$/);
      const lab = trailing[1].match(/^(.+?)[,，]\s*(.+?(?:研究所|大学|研究院))$/);
      return { name: school?.[1] || lab?.[2] || trailing[1], description: school?.[2] || lab?.[1] || '',
        address: [`${chinesePlace(trailing[2].trim())} ${trailing[3]}`] };
    }
    const pieces = singleAddress(raw).split(/\s*[,，;；]\s*/).filter(Boolean);
    for (let i = pieces.length - 1; i > 0; i--) {
      if (/^(?:ltd|inc)\.?$/i.test(pieces[i])) pieces.splice(i - 1, 2, `${pieces[i-1]}, ${pieces[i]}`);
    }
    let parent = -1;
    let lastUnit = -1;
    pieces.forEach((part, i) => {
      const school = university.test(part) || schools.has(schoolKey(part)) || (usCampusCodes.has(schoolKey(part)) && countryInfo(pieces.at(-1))?.code === 'US');
      // A trailing research group describes its department, not a city or a separate campus.
      if (lastUnit >= 0 && !school && /(?:\b(?:group|team|program(?:me)?|project)|研究组|课题组|团队)$/i.test(part)) {
        if (parent < 0) parent = lastUnit;
        lastUnit = i;
        return;
      }
      if (localPlace.test(part) || (!unitPattern.test(part) && !school)) return;
      lastUnit = i;
      if (school) parent = i;
    });
    if (lastUnit < 0) lastUnit = pieces.length >= 3 && countryInfo(pieces.at(-1)) ? 0 : pieces.length - 1;
    if (parent < 0) parent = lastUnit;
    const orgs = pieces.slice(0, lastUnit + 1);
    let name = pieces[parent] || raw;
    const campus = `${name}, ${pieces[lastUnit + 1]}`;
    if (parent === lastUnit && pieces[lastUnit + 1] && schools.has(schoolKey(campus))) {
      name = campus;
      lastUnit++;
    }
    const description = unique(orgs.filter((part, i) => i !== parent && venueKey(part) !== venueKey(name))).join(', ');
    const address = pieces.slice(lastUnit + 1);
    // Indonesian addresses can give the street, district, then city and postcode.
    if (/^Jl\.?\s/i.test(address[0]) && /^Indonesia$/i.test(address.at(-1)) && address.length >= 3) {
      const keep = /^\d{5}$/.test(address.at(-2)) ? 3 : 2;
      return { name, description, address: address.slice(-keep) };
    }
    return { name, description, address };
  }

  // Publications use both comma-separated addresses and compact forms like
  // “Crawley WA 6009 Australia”. Only split a region in the matching country.
  const postalPart = /(?:^|\s)(?:[A-Z]\d[A-Z]\s?\d[A-Z]\d|[A-Z]{1,2}\d[\dA-Z]?\s?\d[A-Z]{2}|\d{3}-\d{4}|\d{4,6}(?:-\d{3,4})?)(?=\s|$)/gi;
  function countrySuffix(label) {
    const normalized = cleanText(label).normalize('NFKC');
    const pair = normalized.match(/^(.+?)\s*\(([^)]+)\)$/);
    if (pair && countryInfo(pair[1])?.code && countryInfo(pair[1]).code === countryInfo(pair[2])?.code) {
      return { nation: countryInfo(pair[1]) };
    }
    const nation = countryInfo(normalized);
    if (nation) return { nation };
    const combined = normalized.match(/^(.+?)\s+(United States(?: of America)?|United Kingdom|Australia|Canada|China|Germany|France|Japan|New Zealand|South Korea|U\.?S\.?A\.?|U\.?K\.?|AUS|AU|CAN|PRC)$/i);
    if (!combined) return {};
    const suffix = countryInfo(combined[2]);
    if (!suffix || regions.get(suffix.code)?.has(cityKey(normalized))) return {};
    return { nation: suffix, prefix: countryInfo(combined[1])?.code === suffix.code ? '' : combined[1] };
  }

  function splitRegion(label, country) {
    const names = regions.get(country);
    if (!names || !label || names.has(cityKey(label))) return null;
    const parts = cleanText(label).split(/\s+/);
    for (let i = Math.max(1, parts.length - 3); i < parts.length; i++) {
      const suffix = parts.slice(i).join(' ');
      if (names.has(cityKey(suffix))) return { locality: parts.slice(0, i).join(' '), region: suffix };
    }
    return null;
  }

  function normalizeAffiliation(input, items = []) {
    const source = resolveNode(input, items);
    const raw = cleanText(source?.raw || labelOf(source) || source?.text);
    if (!raw || raw.length > 2000 || pendingField.test(raw)) return null;
    const parts = affiliationParts(raw);
    const parent = resolveNode(values(source?.parentOrganization)[0], items);
    const explicit = cleanText(source?.raw && source.name);
    const knownParent = university.test(parts.name) || schools.has(schoolKey(parts.name));
    const name = labelOf(parent) || (explicit && !/[,，]/.test(explicit) && !knownParent ? explicit : parts.name);
    if (!name || name.length > 500 || pendingField.test(name)) return null;
    const description = cleanText(source?.description && source.raw ? source.description :
      parent ? [parts.description, parts.name].filter(Boolean).join(', ') : parts.description);
    const address = resolveNode(values(source?.address)[0], items);
    const entries = [...values(source?.locations), ...values(source?.location)];
    for (const [field, kind] of [['addressLocality','city'],['addressRegion','region'],['addressCountry','country']]) {
      const node = resolveNode(address?.[field], items);
      if (node) entries.push({ name: labelOf(node), url: node?.url, kind });
    }
    if (typeof address === 'string') entries.push(...address.split(/\s*[,，]\s*/));
    let labels = entries.length ? entries : parts.address;
    // Some older compact addresses lost the country completely when saved.
    if (entries.length && source?.raw && !entries.some((p) => p?.kind === 'country') && parts.address.length &&
        countrySuffix(parts.address.at(-1).replace(postalPart, ' ')).nation && !countryInfo(labelOf(entries.at(-1)))) labels = parts.address;
    let postal = cleanText(source?.postal || address?.postalCode || parts.address.join(' ').match(postalPart)?.[0]);
    const places = [];
    for (const place of labels) {
      const node = resolveNode(place, items);
      const label = cleanText(labelOf(node).replace(postalPart, (zip) => { postal ||= zip.trim(); return ' '; }));
      if (!label || label.length > 100 || pendingField.test(label) || !/\p{L}/u.test(label) || /@|\b(?:road|street|avenue|P\.?O\.? Box)\b|号|邮编/i.test(label)) continue;
      places.push({ name: label, kind: node?.kind, url: venueLink(node?.url || node?.['@id']) });
    }
    const last = places.find((p) => p.kind === 'country') || places.at(-1);
    const suffix = last && (last.kind === 'country' || (!last.kind && !(postal && usState.test(last.name)))) ? countrySuffix(last.name) : {};
    const country = suffix.nation;
    const areas = places.filter((p) => !country || (p !== last && (p.kind || countryInfo(p.name)?.code !== country.code)));
    if (suffix.prefix) areas.push({ name: suffix.prefix, url: '' });
    const regionNames = regions.get(country?.code);
    const joined = splitRegion(areas.at(-1)?.name, country?.code);
    if (joined) {
      const part = areas.pop();
      areas.push({ ...part, name: joined.locality, kind: 'city' }, { name: joined.region, kind: 'region', url: '' });
    }
    // Prefer a trailing state/province over its city, but respect explicit locality fields.
    const tail = areas.at(-1);
    const trailingRegion = tail && (tail.kind !== 'city' || !cities.has(cityKey(tail.name))) && regionNames?.has(cityKey(tail.name)) &&
      (areas.length > 1 || !cities.has(cityKey(tail.name)) || Boolean(postal));
    const region = areas.find((p) => p.kind === 'region') || (trailingRegion ? tail : null);
    const candidates = areas.filter((p) => p !== region && (!region || cities.has(cityKey(p.name)) ||
      !regionNames?.has(cityKey(p.name)) || regionNames.get(cityKey(p.name)) !== regionNames.get(cityKey(region.name))));
    const city = candidates.find((p) => p.kind === 'city') || candidates.find((p) => cities.has(cityKey(p.name))) || candidates[0];
    const area = (regions.has(country?.code) && region) || city || region;
    const locations = [];
    if (area) locations.push({ ...area, kind: area === region ? 'region' : 'city' });
    if (country) locations.push({ ...country, kind: 'country', url: last.url });
    let locality = cleanText(source?.locality || (city && city !== area ? city.name : ''));
    if (region) {
      const parsed = splitRegion(locality, country?.code);
      if (parsed && regionNames?.get(cityKey(parsed.region)) === regionNames?.get(cityKey(region.name))) locality = parsed.locality;
      if (locality && regionNames?.has(cityKey(locality)) && regionNames.get(cityKey(locality)) === regionNames.get(cityKey(region.name)) && !cities.has(cityKey(locality))) locality = '';
    }
    const org = parent || source;
    const url = [org?.url, ...values(org?.sameAs), org?.['@id']].map(venueLink).find(Boolean) || '';
    const logo = localLogo(org?.logo?.url || org?.logo);
    return { raw, name, description, locality, postal, url, locations, ...(logo && { logo }) };
  }

  const institutionKey = (name, country) => schoolKey(schoolNames(name, country)?.en || name).replace(/[，,]/g, '');
  const unitKey = (unit) => `${institutionKey(unit.name, unitCountry(unit))}|${unitCountry(unit)}`;
  function affiliationEntries(value) {
    if (typeof value !== 'string') return [value];
    const parts = value.split(/\s*[;；]\s*/).filter(Boolean);
    if (parts.length > 1 && parts.slice(0, -1).every((p) => /^(?:department|school|division) of [^,]+$/i.test(p)) && university.test(parts.at(-1))) return [value];
    return parts.length > 1 && parts.every((p) => unitPattern.test(p)) ? parts : [value];
  }

  function uniqueAffiliations(input, items = []) {
    const entries = new Map();
    for (const value of values(input).flatMap(affiliationEntries)) {
      const unit = normalizeAffiliation(value, items);
      if (!unit) continue;
      const places = directoryPlaces(unit).filter((p) => p.kind !== 'country');
      const key = JSON.stringify([unitKey(unit), ...places.map((p) => [p.kind, venueKey(placeLabel(p, unit))])]);
      const old = entries.get(key);
      if (old) {
        old.url ||= unit.url;
        if (!old.logo && unit.logo) old.logo = unit.logo;
        // Two explicit departments may share a campus. Keep both labels, but
        // don't reintroduce noisy free-text variants from legacy exports.
        if (value?.raw && unit.description && old.description && old.description !== unit.description) {
          old.description = unique([old.description, unit.description].flatMap((s) => s.split(' · '))).join(' · ');
        } else old.description ||= unit.description;
        old.locality ||= unit.locality;
        old.postal ||= unit.postal;
        for (const loc of unit.locations) {
          const prior = old.locations.find((p) => p.kind === loc.kind && venueKey(placeLabel(p, old)) === venueKey(placeLabel(loc, unit)));
          if (prior) prior.url ||= loc.url;
          else old.locations.push(loc);
        }
      } else entries.set(key, unit);
    }
    return [...entries.values()];
  }

  // Index only the current live generation. Never reuse a result for a filtered
  // array or a different tab's revision. Limit retained detail views on large libraries.
  const historyQueries = new Map();
  let queryGeneration = -1;
  function historyQuery(rows, key, build) {
    if (rows !== records) return build();
    if (queryGeneration !== dataGeneration) { historyQueries.clear(); queryGeneration = dataGeneration; }
    if (historyQueries.has(key)) return historyQueries.get(key);
    const result = build();
    if (historyQueries.size >= 10) historyQueries.delete(historyQueries.keys().next().value);
    historyQueries.set(key, result);
    return result;
  }

  const parsedUnits = new WeakMap();
  const addressKey = (s) => venueKey(s).replace(/[,，;；\s]+/g, ' ').trim();

  function authorUnits(author) {
    const prior = parsedUnits.get(author);
    if (prior && prior.generation === dataGeneration && prior.raw === author.affiliations && prior.details === author.affiliationDetails) return prior.units;
    // Citation metadata often repeats a card's address without commas. Compare the
    // whole text, never substrings: River University Hospital is not River University.
    const key = addressKey;
    const parsed = uniqueAffiliations([...values(author.affiliationDetails), ...values(author.affiliations)]);
    const complete = new Set();
    for (const unit of parsed) if (unit.locations.length) {
      complete.add(key(unit.raw));
      complete.add(key(unit.name));
    }
    const units = parsed.filter((unit) => unit.locations.length || !complete.has(key(unit.raw)));
    parsedUnits.set(author, { generation: dataGeneration, raw: author.affiliations, details: author.affiliationDetails, units });
    return units;
  }

  function placeLabel(place, unit) {
    if (place.kind === 'country') return place.name;
    return areaNames(place.name, place.kind, unitCountry(unit))?.en || place.name;
  }

  // Compact addresses keep the city outside locations when a state is present.
  function directoryPlaces(unit) {
    return unit.locality && !unit.locations.some((place) => place.kind === 'city')
      ? [{ name: unit.locality, kind: 'city' }, ...unit.locations] : unit.locations;
  }

  // Keep country and kind through navigation: Georgia can be a country or a US state.
  function affiliationTarget(unit, place) {
    return { label: place ? placeLabel(place, unit) : unit.name, unit, kind: place?.kind || 'institution', country: unitCountry(unit) };
  }

  function affiliationView(rows, type, label, role = 'all', { kind, country } = {}) {
    return historyQuery(rows, JSON.stringify([type, label, role, kind, country]),
      () => buildAffiliationView(rows, type, label, role, kind, country));
  }

  function buildAffiliationView(rows, type, label, role, kind, country) {
    const nation = type === 'location' && (!kind || kind === 'country') ? countryInfo(label) : null;
    const area = type === 'location' && kind !== 'country' ? areaNames(label, kind, country) : null;
    const isCountry = nation && (kind === 'country' || nation.name === label || !area);
    const wanted = type === 'institution' ? institutionKey(label, country) : venueKey(isCountry ? nation.name : area?.en || label);
    let matchedUnit;
    const related = new Map();
    const addresses = new Map();
    const scholars = new Map();
    let parent, index;
    const sites = new Set();
    const matches = [];
    const other = type === 'institution' ? 'location' : 'institution';
    for (const row of rows) {
      let included = false;
      displayAuthors(row).forEach((author, i) => {
        if (!hasRole(author, i, role)) return;
        for (const unit of authorUnits(author)) {
          if (country && unitCountry(unit) !== country) continue;
          const entity = type === 'institution' ? unit : directoryPlaces(unit).find((place) =>
            (!kind || kind === place.kind) && Boolean(isCountry) === (place.kind === 'country') && venueKey(placeLabel(place, unit)) === wanted);
          if (!entity || (type === 'institution' && institutionKey(entity.name, unitCountry(unit)) !== wanted)) continue;
          matchedUnit ||= unit;
          // Only the matching occurrence belongs here, not all authors of the paper.
          index ??= authorIndex(rows);
          const identity = index.byPaper.get(row.key)?.[i]?.group || author;
          if (!scholars.has(identity)) scholars.set(identity, { row, author, index: i, count: 0 });
          const member = scholars.get(identity);
          if (member.last !== row) { member.count++; member.last = row; }
          if (type === 'institution') {
            const area = unit.locations.find((place) => place.kind !== 'country');
            const city = areaNames(unit.locality, 'city', unitCountry(unit))?.en || unit.locality;
            const addressKey = JSON.stringify([unitCountry(unit), area && placeLabel(area, unit), venueKey(city)]);
            if (!addresses.has(addressKey) || (!addresses.get(addressKey).postal && unit.postal)) addresses.set(addressKey, unit);
          } else if (entity.kind !== 'country') {
            const nation = unit.locations.find((place) => place.kind === 'country');
            if (nation) parent ||= affiliationTarget(unit, nation);
          }
          included = true;
          if (entity.url) sites.add(entity.url);
          for (const peer of other === 'location' ? unit.locations : [null]) {
            const target = affiliationTarget(unit, peer);
            const key = other === 'institution' ? institutionKey(target.label, target.country) : venueKey(target.label);
            const id = `${target.kind}:${target.country}:${key}`;
            if (!related.has(id)) related.set(id, target);
            const peerInfo = related.get(id);
            if (!peerInfo.unit.logo && unit.logo) peerInfo.unit = unit;
            if (peerInfo.last !== row) { peerInfo.count = (peerInfo.count || 0) + 1; peerInfo.last = row; }
          }
        }
      });
      if (included) matches.push(row);
    }
    const byCount = (a, b) => b.count - a.count;
    return { rows: matches, sites: [...sites], related: [...related.values()].sort(byCount), other, unit: matchedUnit,
      addresses: [...addresses.values()], scholars: [...scholars.values()].sort(byCount), parent };
  }

  function localLogo(src) {
    return typeof src === 'string' && src.length <= 6000 && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(src) ? src : '';
  }

  function affiliationLogo(node) {
    // Only reuse a labelled image already loaded by the publisher. Never fetch a logo.
    const image = node.querySelector('img[itemprop="logo"], img.institution-logo, img.university-logo, img[alt*="university logo" i]');
    if (!image) return '';
    const inline = localLogo(image.getAttribute('src'));
    if (inline) return inline;
    if (!image.complete || !image.naturalWidth || !image.naturalHeight) return '';
    try {
      const scale = 32 / Math.max(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
      canvas.getContext('2d').drawImage(image, (32 - width) / 2, (32 - height) / 2, width, height);
      return localLogo(canvas.toDataURL());
    } catch { return ''; } // Cross-origin images without read permission remain on the page.
  }

  function affiliationFromDom(node) {
    const raw = node.getAttribute('data-affiliation') || affiliationText(node);
    if (!node.childElementCount && !node.hasAttribute('data-location')) return normalizeAffiliation(raw);
    const address = node.querySelector('[itemprop="address"], [itemprop="location"], address, .address, .location');
    const unit = node.querySelector('.institution-name, .organization-name, .university-name, [itemprop="name"]');
    const anchor = (el) => el?.closest?.('a[href]') || el?.querySelector?.('a[href]');
    const unitLink = anchor(unit) || Array.from(node.querySelectorAll('a[href]')).find((a) =>
      !address?.contains(a) && !a.closest(`${placeNodes}, sup`) && !a.querySelector(placeNodes) && !a.getAttribute('href').startsWith('#'));
    const locations = Array.from(node.querySelectorAll(placeNodes), (n) => ({
      name: n.getAttribute('data-location') || textOf(n), url: anchor(n)?.href,
      kind: n.matches('.country, [itemprop="addressCountry"]') ? 'country' : n.matches('.region, .state, [itemprop="addressRegion"]') ? 'region' :
        n.matches('.city, [itemprop="addressLocality"]') ? 'city' : undefined,
    }));
    if (!locations.length && address) {
      for (const part of textOf(address).split(/\s*[,，]\s*/)) locations.push({ name: part, url: textOf(address) === part ? anchor(address)?.href : '' });
    }
    if (node.getAttribute('data-location')) locations.push({ name: node.getAttribute('data-location') });
    let name = textOf(unit);
    if (!name && (address || locations.length)) {
      const copy = node.cloneNode(true);
      for (const el of copy.querySelectorAll(`${placeNodes}, [itemprop="address"], [itemprop="location"], .address, address, .location`)) el.remove();
      name = affiliationText(copy).replace(/[,，;\s]+$/, '');
    }
    return normalizeAffiliation({ name, raw, url: unitLink?.href, logo: affiliationLogo(node), locations });
  }

  function person(name, data = {}) {
    const out = { name: cleanText(name) };
    for (const field of personFields) {
      if (field === 'profileAffiliations' && !data[field]?.length) continue;
      if (field === 'affiliationDetails') {
        out[field] = uniqueAffiliations(data[field]);
        continue;
      }
      const normalize = field === 'emails' ? emailOf : ['links', 'sources'].includes(field) ? authorLink : labelOf;
      out[field] = unique(values(data[field]).map(normalize).filter((s) => s && s.length <= 500 && !pendingField.test(s)));
    }
    const ids = unique([...values(data.orcid), ...out.links].map(validOrcid));
    out.orcid = ids.length === 1 ? ids[0] : '';
    if (ids.length > 1 || data.conflict) out.conflict = true;
    return out;
  }

  // Citation tags can flatten punctuation (Wiley), or JSON-LD can concatenate
  // several separate addresses (Silverchair). Only compare complete strings
  // for the same byline slot, never a shared school name or a substring.
  function reconcileAddresses(data, people) {
    const lines = data.affiliations;
    if (lines.length < 2 || lines.some((s) => typeof s !== 'string')) return;
    const joined = new Set();
    for (const p of people) {
      const group = p.affiliations;
      if (group?.length > 1 && group.every((s) => /[,，]/.test(s))) joined.add(addressKey(group.join(' ')));
    }
    const originals = new Map(), removed = new Set();
    const separators = (line) => line.match(/[,，;；]/g)?.length || 0;
    for (const line of lines) {
      const key = addressKey(line);
      if (joined.has(key)) { removed.add(line); continue; }
      const previous = originals.get(key);
      if (previous === line) continue;
      if (previous && separators(previous) >= separators(line)) removed.add(line);
      else {
        if (previous) removed.add(previous);
        originals.set(key, line);
      }
    }
    if (!removed.size) return;
    data.affiliations = [...originals.values()];
    data.affiliationDetails = data.affiliationDetails.filter((u) => !removed.has(u?.raw) || u.url || u.logo);
  }

  function combinePeople(people, samePaper = false) {
    const [first] = people;
    const data = { orcid: people.map((p) => p.orcid), conflict: people.some((p) => p.conflict) };
    for (const field of personFields) data[field] = people.flatMap((p) => p[field] || []);
    if (samePaper) reconcileAddresses(data, people);
    data.aliases = unique([...data.aliases, ...people.map((p) => p.name)]).filter((name) => name !== first.name);
    return person(first.name, data);
  }

  // Roles belong to one byline, never to the shared profile returned by combinePeople.
  function signedAuthor(author, index, corresponding = author.isCorrespondingAuthor, shared = author.isCoFirstAuthor) {
    const { isFirstAuthor, isCorrespondingAuthor, isCoFirstAuthor, ...profile } = author;
    return { ...profile, isFirstAuthor: index === 0 || Boolean(shared), isCorrespondingAuthor: Boolean(corresponding),
      ...(shared && { isCoFirstAuthor: true }) };
  }

  function sameByline(parts, index) {
    const author = combinePeople(parts, true);
    const credit = parts.find((p) => p.contribution)?.contribution;
    if (credit) author.contribution = credit;
    const notes = new Set(parts.flatMap((p) => p.roleNotes || []));
    if (notes.size) author.roleNotes = [...notes];
    return signedAuthor(author, index, parts.some((p) => p.isCorrespondingAuthor), parts.some((p) => p.isCoFirstAuthor));
  }

  function isExplicit(value) {
    return /^(?:true|1|yes|y|corresponding(?: author)?|通讯作者|通信作者)$/i.test(cleanText(value));
  }

  const sharedFirst = /\b(?:co|joint|shared)[-\s]*first[-\s]*author(?:s|ship)?\b|\bshare(?:d)? (?:the )?first authorship\b|(?:共同|并列|同为)第?一作者|(?:共同|并列)一作/i;
  const equalContribution = /\b(?:contribut(?:e|ed|ing) equally|equally contributed|equal[- ]contrib(?:utions?|utors?)?)\b|同等贡献|贡献相同|贡献相等/i;
  const equalMarker = { equal: true };
  function creditNote(content, corresponding = false) {
    const first = sharedFirst.test(content);
    const equal = equalContribution.test(content) && !/senior|supervis|last author|共同指导|共同末位|all authors/i.test(content);
    if (first || equal || corresponding) return { content, first, equal, corresponding };
  }

  function authorCredit(author, info) {
    if (info.isCoFirstAuthor) author.isCoFirstAuthor = true;
    if (info.isCorrespondingAuthor) author.isCorrespondingAuthor = true;
    if (info.contribution) author.contribution = info.contribution;
    if (info.roleNotes?.length) author.roleNotes = info.roleNotes;
    return author;
  }

  function structuredCredit(data, node) {
    const attrs = node?.$;
    if ([node?.isCoFirstAuthor, node?.coFirstAuthor, node?.isFirstAuthor, attrs?.['co-first']].some(isExplicit)) data.isCoFirstAuthor = true;
    if ([node?.isCorrespondingAuthor, node?.correspondingAuthor, node?.corresponding, node?.isCoCorrespondingAuthor,
         attrs?.corresponding, attrs?.corresp].some(isExplicit)) data.isCorrespondingAuthor = true;
    if ([node?.equalContribution, node?.contributedEqually, node?.equalContrib, attrs?.['equal-contrib']].some(isExplicit)) data.roleNotes = [equalMarker];
    return data;
  }

  // Resolve notes only after reconciling sources for this one paper. Never persist
  // raw footnotes or infer a role from a bare dagger, asterisk or email address.
  function resolveCredits(authors, notes) {
    const owners = new Map();
    const byName = groupByName(authors);
    for (const author of authors) {
      for (const note of author.roleNotes || []) {
        if (!owners.has(note)) owners.set(note, new Set());
        owners.get(note).add(author);
      }
      delete author.roleNotes;
    }
    for (const note of new Set(notes.values())) {
      if (!note?.content || owners.has(note) || (note.corresponding && (note.first || note.equal))) continue;
      const matches = authors.filter((author) => mentionsAuthor(note.content, author.name));
      if (!matches.length && (note.first || note.equal)) {
        const ordinal = note.content.match(/\bfirst (two|three|four|[234]) authors?\b|前([两二三四234])位?作者/i);
        const n = { two: 2, three: 3, four: 4, 两: 2, 二: 2, 三: 3, 四: 4, 2: 2, 3: 3, 4: 4 }[ordinal?.[1]?.toLowerCase() || ordinal?.[2]];
        if (n && authors.length >= n) owners.set(note, new Set(authors.slice(0, n)));
      }
      if (matches.length && matches.every((a) => byName.get(bylineKey(a.name)).length === 1)) {
        owners.set(note, new Set(matches));
      }
    }
    for (const [note, group] of owners) {
      const first = note.first || (note.equal && group.size > 1 && group.has(authors[0]));
      for (const author of group) {
        if (first) author.isCoFirstAuthor = author.isFirstAuthor = true;
        if (note.corresponding) {
          author.isCorrespondingAuthor = true;
          if (group.size === 1 && note.emails?.length === 1) author.emails = unique([...author.emails, ...note.emails]);
        }
      }
    }
    return authors;
  }

  function profileLink(value) {
    if (typeof value !== 'string' || !/^(?:https?:\/\/|\.{0,2}\/|(?:authors?|profiles?|people|researchers?)\/)/i.test(value.trim())) return '';
    const url = authorLink(value);
    return url && url !== authorLink(location.href) && !/\/(?:search|login|sign-?in)(?:\/|\?|$)/i.test(new URL(url).pathname) ? url : '';
  }

  // Only identifiers belonging to an individual can join bylines. A lab, search
  // result, journal, domain or plain name is never an identity key.
  function profileId(href) {
    if (!webLink(href)) return '';
    const url = new URL(href, location.href);
    const host = url.hostname.replace(/^www\./, '');
    const path = url.pathname.replace(/\/$/, '');
    if (host === 'orcid.org') {
      const id = validOrcid(path.slice(1));
      return id ? `orcid:${id}` : '';
    }
    if (/^scholar\.google\.(?:com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/.test(host) && path === '/citations') {
      const id = url.searchParams.get('user');
      if (id && /^[\w-]+$/.test(id) && !url.searchParams.has('view_op') && !url.searchParams.has('citation_for_view')) return `scholar:${id}`;
    }
    if (host === 'researchgate.net' && /^\/profile\/[^/]+$/.test(path)) return `rg:${path.slice(9)}`;
    // ScienceDirect author routes and the corresponding Scopus author page
    // carry the same numeric Author ID. Never match a name slug or a search URL.
    const sd = host === 'sciencedirect.com' && path.match(/^\/author\/(\d+)(?:\/[^/]+)?$/);
    if (sd) return `scopus:${sd[1]}`;
    if (host === 'scopus.com') {
      const route = path.match(/^\/(?:pages\/)?author\/(\d+)(?:\/(?:overview|documents|metrics))?$/i);
      if (route) return `scopus:${route[1]}`;
      if (/^\/(?:authid\/detail|inward\/authorDetails)\.uri$/i.test(path)) {
        const ids = unique([...url.searchParams].filter(([key]) => /^authorid$/i.test(key)).map(([, id]) => id));
        if (ids.length === 1 && /^\d+$/.test(ids[0])) return `scopus:${ids[0]}`;
      }
    }
    // A directory endpoint can serve many people. Never infer identity from
    // the endpoint left over after dropping unknown or tracking parameters.
    if (isCampus(host) && !/\/(?:search|all|directory|list|index|details?|profile|view|show|team|lab|group|staff|faculty|people|members?)(?:\.[a-z]+)?$/i.test(path) &&
        !/\.(?:php\d*|aspx?|jspx?|cfm|do)$/i.test(path) &&
        (/\/(?:faculty|people|staff|person|profiles?|members?|teachers?|users?)\/[^/]+$/i.test(path) || /^\/~[^/]+$/.test(path))) {
      return `campus:${host}${path}${url.search}`;
    }
    return '';
  }

  function isCampus(host) {
    return /(?:^|\.)(?:edu(?:\.[a-z]{2})?|ac\.[a-z]{2})$|(?:^|\.)(?:uni-|univ-)[a-z0-9-]+\.[a-z]{2,}$/i.test(host);
  }

  function identityKeys(p) {
    if (p.conflict) return [];
    const keys = values(p.links).map(profileId);
    const id = validOrcid(p.orcid);
    if (id) keys.push(`orcid:${id}`);
    const full = nameKey(p.name);
    if (/^\p{Script=Han}{2,}$/u.test(full) || (/\s/.test(full) && !/(?:^|\s)\p{L}\.?(?:\s|$)/u.test(full))) {
      for (const email of values(p.emails)) {
        if (emailOf(email) && !/^(?:info|office|team|admin|contact|lab|support|editor|noreply)@/i.test(email)) keys.push(`mail:${emailOf(email)}|${full}`);
      }
    }
    return unique(keys);
  }

  function identityConflict(people) {
    const ids = new Map();
    for (const p of people) {
      if (p.conflict) return true;
      for (const key of identityKeys(p)) {
        const type = key.split(':', 1)[0];
        if (type === 'mail' || type === 'campus') continue;
        if (ids.has(type) && ids.get(type) !== key) return true;
        ids.set(type, key);
      }
    }
    return false;
  }

  function fromJsonAuthor(input, items) {
    const node = resolveNode(input, items);
    const name = labelOf(node) || cleanText(node?.fullName) || cleanText([node?.givenName || node?.firstName, node?.familyName || node?.lastName].join(' '));
    const affiliations = [...values(node?.affiliation), ...values(node?.affiliations), ...values(node?.worksFor)];
    const links = [...values(node?.url), ...values(node?.sameAs), node?.['@id'], node?.profileUrl, node?.profile?.url, node?.authorUrl]
      .map((x) => profileLink(x?.['@id'] || x));
    const ids = values(node?.identifier).map((id) => typeof id === 'string' ? id :
      /orcid/i.test(id?.propertyID || id?.name) ? id.value : id?.['@id']);
    const author = person(name, {
      aliases: node?.alternateName, emails: [...values(node?.email), ...values(node?.emailAddress)], links, roles: node?.jobTitle,
      subjects: node?.knowsAbout, orcid: [node?.orcid, node?.orcidId, node?.orcid_id, ...ids],
      affiliations: affiliations.map((x) => resolveNode(x, items)), affiliationDetails: uniqueAffiliations(affiliations, items),
    });
    return structuredCredit(author, node);
  }

  function metaByline() {
    const fields = { email: 'emails', institution: 'affiliations', affiliation: 'affiliations', orcid: 'orcid', url: 'links',
      corresponding: 'corresponding', corresponding_author: 'corresponding', co_first: 'first', first_author: 'first', equal_contribution: 'equal' };
    const names = [];
    const fieldsByType = new Map();
    for (const [key, val] of metaSnapshot || readMeta()) {
      if (!val) continue;
      if (key === 'citation_author') names.push(val);
      const suffix = key.match(/^citation_author_(\w+)$/)?.[1];
      const field = Object.hasOwn(fields, suffix) && fields[suffix];
      if (field && names.length) {
        if (!fieldsByType.has(field)) fieldsByType.set(field, []);
        fieldsByType.get(field).push([names.length - 1, val]);
      }
    }
    const details = names.map(() => ({}));
    for (const [field, entries] of fieldsByType) {
      const parallel = names.length > 1 && entries.every(([i]) => i === names.length - 1);
      if (parallel && entries.length !== names.length) continue;
      entries.forEach(([owner, val], i) => (details[parallel ? i : owner][field] ??= []).push(val));
    }
    return names.map((name, i) => {
      const data = details[i];
      if (data.affiliations) {
        data.affiliations = data.affiliations.map((s) => s.replace(/^\d{1,3}(?=(?:Department|School|Institute|University|Faculty|Center|Centre|Laboratory)\b)/i, '')
          .replace(/[;,，；]\s*e-?mail\s*[:：]\s*[^;]*@[^;]*$/i, '').trim());
        if (data.affiliations.length > 1) data.affiliationDetails = data.affiliations.map((s) => normalizeAffiliation(s));
      }
      const author = person(name, { ...data, links: values(data.links).map(profileLink) });
      if (data.corresponding?.some(isExplicit)) author.isCorrespondingAuthor = true;
      if (data.first?.some(isExplicit)) author.isCoFirstAuthor = true;
      if (data.equal?.some(isExplicit)) author.roleNotes = [equalMarker];
      return author;
    });
  }

  // Index semantic roles, not hostnames. A responsive mirror or an author card
  // supplies evidence about an existing byline, not a second list of people.
  // Science-family RDFa: the ordered roster links to separate, often collapsed
  // author records. Only the roster adds positions; details are evidence for them.
  const contributorRow = '.contributors [property~="author"]';
  const contributorCard = '.core-authors [property~="author"]';
  const nameNodes = '.author-name, .authorName, .loa__author-name, .author-info__name, .authorNameLink, .contrib-name, [data-test="author-name"], [data-testid="author-name"], [itemprop="name"]';
  const authorRows = `${contributorRow}, .author, .chapter-author, [itemprop="author"], .loa__author, .loa__item, .entryAuthor, .contrib, .c-article-author-list__item, .author-wrap, .author-item`;
  const authorNodes = `${contributorRow}, [itemprop="author"], .author-name, .authorName, .chapter-author, .chapter-authors .author, .authors .author, .author-list .author, .loa__author, .loa__author-name, .entryAuthor .author, .contrib-group .contrib, .authors-list .full-name, .c-article-author-list a[data-test="author-name"], [data-testid="author-name"], [rel~="author"], [data-author-name], [data-author-id], .authors a[href*="/author/"], .author-group a[href*="/author/"], .authors > a[href]:not([href^="#"]):not([href^="mailto:"]):not([href*="orcid.org"])`;
  const personCards = `${contributorCard}, .author-info, .author-card, .author-popover, .author-details, .author-modal, .author-overlay, .author-panel, .author-workspace, .loa__author-info, .author-tooltip, .author-popup, .authorInfo, [data-testid="author-details"], [data-testid="author-card"]`;
  const authorCards = `${personCards}, [role="dialog"], [role="tooltip"], .popover, .email-popover, [popover]`;
  const targetAttrs = ['aria-controls', 'aria-describedby', 'aria-details', 'data-target', 'data-bs-target', 'data-popover-content', 'popovertarget'];
  const mailIcons = '.icon-envelope, .icon-email, .icon-mail, .icon-mail_outline, .fa-envelope, .icon-corresponding-author, [class*="icon-envelope"], [class*="email-icon"], [data-icon="envelope"], [data-icon="email"]';
  const controlNodes = `button, a[href^="#"], [name^="bau"], [data-author-id], ${targetAttrs.map((field) => `[${field}]`).join(',')}, ${mailIcons}`;
  const scienceDirectAuthorGroup = '#author-group, .author-group, .chapter-authors, .chapter-author-group, .chapter-author-list, [data-testid*="author-group" i], .chapter-header .authors, .chapter-byline, .author-group__authors, .chapter-header [data-testid="authors"]';
  const correspondence = /correspond(?:ing|ence|ent)|corresp\b|通讯作者|通信作者|联系作者/i;
  const institutionNotes = '.affiliations li, .affiliations > div, .affiliations > p, .affiliation, .author-affiliation, .institution, .affiliation-text, .c-article-author-affiliation, .aff, [id^="aff" i], [id^="af0" i], [data-affiliation-id]';
  const noteNodes = `${institutionNotes}, [id^="cor" i], .correspondence, .corresponding-author, .corresp, .author-notes, .author-notes li, .author-notes p, .author-note, .author-footnote, .footnote, [role="doc-footnote"], [id^="fn" i], [id^="equal" i], .equal-contribution, .equal-contrib, .co-first-author, .author-contributions, .author-contributions p`;
  const unrelated = 'nav, footer, .coauthors, .co-author, .coauthor, .collaborators, .publications, .references, #references, .ref-list, .citation-list, .related-articles, #gsc_rsb_co, [role="doc-bibliography"], .editors, .editor-group, [itemprop="editor"], [property~="editor"], .recommendations, .related-chapters, .chapter-navigation, .table-of-contents, [data-testid*="recommend" i]';
  const affiliationNodes = '[itemprop="affiliation"], [itemprop="worksFor"], [property~="affiliation"], [property~="worksFor"], .affiliation, .author-affiliation, .author-affiliations, .author-info__affiliation, .affiliation-text, .affil, .aff, .institution, .organization, .c-article-author-affiliation__address, [data-test="author-affiliation"], [data-affiliation]';
  const textOf = (node) => cleanText(node?.getAttribute?.('content') || node?.textContent);

  function mailAddresses(text) {
    // Consume masking characters with the token: never save the suffix of a***z@… as a different address.
    const tokens = cleanText(text).replace(/%40/gi, '@').match(/[\w.+%*…•{}\[\]-]+@[\w.*…•{}-]+\.[a-z]{2,}(?![\w*…•-])/gi);
    return tokens ? unique(tokens.map(emailOf)) : [];
  }

  // Keep explicit target IDs even if two notes reuse the same printed symbol.
  function addNote(notes, keys, note) {
    for (const key of unique(keys.map((k) => cleanText(k).toLowerCase()))) {
      const other = notes.get(key);
      if (other === undefined) notes.set(key, note);
      else if (JSON.stringify(other) !== JSON.stringify(note)) notes.set(key, null);
    }
  }

  function applyNotes(data, notes, refs) {
    for (const ref of refs) {
      const key = cleanText(ref).replace(/^#(?=[\w-])/, '').toLowerCase();
      const keys = notes.has(key) ? [key] : key.split(/[\s,;]+/).flatMap((part) =>
        /^(?:[a-z]{1,3}|\d+|[*†‡✉#§¶])[*†‡✉#§¶]*$/.test(part) ? part.match(/\d+|[a-z]|[*†‡✉#§¶]/g) : [part]);
      for (const id of keys) {
        const note = notes.get(id) ?? (/^b(?:aff|cor|fn)\d+$/.test(id) && notes.get(id.slice(1)));
        if (!note) continue;
        if (note.affiliation) data.affiliations.push(note.affiliation);
        if (note.unit) (data.affiliationDetails ??= []).push(note.unit);
        if (note.corresponding || note.first || note.equal) (data.roleNotes ??= []).push(note);
      }
    }
  }

  function affiliationText(node) {
    if (!node.childElementCount) return textOf(node).replace(/^affiliation\s*:\s*/i, '');
    const copy = node.cloneNode(true);
    for (const mark of copy.querySelectorAll('sup, .label, .affiliation-label, .affiliation-number, [role="doc-backlink"], .c-article-author-affiliation__authors-list, .author-emails, a[href^="mailto:"]')) mark.remove();
    for (const br of copy.querySelectorAll('br')) br.replaceWith(', ');
    return textOf(copy).replace(/^(?:affiliation\s*:\s*|[,.:;\s]+)/i, '').replace(/[,;\s]+$/, '');
  }

  function bylineNotes() {
    const notes = new Map();
    for (const node of document.querySelectorAll(`${noteNodes}, .authornote-details .authorNote`)) {
      if (node.closest(unrelated) || node.matches('a, button, sup, .author-ref') || node.querySelector('li, .affiliation, .author-name')) continue;
      if (node.matches('.author-notes, .author-contributions') && node.querySelector('p, .author-note, .footnote')) continue;
      const label = textOf(node.querySelector('sup, .label, .affiliation-label, .affiliation-number, .note_number'));
      const keys = [node.id, node.getAttribute('data-affiliation-id'), label || textOf(node).match(/^[†‡*#§¶]+/)?.[0]];
      if (node.matches('[role="doc-footnote"]')) {
        const targets = node.querySelectorAll('[id^="afn" i]');
        if (targets.length === 1) keys.push(targets[0].id);
      }
      const content = textOf(node);
      if (content.length > 800) continue;
      const cor = correspondence.test(`${node.className} ${content}`) || /^cor(?:r|resp)?[-_]?\d+$/i.test(node.id);
      const note = creditNote(content, cor);
      if (note) {
        if (cor) note.emails = unique([...mailAddresses(content), ...contactInfo(node).emails.map(emailOf)]);
        if (keys.some(Boolean)) addNote(notes, keys, note);
        else notes.set(node, note);
      } else if (node.matches(institutionNotes)) {
        const affiliation = affiliationText(node);
        if (affiliation.length > 2) addNote(notes, keys, { affiliation, unit: affiliationFromDom(node) });
      }
    }
    return notes;
  }

  function contactInfo(root, scoped = false) {
    const data = { emails: [], affiliations: [], affiliationDetails: [], links: [], orcid: [], roles: [], subjects: [] };
    if (!root?.querySelectorAll) return data;
    const own = (selector) => !root.childElementCount ? [] : Array.from(root.querySelectorAll(selector)).filter((node) => {
      if (node.closest(unrelated)) return false;
      const card = scoped && node.closest(authorCards);
      return !card || card === root || !root.contains(card);
    });
    const links = [root, ...own('a[href], [itemprop="url"], [data-profile-url], [data-author-url], [data-href], [data-url], [data-profile], [data-author-link]')];
    for (const a of links) {
      const href = a.getAttribute?.('data-profile-url') || a.getAttribute?.('data-author-url') || a.getAttribute?.('data-author-link') ||
        a.getAttribute?.('data-href') || a.getAttribute?.('data-url') || a.getAttribute?.('data-profile') || a.getAttribute?.('href') || a.getAttribute?.('content');
      if (!href) continue;
      if (/^mailto:/i.test(href)) data.emails.push(href);
      else if (!href.startsWith('#') && !a.closest?.(affiliationNodes)) {
        const url = profileLink(href);
        if (url && (a === root || profileId(url) || a.matches('[itemprop="url"], [rel~="author"], [data-profile-url], [data-author-url], [data-author-link], [data-href], [data-url], [data-profile], .author-name, .profile-link, .core-author-link a[href]') ||
            /\/(?:authors?|profiles?|people|researchers?)\//i.test(url) || /profile|homepage|个人主页/i.test(textOf(a)))) data.links.push(url);
      }
    }
    for (const node of [root, ...own('[data-orcid], [data-orcid-id], [data-email], [data-email-address], [data-contact-email], [itemprop="email"], [property~="email"], .email, .orcid, .author-orcid, [itemprop="identifier"], [property~="identifier"], [title*="orcid" i], [aria-label*="orcid" i]')]) {
      for (const attr of ['data-orcid', 'data-orcid-id', 'content', 'aria-label', 'title']) {
        const value = node.getAttribute?.(attr);
        if (value && validOrcid(value)) data.orcid.push(value);
      }
      if (node !== root || root.matches?.('.orcid, [itemprop="identifier"]')) data.orcid.push(textOf(node));
      const attributes = ['data-email', 'data-email-address', 'data-contact-email', 'aria-label', 'title', 'data-tooltip', 'data-value']
        .map((key) => node.getAttribute?.(key)).filter(Boolean).join(' ');
      data.emails.push(...mailAddresses(attributes));
      if (node !== root || node.matches?.('.email, [itemprop="email"]')) data.emails.push(...mailAddresses(textOf(node)));
    }
    if (root.getAttribute?.('data-affiliation')) data.affiliations.push(root.getAttribute('data-affiliation'));
    const fields = own(affiliationNodes).filter((n) => !n.matches('.institution') || !n.parentElement?.closest('.aff, .affiliation'));
    if (root.matches?.(authorCards)) {
      for (const p of own('p, address')) {
        const line = textOf(p);
        if (line.length <= 1000 && (unitPattern.test(line) || schools.has(schoolKey(line.split(/[,，]/, 1)[0]))) &&
            !p.closest(affiliationNodes) && !p.querySelector(affiliationNodes) &&
            !/@|orcid|other articles|search for|correspondence|research interests|contributed/i.test(line)) fields.push(p);
      }
    }
    for (const field of fields) {
      const parts = field.matches('.author-affiliations') ? field.querySelectorAll('li, p') : [];
      for (const node of parts.length ? parts : [field]) {
        const detail = affiliationFromDom(node);
        if (detail) { data.affiliations.push(detail.raw); data.affiliationDetails.push(detail); }
      }
    }
    for (const node of own('[itemprop="jobTitle"], .job-title, .position')) data.roles.push(textOf(node));
    for (const node of own('[itemprop="knowsAbout"], .research-interests')) data.subjects.push(textOf(node));
    return data;
  }

  function authorLabel(node) {
    if (!node) return '';
    const explicit = node.getAttribute('data-author-name');
    if (explicit || !node.childElementCount) return cleanText(explicit || textOf(node)).replace(/[,;*†‡✉\s]+$/u, '');
    const copy = node.cloneNode(true);
    for (const mark of copy.querySelectorAll(`sup, svg, .author-ref, .orcid, .email, a[href^="mailto:"], a[href^="#aff"], a[href*="orcid.org"], .affiliation, [aria-hidden="true"], .visually-hidden, .sr-only, .u-visually-hidden, .react-xocs-icon-only-link, ${personCards}, ${mailIcons}`)) mark.remove();
    return textOf(copy).replace(/[,;*†‡✉\s]+$/u, '');
  }

  function bylineName(node) {
    const given = textOf(node.querySelector('.given-name')) || textOf(node.querySelector('[itemprop="givenName"], [property~="givenName"], .givenName, .first-name'));
    const family = textOf(node.querySelector('.surname')) || textOf(node.querySelector('[itemprop="familyName"], [property~="familyName"], .family-name, .last-name'));
    return cleanText([given, family].join(' '));
  }

  function cardName(card) {
    return cleanText(card.getAttribute('data-author-name')) || bylineName(card) ||
      authorLabel(card.querySelector(`${nameNodes}, .name, .author-card-title, .author-panel__name, .heading [property~="name"]`) || card.querySelector('h2, h3, h4, h5'));
  }

  function authorEvidence(scope, notes) {
    const data = contactInfo(scope, true);
    if (scope.matches?.(contributorCard)) {
      const credit = textOf(scope.querySelector('.core-credits')).replace(/^roles?\s*:\s*/i, '');
      if (credit && credit.length <= 1200 && !pendingField.test(credit)) data.contribution = credit;
    } else if (scope.matches?.('.author-info')) {
      const credits = Array.from(scope.querySelectorAll('p'), textOf).filter((v) => /^contributions?\s*:/i.test(v));
      const credit = unique(credits.map((s) => s.replace(/^contributions?\s*:\s*/i, ''))).join('; ');
      if (credit && credit.length <= 1200 && !pendingField.test(credit) && !credit.includes('@')) data.contribution = credit;
    }
    const refs = [];
    const markers = 'sup, .author-ref, [href^="#"], [data-affiliation-ids], [data-rid], [data-corresponding], [data-co-first], [data-equal-contrib], [data-equal-contribution], [title], [aria-label], [alt], [aria-controls], [aria-describedby], [data-target], [class*="corresp" i], .equal-contrib, .equal-contribution, .co-first-author, svg title, svg use';
    for (const node of [scope, ...scope.childElementCount ? scope.querySelectorAll(`${markers}, ${mailIcons}`) : []]) {
      if (node !== scope && node.closest(authorCards) && scope.contains(node.closest(authorCards)) && !scope.matches(authorCards)) continue;
      if (!node.getAttribute) continue;
      const attr = (key) => node.getAttribute(key) || '';
      const label = ['aria-label', 'title', 'alt', 'class', 'xlink:href'].map(attr).join(' ') + (node.matches('svg title, svg use') ? textOf(node) + attr('href') : '');
      // A Wiley accordion's envelope opens contact details even on older pages
      // with no correspondence label. The labeled card provides the role.
      if (isExplicit(attr('data-corresponding')) || correspondence.test(label) ||
          (node.matches(mailIcons) && node.closest('.loa, .loa__author, .article-header__authors, .contrib-group, .c-article-author-list, .art-authors') &&
            !node.closest(`${authorCards}, .share, .social-share, .author-name.accordion-tabbed__control`))) data.isCorrespondingAuthor = true;
      if (isExplicit(attr('data-co-first')) || sharedFirst.test(label)) data.isCoFirstAuthor = true;
      if (isExplicit(attr('data-equal-contrib')) || isExplicit(attr('data-equal-contribution')) || equalContribution.test(label)) {
        (data.roleNotes ??= []).push(equalMarker);
      }
      data.emails.push(...mailAddresses(label));
      // A linked footnote outranks its printed symbol. Unrelated notes may also use '*'.
      if (node.matches('sup, .author-ref') && !node.matches('[href^="#"]') && !node.querySelector('a[href^="#"]')) {
        const mark = textOf(node);
        refs.push(mark);
        if (!notes.has(mark.toLowerCase()) && /^b?(?:aff|cor|af)\d+$/i.test(node.id)) refs.push(node.id);
      }
      const target = attr('href').startsWith('#') ? attr('href') : '';
      const ids = [target, attr('data-affiliation-ids'), attr('data-rid'), attr('aria-controls'), attr('aria-describedby'), attr('data-target')].join(' ').split(/[\s,;]+/).filter(Boolean);
      for (const id of ids) {
        const key = id.replace(/^#/, '');
        if (notes.has(key.toLowerCase()) || /^b?(?:aff|cor|af)\d+$/i.test(key)) refs.push(key);
      }
    }
    applyNotes(data, notes, refs);
    return data;
  }

  // These are document-local references (e.g. bau2-profile → au2), not identity keys.
  function authorRef(value) {
    const id = cleanText(value).replace(/^#/, '').replace(/-(?:profile|email|correspondence|details)$/i, '').replace(/^b(?=au\d)/i, '');
    return /^[\w.:\-]{1,150}$/.test(id) ? id : '';
  }

  function rememberOwner(owners, id, name) {
    const key = id?.nodeType === 1 ? id : authorRef(id);
    if (!key) return;
    if (!owners.has(key)) owners.set(key, name);
    else if (bylineKey(owners.get(key)) !== bylineKey(name)) owners.set(key, null);
  }

  function ownerRefs(node) {
    return unique(['id', 'name', 'data-author-id', 'data-author-ref', 'data-rid', 'aria-labelledby']
      .map((field) => authorRef(node.getAttribute?.(field))));
  }

  function domByline(notes, owners, emailButtons) {
    const sd = isScienceDirectArticle();
    const group = sd && (document.querySelector('#author-group') || Array.from(document.querySelectorAll(scienceDirectAuthorGroup)).find((el) => !el.closest(unrelated)));
    const people = [];
    const contributorLinks = new Map();
    const visited = new Set(), replicas = new Map();
    const candidates = group ? group.querySelectorAll('a, button, [itemprop="author"], .author, .chapter-author, .author-name, .author-info, [data-author-name], [data-author-id], .react-xocs-alternative-link, .given-name') : document.querySelectorAll(authorNodes);
    for (let node of candidates) {
      let pairedName = '';
      if (node.matches?.('.given-name')) {
        if (node.nextElementSibling?.matches('.surname') && (node.parentElement === group || node.parentElement.querySelectorAll('.given-name').length > 1)) {
          pairedName = cleanText(`${textOf(node)} ${textOf(node.nextElementSibling)}`);
          node = node.nextElementSibling;
        } else node = node.parentElement;
      }
      if (visited.has(node) || visited.has(node.parentElement) || node.matches?.('button') && isEmailDisclosure(node)) continue;
      if (!node || node === group || node.closest?.(unrelated) || node.closest?.(authorCards) ||
          node.closest?.('sup, .author-ref, .react-xocs-icon-only-link, a[href^="mailto:"], a[href*="orcid.org"], .affiliations, .correspondence')) continue;
      if (node.querySelectorAll?.('.given-name')?.length > 1) continue;
      let name = pairedName || bylineName(node);
      if (!name && node.cloneNode) {
        const label = node.querySelector(`${nameNodes}, [data-author-name], [rel~="author"], .full-name, .name`) || node;
        name = cleanText(node.getAttribute('data-author-name')) || authorLabel(label);
      }
      if (!name || name.length > 160 || !/\p{L}/u.test(name) || name.includes('@') || /^(?:(?:show (?:more|less)|view (?:more|profile|affiliations)|author links?|authors?|e-?mail|corresponding author|orcid|expand|collapse)\b|显示更多|收起|展开|邮箱)/i.test(name)) continue;
      const card = node.matches?.('.nonDisambigAuthorLink') ? node : node.closest?.(`${authorRows}, li`) || node;
      const scope = card === group || (card !== node && card.querySelectorAll('.given-name, .author-name').length > 1) ? node : card;
      if (visited.has(scope)) continue;
      visited.add(scope);
      if (scope.matches?.(contributorRow)) {
        const id = scope.querySelector('a[href^="#"]')?.getAttribute('href').slice(1);
        if (id) {
          if (!contributorLinks.has(id)) contributorLinks.set(id, []);
          contributorLinks.get(id).push(people.length);
        }
      }
      const parts = [scope];
      // A detail card can be local to a row without a label or a document ID.
      for (const panel of scope.querySelectorAll?.(personCards) || []) rememberOwner(owners, panel, name);
      // On some publishers the correspondence and email controls are siblings of the name.
      for (let next = scope.nextElementSibling; next && parts.length < 8; next = next.nextElementSibling) {
        if (next.querySelector('.given-name, .surname, .author-name, [itemprop="author"]') || next.matches('.author, .author-name, .chapter-author, [itemprop="author"]')) break;
        if (!next.matches(`sup, .author-ref, .react-xocs-icon-only-link, a[href^="mailto:"], a[href^="#"], [data-email], [data-email-address], [aria-label*="correspond" i], .corresponding-author, ${mailIcons}`) && !isEmailDisclosure(next)) break;
        if (ownerRefs(next).some((id) => /^au\d+$/i.test(id) && !ownerRefs(node).includes(id))) break;
        parts.push(next);
      }
      const signature = !group && parts.length === 1 ? scope.outerHTML : '';
      for (const part of parts) {
        for (const control of [part, ...part.childElementCount ? part.querySelectorAll(controlNodes) : []]) {
          if (control.closest?.(authorCards)) continue;
          const ids = targetAttrs.flatMap((field) => (control.getAttribute?.(field) || '').split(/\s+/));
          const href = control.getAttribute?.('href') || '';
          for (const id of [...ownerRefs(control), ...ids, href.startsWith('#') && href.slice(1)]) if (id) rememberOwner(owners, id, name);
          if (emailButtons && (isEmailDisclosure(control) || control.matches?.(mailIcons) || ids.some(Boolean))) {
            const key = bylineKey(name), prior = emailButtons.get(control);
            emailButtons.set(control, prior === undefined || prior === key ? key : null);
          }
        }
      }
      if (signature && replicas.has(signature)) { people.push(replicas.get(signature)); continue; }
      const authors = parts.map((part) => {
        const info = authorEvidence(part, notes);
        if (part === scope) info.links.push(profileLink(node.closest?.('a[href]')?.href));
        if (!info.emails.length && part.matches?.('.author, [itemprop="author"]') && !part.querySelector(authorCards)) info.emails.push(...inlineEmails(part));
        return authorCredit(person(name, info), info);
      });
      people.push(authors.length === 1 ? authors[0] : sameByline(authors, people.length));
      if (signature) replicas.set(signature, people.at(-1));
    }
    if (!people.length && group && isScienceDirectChapter() && !group.querySelector?.('button, a, .affiliation, .editors')) {
      const byline = textOf(group).replace(/^(?:authors?|by)\s*:?\s*/i, '');
      const names = byline.split(/\s*(?:;|；|、|\s+and\s+|\s+&\s+)\s*/i).flatMap((part) => {
        const split = part.split(/,\s*/);
        return split.every((label) => /\S\s+\S/.test(label)) ? split : [part];
      });
      if (names.every((s) => s && s.length < 100 && !/[@:]/.test(s))) people.push(...names.map((s) => person(s)));
    }
    // Only after all rows have been indexed can we distinguish a private target
    // from a portal shared by multiple controls. Named cards still resolve separately.
    for (const [button, owner] of emailButtons || []) {
      const shared = targetAttrs.some((attr) => (button.getAttribute(attr) || '').split(/\s+/).some((id) => owners.get(authorRef(id)) === null));
      if (shared) emailButtons.set(button, null);
      disclosureOwners.set(button, { key: shared ? null : owner, token: navigationToken });
    }
    // Follow local fragment IDs, not visual order or names. Process a target once
    // even when the publisher repeats the roster. A shared or conflicting ID is not evidence.
    for (const [id, positions] of contributorLinks) {
      const panel = document.getElementById(id);
      if (!panel?.matches(contributorCard) || panel.closest(unrelated) || panel.querySelector('form, textarea')) continue;
      const rows = positions.map((i) => people[i]);
      const name = rows[0].name, label = cardName(panel);
      if (!owners.get(authorRef(id)) || (label && bylineKey(label) !== bylineKey(name))) continue;
      const info = authorEvidence(panel, notes);
      if (correspondence.test(textOf(panel.querySelector('.heading')))) info.isCorrespondingAuthor = true;
      const entry = authorCredit(person(name, info), info);
      if (identityConflict([...rows, entry])) continue;
      for (const i of positions) people[i] = sameByline([people[i], entry], i);
    }
    return { people, contributorLinks };
  }

  // Elsevier exposes both plain fields and XML-like JSON (#name, $, $$, _).
  // Only read the article's own front matter; never evaluate an inline script.
  const stateScripts = 'script[type="application/json"], script[type="text/json"], script[data-iso-key], script#__NEXT_DATA__, script[type="text/javascript"]:not([src])';
  const tagOf = (node) => String(node?.['#name'] || '').replace(/^.*:/, '').toLowerCase();
  const partsOf = (node) => values(node?.$$);
  function stateText(node, depth = 0) {
    if (!node || depth > 8) return '';
    if (typeof node !== 'object') return cleanText(node);
    return cleanText(node._ || partsOf(node).filter((n) => tagOf(n) !== 'label').map((n) => stateText(n, depth + 1)).join(' '));
  }

  function stateDates(result, node, key = '', depth = 0) {
    if (!node || depth > 8) return;
    if (Array.isArray(node)) {
      for (const entry of node) stateDates(result, entry, key, depth + 1);
      return;
    }
    const parts = node.$ || node;
    const stamp = parts.year && parts.month && parts.day ? `${parts.year}-${parts.month}-${parts.day}` : '';
    const value = stamp || node.date || node.value || stateText(node);
    const label = cleanText(node.dateType || parts['date-type'] || node.type || node.label || tagOf(node) || key)
      .replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/^date /i, '');
    if (typeof value === 'string') collectHistory(result, historyDates(`${label} ${value}`));
    if (typeof node === 'object') {
      for (const [field, child] of Object.entries(node)) {
        if (!/^(?:\$|#name|references|related|recommendations|citations)$/i.test(field)) stateDates(result, child, field, depth + 1);
      }
    }
  }

  function stateAuthor(node, notes, shared) {
    const fields = partsOf(node);
    const get = (key) => stateText(node[key] || fields.find((n) => tagOf(n) === key));
    const name = cleanText([node.givenName || node.firstName || get('given-name'), node.familyName || node.lastName || get('surname')].join(' ')) || labelOf(node) || cleanText(node.fullName);
    if (!name || name.length > 160) return null;
    const data = {
      emails: [...values(node.email), ...values(node.emailAddress), ...values(node.emails), get('e-address'), node.profile?.email],
      affiliations: [...values(node.affiliation), ...values(node.affiliations)].map(labelOf),
      affiliationDetails: [...values(node.affiliation), ...values(node.affiliations)],
      links: [node.url, node.profileUrl, node.authorUrl, node.profile?.url, node.profile?.href, node.$?.href, node.$?.['profile-url'], get('profile-url'),
        ...fields.filter((n) => /^(?:author-link|profile-link|uri|inter-ref)$/.test(tagOf(n))).map((n) => n.$?.href || n.$?.['xlink:href'] || stateText(n))].map(profileLink),
      orcid: node.$?.orcid || get('orcid'),
    };
    structuredCredit(data, node);
    const roles = unique(fields.filter((n) => tagOf(n) === 'contributor-role').map((n) => stateText(n))).join('; ');
    if (roles && roles.length <= 1200 && !pendingField.test(roles)) data.contribution = roles;
    const refs = [...values(node.affiliationIds), ...values(node.correspondenceIds), ...values(node.footnoteIds)];
    for (const child of fields) {
      if (/^(?:cross-ref|xref)$/.test(tagOf(child))) refs.push(...cleanText(child.$?.refid || child.$?.rid || stateText(child)).split(/[\s,]+/));
      if (tagOf(child) === 'correspondence') data.isCorrespondingAuthor = true;
      if (/^(?:e-address|email|email-address|encoded-e-address)$/.test(tagOf(child))) data.emails.push(stateText(child), child.$?.href, child.$?.['xlink:href']);
    }
    applyNotes(data, notes, refs);
    // Only a sole sibling affiliation is implicit. Never replace a missing,
    // ambiguous or out-of-group institution reference with the shared one.
    if (shared && !data.affiliationDetails.length && !data.affiliations.length && !values(node.affiliationIds).length &&
        refs.every((ref) => shared.other.has(ref))) applyNotes(data, notes, [shared.id]);
    return authorCredit(person(name, data), data);
  }

  function articleState(doi) {
    const result = { dates: {}, notes: new Map(), authors: [], owners: new Map() };
    const sd = isScienceDirectArticle();
    if (!sd && !doi) return result;
    const pii = location.pathname.match(/\/pii\/([^/]+)/i)?.[1];
    const matches = (obj) => (!doi || !obj?.doi || normalizeDoi(obj.doi) === doi) &&
      (!pii || !obj?.pii || cleanText(obj.pii).toLowerCase() === pii.toLowerCase());
    const selector = sd ? `${stateScripts}, script:not([src]):not([type])` : 'script[type="application/json"], script#__NEXT_DATA__';
    for (const script of document.querySelectorAll(selector)) {
      const source = script.textContent.trim();
      if (source.length > 10000000 || !/author|history|received|revised|accepted|availableOnline|versionOfRecord/i.test(source)) continue;
      let state;
      try { state = JSON.parse(source.replace(/^(?:window\.)?__(?:PRELOADED_STATE|INITIAL_STATE)__\s*=\s*/, '').replace(/;$/, '')); }
      catch { continue; }
      const root = state?.props?.pageProps || state?.initialState || state;
      if (!root) continue;
      if (!sd) {
        // Unrelated search results and bibliographies often use the same schema.
        // Only consume the directly identified front matter, never descend into related works.
        for (const part of [root.article, root.article?.metadata, root.documentMetadata, root.metadata, root]) {
          if (normalizeDoi(part?.doi || part?.DOI) !== doi) continue;
          const people = values(part.authors || part.author).map((p) => fromJsonAuthor(p, [])).filter((p) => p.name);
          if (people.length > result.authors.length) result.authors = people;
        }
        continue;
      }
      if (!matches(root) || !matches(root.article) || !matches(root.article?.metadata) || !matches(root.chapter)) continue;
      const people = [];
      const sharedUnits = new Map();
      const visit = (node, key, depth = 0) => {
        if (!node || depth > 10) return;
        if (Array.isArray(node)) {
          for (const child of node) visit(child, key, depth + 1);
          return;
        }
        const tag = tagOf(node) || key;
        if (tag === 'author-group') {
          const children = partsOf(node), units = children.filter((n) => tagOf(n) === 'affiliation');
          const id = units.length === 1 && (units[0].$?.id || units[0].id);
          if (id) {
            const other = new Set(children.filter((n) => /^(?:correspondence|footnote|fn|author-note)$/.test(tagOf(n)))
              .map((n) => n.$?.id || n.id).filter(Boolean));
            for (const n of children) if (tagOf(n) === 'author') sharedUnits.set(n, { id, other });
          }
        }
        if (/^(?:article[-_]?history|history|dates|publicationDates|date[-_]?(?:received|revised|accepted|available|published)|(?:received|revised|accepted|availableOnline|versionOfRecord)(?:Date)?)$/i.test(tag)) {
          stateDates(result.dates, node, tag);
        } else if (tag === 'author' || (tag === 'authors' && (node.name || node.fullName || node.givenName || node.firstName || node.surname))) {
          people.push(node);
        } else if (/^(affiliation|correspondence|affiliations|footnotes?|fn|author-note)$/.test(tag) && (node.$?.id || node.id || node.label)) {
          const keys = [node.$?.id, node.id, node.label, stateText(partsOf(node).find((n) => tagOf(n) === 'label'))];
          // Do not concatenate a formatted textfn, its structured equivalent and source-text.
          const rendered = partsOf(node).find((part) => tagOf(part) === 'textfn') || partsOf(node).find((part) => tagOf(part) === 'source-text');
          const content = node.text || node.name || stateText(rendered) || stateText(node);
          if (/^affiliation/.test(tag)) {
            if (content) addNote(result.notes, keys, { affiliation: cleanText(content), unit: normalizeAffiliation({ ...node, name: content }) });
          } else {
            const note = creditNote(content, tag === 'correspondence' || correspondence.test(content));
            if (note) {
              note.emails = unique([...values(node.email), ...mailAddresses(content)].map(emailOf));
              addNote(result.notes, keys, note);
            }
          }
        } else if (typeof node === 'object' && /^(?:root|article|chapter|articleInfo|chapterInfo|articleDetails|metadata|front|head|authors|author[-_]?group|affiliations|footnotes|author-notes|content|data|\$\$)$/i.test(tag) && matches(node)) {
          for (const [field, child] of Object.entries(node)) {
            if (/^(?:article|chapter|articleInfo|chapterInfo|articleDetails|metadata|front|head|authors?|author[-_]?group|affiliations?|correspondence|footnotes?|author-notes?|fn|article[-_]?history|history|dates|publicationDates|(?:date)?(?:received|revised|accepted|availableOnline|versionOfRecord)(?:Date)?|\$\$)$/i.test(field) ||
                (field === 'content' && /author|history|affiliation|articleInfo|footnote/i.test(tag)) || (field === 'data' && tag === 'root')) visit(child, field, depth + 1);
          }
        }
      };
      visit(root, 'root');
      const authors = [];
      for (const node of people) {
        const author = stateAuthor(node, result.notes, sharedUnits.get(node));
        if (!author) continue;
        for (const id of [node.$?.id, node.id, node.authorId, node.$?.['author-id']]) rememberOwner(result.owners, id, author.name);
        authors.push(author);
      }
      if (authors.length > result.authors.length) result.authors = authors;
    }
    return result;
  }

  function inlineEmails(root) {
    const text = Array.from(root.childNodes || [], (node) => node.textContent).join(' ');
    return text.length <= 1500 ? unique(mailAddresses(text).map(emailOf)) : [];
  }

  const contactNodes = '.correspondence, .corresponding-author, .corresp, #corresponding-author, .c-article-author-affiliation, [data-test="correspondence"], [id^="corresp" i], [id^="cor0" i], .author-emails, .email-address, .e-address, a[name$="-profile"], a[data-author-id], [data-author-ref], [data-author-id][data-email]';

  function mentionsAuthor(content, name) {
    const full = cleanText(name);
    if (!full || (!/\s/.test(full) && !/^\p{Script=Han}{2,}$/u.test(full))) return false;
    const literal = full.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (/^\p{Script=Han}{2,}$/u.test(full)) {
      return new RegExp(`(?:^|[^\\p{L}]|和|与|及)${literal}(?=$|[^\\p{L}]|和|与|及|为|是|共同|并列|同为|贡献|等)`, 'u').test(content);
    }
    return new RegExp(`(?:^|[^\\p{L}])${literal}(?:$|[^\\p{L}])`, 'iu').test(content);
  }

  // Some bylines open a class-targeted modal instead of an ID. Require a
  // one-to-one edge and a matching title before admitting it as evidence.
  function linkedAuthorModals(cards) {
    const targets = new Map(), labels = new Map();
    for (const control of document.querySelectorAll('.authors-with-affiliations [data-target]')) {
      const target = control.getAttribute('data-target');
      if (!/^\.author\d+$/.test(target) || control.closest(unrelated)) continue;
      targets.set(target, targets.has(target) ? null : control);
    }
    for (const [target, control] of targets) {
      const matches = document.querySelectorAll(`.modal${target}`);
      for (const card of matches) cards.delete(card);
      if (!control || matches.length !== 1) continue;
      const card = matches[0], titles = card.querySelectorAll('.modal-title');
      const label = textOf(titles[0]);
      if (titles.length !== 1 || !label || bylineKey(label) !== bylineKey(textOf(control))) continue;
      labels.set(card, label);
      cards.add(card);
    }
    return labels;
  }

  function bylineExtras(primary, owners, notes, contributorLinks) {
    const names = groupByName(primary), extras = new Map(), replicas = new Set();
    const cards = new Set(document.querySelectorAll(`${authorCards}, ${contactNodes}`));
    for (const id of owners.keys()) {
      if (typeof id !== 'string' || contributorLinks.has(id)) continue;
      const target = document.getElementById?.(id);
      if (target && !target.matches('a, button, sup, form, input') && !target.closest(unrelated) &&
          target.querySelector('a[href*="orcid.org"], a[href^="mailto:"], [data-orcid], [itemprop="email"]')) cards.add(target);
    }
    const modalLabels = linkedAuthorModals(cards);
    for (const card of cards) {
      if (contributorLinks.size && card.closest(contributorCard)) continue;
      if (card.closest('.al-authors-list .al-author-info-wrap')) continue; // validated by flyoutAuthor
      if (card.closest(unrelated) || card.querySelector('textarea, form') || card.querySelectorAll('.author-name, .contrib-name').length > 1) continue;
      const signature = `${owners.get(card) || ''}\n${card.outerHTML}`;
      if (signature && replicas.has(signature)) continue;
      if (signature) replicas.add(signature);
      const label = modalLabels.get(card) || cardName(card) || (card.matches('a') ? authorLabel(card) : '');
      const known = unique([card, ...panelOwnerRefs(card)].map((id) => owners.get(id)).filter(Boolean).map(bylineKey));
      const named = bylineKey(label), content = textOf(card);
      const personLabel = card.querySelector('.author-name, .author-info__name, .author-card-title, .author-panel__name, [property~="givenName"], [property~="familyName"], .heading [property~="name"]');
      if (known.length > 1 || (known.length && named !== known[0] && (names.has(named) || personLabel || card.hasAttribute('data-author-name')))) continue;
      const specific = card.matches(personCards);
      let keys = names.has(named) ? [named] : known;
      const sharedUnit = card.querySelector('.c-article-author-affiliation__address');
      if (!keys.length && content.length <= 2000) {
        const mentions = primary.filter((p) => mentionsAuthor(content, p.name));
        if (mentions.length === 1 || sharedUnit) keys = mentions.map((p) => bylineKey(p.name));
      }
      if (!primary.length && specific && named && label.length <= 160 && !pendingField.test(label)) keys = [named];
      if (!keys.length) continue;
      const info = authorEvidence(card, notes);
      // Wiley can repeat a joint correspondence paragraph verbatim in each
      // card. Only the personal account links identify that card's owner.
      if (card.matches('.author-info') && card.querySelector('.corr-email')) {
        info.emails = Array.from(card.querySelectorAll('a.sm-account__link[href^="mailto:"]'), (a) => a.getAttribute('href'));
      } else if (!info.emails.length) info.emails.push(...inlineEmails(card));
      if (unique(info.emails.map(emailOf)).length > 1 && !names.has(named)) info.emails = [];
      if (correspondence.test(content)) info.isCorrespondingAuthor = true;
      for (const key of keys) {
        const slots = names.get(key);
        if (primary.length && !slots) continue;
        const name = slots?.[0].name || label;
        const fields = sharedUnit ? { affiliations: info.affiliations, affiliationDetails: info.affiliationDetails } : info;
        const entry = authorCredit(person(name, fields), fields);
        if (slots?.length > 1 && (!entry.orcid || slots.filter((p) => p.orcid === entry.orcid).length !== 1)) continue;
        const slot = slots?.length > 1 ? `${key}:${entry.orcid}` : key;
        if (!extras.has(slot)) extras.set(slot, []);
        extras.get(slot).push(entry);
      }
    }
    return [...extras.values()].filter((parts) => !identityConflict(parts)).map((parts) => parts.length === 1 ? parts[0] : sameByline(parts, 0));
  }

  // A name is a position hint within ONE article, never an identity across papers.
  const bylineKey = (name) => nameKey(cleanText(name).replace(/[,;*†‡✉\s]+$/u, '')).replace(/\.(?=\s|$)/g, '');
  function groupAuthors(people, keyOf) {
    const groups = new Map();
    for (const author of people) {
      const key = keyOf(author);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(author);
    }
    return groups;
  }
  const groupByName = (people) => groupAuthors(people, (p) => bylineKey(p.name));

  // A publisher may repeat a whole roster (ABAB) or render a name beside its
  // own card (AABB). Never reduce a bare homonym pair or conflicting identities.
  function collapseByline(list) {
    if (list.length < 2) return list;
    const groups = groupByName(list);
    if (groups.size === list.length) return list;
    const keys = [...groups.keys()];
    const run = list.findIndex((p) => bylineKey(p.name) !== keys[0]);
    const pattern = run > 0 && list.length % (keys.length * run) === 0 &&
      list.every((p, i) => bylineKey(p.name) === keys[Math.floor(i / run) % keys.length]);
    const copies = new Map();
    for (const parts of groups.values()) {
      if (parts.length < 2) continue;
      // With homonyms, only identical validated IDs can identify repeated slots.
      const repeated = pattern && unique(parts.flatMap((p) => values(p.emails))).length <= 1 && !identityConflict(parts);
      const sets = repeated ? [parts] : groupAuthors(parts.filter((p) => validOrcid(p.orcid)), (p) => p.orcid).values();
      for (const set of sets) {
        if (set.length < 2 || (!repeated && identityConflict(set))) continue;
        for (const p of set) copies.set(p, set);
      }
    }
    const out = [], seen = new Set();
    for (const author of list) {
      const set = copies.get(author);
      if (!set) out.push(author);
      else if (!seen.has(set)) { out.push(sameByline(set, out.length)); seen.add(set); }
    }
    return out;
  }

  function reconcileByline(primary, sources, notes) {
    const slots = groupByName(primary), evidence = new Map();
    for (const source of sources) {
      if (source === primary) continue;
      for (const [key, group] of groupByName(source)) {
        const owners = slots.get(key);
        if (!owners) continue;
        for (const entry of group) {
          let owner;
          if (owners.length === 1 && group.length === 1) owner = owners[0];
          else if (entry.orcid) {
            const matches = owners.filter((p) => p.orcid === entry.orcid);
            if (matches.length === 1) owner = matches[0];
          }
          if (!owner || owner === entry) continue;
          if (!evidence.has(owner)) evidence.set(owner, [owner]);
          evidence.get(owner).push(entry);
        }
      }
    }
    return resolveCredits(primary.map((p, i) => {
      const parts = evidence.get(p);
      return parts && !identityConflict(parts) ? sameByline(parts, i) : signedAuthor(p, i);
    }), notes);
  }

  // An exact copy with no evidence to preserve can be replaced as a whole.
  // Never use a position to transfer a contact between two existing identities.
  function bareRoster(list, richer = list) {
    return list.length === richer.length && list.every((p, i) => p.name === richer[i].name &&
      !p.orcid && !p.conflict && !p.contribution && !p.roleNotes?.length && !p.isCorrespondingAuthor &&
      !p.isCoFirstAuthor && !(i && p.isFirstAuthor) && !personFields.some((k) => p[k]?.length));
  }

  // A comma before an index belongs to that author, not to a second person.
  // Keep surname-first Latin names intact in semicolon-separated lists.
  function printedAuthors(line) {
    const text = cleanText(line).replace(/[,，;；、|]+$/, '');
    const delim = /[;；|]/.test(text) ? /[;；|]/ : /[，,、](?!\s*\d)/;
    let parts = text.split(delim).map(cleanText);
    if (parts.length > 1 && !/[;；|\p{Script=Han}]/u.test(text) && parts.some((s) => !/\s/.test(s))) parts = [text];
    const rows = [];
    for (const part of parts) {
      const value = part.replace(/[*＊†‡\s]+$/u, '');
      const suffix = value.match(/\d+(?:\s*[,，]\s*\d+)*[)）]?$/);
      let name = cleanText(suffix ? value.slice(0, suffix.index) : value);
      if (/^[\p{Script=Han} ]+$/u.test(name)) name = name.replace(/ /g, '');
      if (!/\p{L}/u.test(name) || name.length > 160 || /[@<>{}:：]/.test(name)) return [];
      rows.push({ name, refs: suffix?.[0].match(/\d+/g) || [], emails: [] });
    }
    return rows;
  }

  // Read alternating text, superscripts and contact links without flattening
  // the contacts of a whole byline into the first person's record.
  function inlineRoster(root) {
    const rows = [];
    for (const node of root.childNodes) {
      if (node.nodeType === 3) {
        const text = cleanText(node.textContent).replace(/^[,，;；、()（）\s]+|[()（）\s]+$/gu, '');
        if (text) rows.push(...printedAuthors(text));
        continue;
      }
      const owner = rows.at(-1);
      if (!owner || !node.matches?.('sup, a[href^="mailto:"]')) continue;
      if (node.matches('sup') && /^[\d,，、)）\s]+$/.test(textOf(node))) owner.refs.push(...(textOf(node).match(/\d+/g) || []));
      const info = authorEvidence(node, new Map());
      owner.emails.push(...info.emails);
      if (info.isCorrespondingAuthor) owner.isCorrespondingAuthor = true;
    }
    return rows;
  }

  function addressLines(root) {
    if (!root) return [];
    const copy = root.cloneNode(true);
    for (const br of copy.querySelectorAll('br')) br.replaceWith(';');
    for (const mark of copy.querySelectorAll('sup')) mark.replaceWith(`${textOf(mark)} `);
    const text = textOf(copy).replace(/^[（(]([\s\S]*)[）)]$/, '$1');
    return text.split(/\s*[;；]+\s*(?=\d+\s*[.)、）])/).map((part) => {
      const [, id, raw] = part.match(/^(?:(\d+)\s*[.)、）]\s*)?(.+)$/) || [];
      return [id, cleanText(raw).replace(/[;；]+$/, '')];
    });
  }

  function indexedPeople(rows, lines) {
    const notes = new Map();
    for (const [id, raw] of lines) {
      if (id && raw) addNote(notes, [id], { affiliation: raw, unit: normalizeAffiliation(raw) });
    }
    const shared = lines.length === 1 && !lines[0][0] && !rows.some((row) => row.refs.length) && lines[0][1];
    return rows.map((row) => {
      const data = { ...row, affiliations: shared ? [shared] : [] };
      applyNotes(data, notes, row.refs);
      return authorCredit(person(row.name, data), data);
    });
  }

  // Oxford Academic and GeoScienceWorld use nested author flyouts. Ignore
  // search links and the duplicate expanded author directory below the list.
  function flyoutAuthor(row) {
    const label = (node) => {
      const copy = node?.cloneNode(true);
      for (const marker of copy?.querySelectorAll('sup, .info-card-footnote, .contributor-corresponding') || []) marker.remove();
      return cleanText(textOf(copy).replace(/[\u200b\u2060]/g, ''));
    };
    const trigger = row.querySelector('.linked-name');
    const name = label(trigger), target = trigger?.getAttribute('aria-controls');
    const cards = row.querySelectorAll('.info-card-author');
    if (!name || cards.length !== 1 || (target && cards[0].closest('.al-author-info-wrap')?.id !== target) ||
        bylineKey(label(cards[0].querySelector('.info-card-name'))) !== bylineKey(name)) return person(name);
    const card = cards[0], details = contactInfo(card.querySelector('.info-card-location'));
    const contact = card.querySelector('.info-author-correspondence');
    if (contact) details.emails.push(...contactInfo(contact).emails, ...inlineEmails(contact));
    details.isCorrespondingAuthor = correspondence.test(textOf(contact)) || Boolean(trigger.querySelector('.contributor-corresponding, .icon-corresponding_author'));
    // .institution is a component of the enclosing .aff, not a second address.
    details.affiliations = Array.from(card.querySelectorAll('.info-card-affilitation > .aff, .info-card-affiliation > .aff'), affiliationText);
    details.affiliationDetails = details.affiliations.map((raw) => normalizeAffiliation(raw));
    return authorCredit(person(name, details), details);
  }

  function indexedByline(meta) {
    const agrees = (rows) => !meta.length || (rows.length === meta.length && rows.every((r, i) => bylineKey(r.name) === bylineKey(meta[i].name)));
    for (const list of document.querySelectorAll('.al-authors-list')) {
      if (list.closest(unrelated)) continue;
      const rows = Array.from(list.querySelectorAll('.al-author-name'), flyoutAuthor);
      if (rows.length && rows.every((r) => r.name) && agrees(rows)) return rows;
    }
    for (const list of document.querySelectorAll('.articleCn ul.article-author, .articleEn ul.article-author')) {
      if (list.closest(unrelated)) continue;
      const scope = list.closest('.articleCn, .articleEn');
      const authors = [...list.querySelectorAll('li > [data-authorid]')];
      if (!authors.length || !agrees(authors.map((a) => ({ name: textOf(a) })))) continue;
      const details = [...scope.querySelectorAll('.com-author-info .author-info-txzz[id]')];
      const rows = authors.map((a) => {
        const li = a.parentElement, id = a.getAttribute('data-authorid');
        const data = authorEvidence(li, new Map());
        const cards = details.filter((n) => n.id === id);
        if (id && cards.length === 1 && authors.filter((n) => n.getAttribute('data-authorid') === id).length === 1) {
          const card = cards[0];
          const other = authors.some((n) => n !== a && mentionsAuthor(textOf(card), textOf(n)));
          if (!other && correspondence.test(textOf(card.closest('.com-author-info')?.querySelector('b')))) {
            data.isCorrespondingAuthor = true;
            data.emails.push(...contactInfo(card).emails, ...inlineEmails(card));
          }
        }
        return { ...data, name: textOf(a), refs: textOf(li.querySelector('.com-num')).match(/\d+/g) || [] };
      });
      const lines = [...scope.querySelectorAll('.article-author-address[data-afftagid]')].map((li) => {
        const printed = textOf(li.querySelector('span')).match(/\d+/)?.[0];
        const id = li.getAttribute('data-afftagid').match(/^aff(\d+)$/i)?.[1];
        const address = li.querySelector('p')?.cloneNode(true);
        for (const label of address?.querySelectorAll('.sowise-org-label') || []) label.remove();
        return printed && id && printed !== id ? [null, ''] : [printed || id, textOf(address)];
      });
      if (lines.length === 1 && !rows.some((r) => r.refs.length) && lines[0][0]) lines[0][0] = undefined;
      return indexedPeople(rows, lines);
    }
    const table = document.querySelector('.J_author_cn');
    if (table && !table.closest(unrelated)) {
      const rows = printedAuthors(textOf(table));
      if (rows.length && agrees(rows)) return indexedPeople(rows, addressLines(table.closest('tr')?.nextElementSibling?.querySelector('.J_author_dizhi')));
    }
    const panel = document.querySelector('#divPanel');
    const header = panel?.previousElementSibling?.querySelector('span');
    if (header && panel.querySelector('address .mag-xml-aff-label-sup') && !panel.closest(unrelated)) {
      const rows = inlineRoster(header);
      if (rows.length && agrees(rows)) {
        for (const item of panel.querySelectorAll('.code-style > li')) {
          const label = textOf(item.querySelector('code'));
          if (!correspondence.test(label) && !/作者简介/.test(label)) continue;
          const owners = rows.filter((row) => mentionsAuthor(textOf(item), row.name));
          if (owners.length !== 1) continue;
          if (correspondence.test(label)) owners[0].isCorrespondingAuthor = true;
          const emails = unique([...inlineEmails(item), ...contactInfo(item).emails.map(emailOf)]);
          if (emails.length === 1) owners[0].emails.push(...emails);
        }
        return indexedPeople(rows, [...panel.querySelectorAll('address li')].flatMap(addressLines));
      }
    }
    const archive = document.querySelector('.article .author_name_list');
    if (archive && !archive.closest(unrelated)) {
      const rows = inlineRoster(archive), creators = getMetaValues('dc.creator');
      if (rows.length && agrees(rows)) {
        // Keep verified bilingual pairs as aliases, never as extra people.
        const alternate = document.querySelectorAll('.article .author_name_list')[1];
        const translated = alternate ? inlineRoster(alternate) : [];
        if (creators.length === rows.length * 2 && translated.length === rows.length && rows.every((r, i) =>
          r.name === creators[i*2] && translated[i].name === creators[i*2+1] && /\p{Script=Han}/u.test(r.name) && /^[a-z]/i.test(translated[i].name))) {
          rows.forEach((r, i) => { r.aliases = [translated[i].name]; });
        }
        return indexedPeople(rows, addressLines(archive.closest('.article').querySelector('.affiliation_list')));
      }
    }
    return [];
  }

  function extractByline(jsonLd, items, embedded, emailButtons) {
    const meta = metaByline();
    const structured = values(jsonLd?.author || jsonLd?.creator).map((a) => fromJsonAuthor(a, items)).filter((p) => p.name);
    const notes = bylineNotes();
    for (const [key, note] of embedded.notes) if (!notes.has(key)) notes.set(key, note);
    const { people, contributorLinks } = domByline(notes, embedded.owners, emailButtons);
    const roster = (list) => collapseByline(list.filter((p) => p.name && !pendingField.test(p.name)));
    const dom = roster(people);
    const indexed = indexedByline(meta);
    const sources = [...[meta, indexed, structured, embedded.authors].map(roster), dom];
    let primary = sources.find((s) => s.length) || [];
    for (const source of sources) {
      if (source.length <= primary.length) continue;
      const names = groupByName(source);
      if (names.size > groupByName(primary).size && primary.every((p) => names.has(bylineKey(p.name)))) primary = source;
    }
    if (!primary.length) primary = printedAuthors(getFirstMeta('citation_authors')).map((row) => person(row.name));
    if (!primary.length) primary = roster(getMetaValues('dc.creator', 'dcterms.creator', 'author').map((name) => person(name)));
    if (contributorLinks.size && bareRoster(primary, dom)) primary = dom;
    const cards = bylineExtras(primary, embedded.owners, notes, contributorLinks);
    return reconcileByline(primary.length ? primary : cards, [...sources, cards], notes);
  }

  function isGateLabel(value) {
    const text = cleanText(value);
    return /^(?:just a moment|please wait|access denied|attention required|are you a robot|verify (?:that )?you are (?:a )?human|human verification|security check|captcha|人机验证|安全验证|请稍候|访问被拒绝)[.!?…？。！]*(?:\s*[-|–—]\s*.*)?$/i.test(text) ||
      /^(?:checking your browser|verifying (?:that )?you are (?:a )?human|please wait while we verify|正在验证您是否为真人|正在检查您的浏览器)/i.test(text);
  }

  function isPlaceholderTitle(value) {
    const title = cleanText(value);
    return !title || isGateLabel(title) || title.toLowerCase() === location.hostname ||
      /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?\/?$/i.test(title) ||
      /^(?:loading|redirecting|正在加载|正在跳转)[.。…]*$/i.test(title);
  }

  function isVerificationPage(bodyText) {
    // A normal article can mention CAPTCHA or embed one in a comment form.
    if (isGateLabel(document.title) || isGateLabel(document.querySelector('h1')?.textContent)) return true;
    if (document.querySelector('#challenge-form, #challenge-running, #cf-challenge-running, #challenge-stage, #px-captcha, form#captcha-form')) return true;
    return /(?:verify (?:that )?you are (?:a )?human|verifying you are human|checking your browser before accessing|needs to review the security of your connection|enable javascript and cookies to continue|please complete the captcha|请完成人机验证|正在验证您是否为真人)/i.test(bodyText.slice(0, 500));
  }

  function extractTitle(jsonLd) {
    const candidates = [
      ...getMetaValues('citation_title'),
      ...getMetaValues('dc.title', 'dcterms.title'),
      jsonLd?.headline,
      jsonLd?.name,
      document.querySelector('h1')?.textContent,
      getFirstMeta('og:title'),
    ];
    for (const value of candidates) {
      if (typeof value !== 'string') continue;
      const title = cleanText(value.replace(/<\/?(?:i|b|em|strong|sub|sup|italic|bold)>/gi, '')).replace(/^(?:article|paper)\s*[:|-]\s*/i, '');
      if (!isPlaceholderTitle(title)) return title;
    }
    return '';
  }

  const publicationHeader = '.core-date-published [property~="datePublished"]';

  function extractDates(jsonLd, embedded = {}) {
    const history = pageHistory();
    // Citation metadata can use the later version-of-record date for online
    // publication. The article's dated e-publication header is more specific.
    const epub = document.querySelector('.epub-sections .epub-section .epub-date');
    if (epub && !epub.closest(unrelated) && /^first published\s*:/i.test(textOf(epub.parentElement))) {
      const first = parseDate(textOf(epub));
      if (isoDate(first)) history.availableOnlineDate ||= first;
    }
    const meta = {
      receivedDate: getFirstMeta('citation_received', 'citation_received_date', 'article:received', 'prism.received', 'dateReceived', 'date_received', 'received', 'submitted') || jsonLd?.dateReceived || jsonLd?.dateSubmitted,
      revisedDate: getFirstMeta('citation_revised', 'citation_revision_date', 'citation_revised_date', 'article:revised', 'dateRevised', 'date_revised', 'revised') || jsonLd?.dateRevised,
      acceptedDate: getFirstMeta('citation_accepted', 'citation_accepted_date', 'article:accepted', 'prism.accepted', 'dateAccepted', 'date_accepted', 'accepted') || jsonLd?.dateAccepted,
      availableOnlineDate: getFirstMeta('citation_online_date', 'citation_available_online_date', 'prism.onlineDate', 'dateAvailable') || jsonLd?.dateAvailable,
      versionOfRecordDate: getFirstMeta('citation_version_of_record_date', 'version_of_record_date', 'dateVersionOfRecord') || jsonLd?.dateVersionOfRecord,
      // The first dc.date is often the online date, not the dated issue.
      publishedDate: getFirstMeta('citation_date') || getFirstMeta('citation_publication_date') || getFirstMeta('publish_date') ||
        textOf(document.querySelector('.article-top-widget .article-date')) ||
        getFirstMeta('article:published_time', 'prism.publicationDate', 'dc.date', 'dc.date.issued', 'dcterms.issued', 'datePublished', 'publication_date') || jsonLd?.datePublished,
    };
    // Older article metadata sometimes stops at YYYY-MM. Refine it from
    // the article header only when the full date agrees with that precision.
    const partial = cleanText(meta.publishedDate).match(/^(\d{4})(?:[-./](\d{1,2}))?$/);
    if (partial) {
      const prefix = partial[2] ? `${partial[1]}-${partial[2].padStart(2, '0')}-` : `${partial[1]}-`;
      const days = unique(Array.from(document.querySelectorAll(publicationHeader), (node) =>
        !node.closest(unrelated) && isoDate(parseDate(textOf(node)))));
      if (days.length === 1 && days[0].startsWith(prefix)) meta.publishedDate = days[0];
    }
    if (!meta.publishedDate && !history.publishedDate && document.querySelector('.J_author_cn')) {
      const issue = cleanText(document.body?.innerText?.slice(0, 1800)).match(/\b(19\d{2}|20\d{2}),?\s*Vol\.\s*\d+\s+Issue\b.{0,90}?DOI\s*[:：]\s*(10\.\S+)/i);
      if (issue && normalizeDoi(issue[2]) === normalizeDoi(getFirstMeta('citation_doi'))) meta.publishedDate = issue[1];
    }
    const dates = {};
    for (const key of dateFields) {
      const value = parseDate(meta[key]);
      const candidates = key === 'publishedDate' ? [value, history[key]] : [history[key], embedded[key], value];
      dates[key] = candidates.find(isoDate) || candidates.find((s) => /^\d{4}$/.test(s)) || '';
    }
    return dates;
  }

  function dateUpdates(record, paper) {
    const patch = {};
    for (const key of dateFields) {
      const next = paper[key];
      if (!next || next === record[key]) continue;
      if (!isoDate(next) && (!/^\d{4}$/.test(next) || isoDate(record[key]))) continue;
      // A lone earlier revision can be one round in a multi-round history.
      if (key === 'revisedDate' && next < record[key] && !isoDate(paper.receivedDate) && !isoDate(paper.acceptedDate)) continue;
      patch[key] = next;
    }
    return patch;
  }

  // Compare and write with the same rules on reload, activation and late page updates.
  function metadataUpdates(record, paper) {
    const patch = { ...venueUpdates(record, paper), ...dateUpdates(record, paper) };
    if (paper.title !== record.title && !isPlaceholderTitle(paper.title) &&
        (!paper.fallbackTitle || isPlaceholderTitle(record.title))) patch.title = paper.title;
    return patch;
  }

  function displayAuthors(row) {
    return row.authorDetails?.length ? row.authorDetails : values(row.authors).map((name) => person(name));
  }

  function mergeByline(row, paper) {
    const existing = collapseByline(displayAuthors(row)).slice();
    const incoming = collapseByline(displayAuthors(paper));
    if (incoming.length && existing.length === incoming.length * 2 && incoming.every((p, i) =>
        p.name === existing[i*2].name && /\p{Script=Han}/u.test(p.name) && /^[A-Za-z]/.test(existing[i*2+1].name) &&
        p.aliases?.includes(existing[i*2+1].name)) && bareRoster(existing)) {
      return incoming.map((p, i) => signedAuthor(p, i));
    }
    if (!existing.length || bareRoster(existing, incoming)) return incoming.map((p, i) => signedAuthor(p, i));
    const order = [], byKey = new Map(), names = new Map();
    const groups = groupByName(incoming);
    existing.forEach((p, i) => {
      const key = bylineKey(p.name);
      names.set(key, names.has(key) ? -1 : i);
      for (const token of identityKeys(p)) byKey.set(token, byKey.has(token) ? -1 : i);
    });
    for (const p of incoming) {
      const key = bylineKey(p.name);
      const matches = [...new Set(identityKeys(p).filter((id) => byKey.has(id)).map((id) => byKey.get(id)))];
      if (matches.length > 1 || matches.includes(-1)) continue;
      const index = matches[0] ?? (groups.get(key).length === 1 && names.get(key) !== -1 ? names.get(key) : undefined);
      if (index === undefined) {
        if (!names.has(key) || (p.orcid && !existing.some((q) => q.orcid === p.orcid))) order.push(existing.push(p) - 1);
      } else if (!identityConflict([existing[index], p])) {
        // Keep existing evidence in order on a partial re-read. The article's
        // own revised contribution remains authoritative when explicitly given.
        const prior = existing[index];
        const parts = nameQuality(p.name) > nameQuality(prior.name) ? [p, prior] : [prior, p];
        existing[index] = sameByline(parts, index);
        if (p.contribution) existing[index].contribution = p.contribution;
        order.push(index);
      }
    }
    // Use the current order only if the publisher still supplies the entire byline.
    const complete = order.length === incoming.length && new Set(order).size === existing.length;
    if (!complete) return existing.map((p, i) => signedAuthor(p, i));
    // A collapsed view or a source that omits role annotations is not a retraction.
    const contacts = incoming.some((p) => p.isCorrespondingAuthor);
    const shared = incoming.some((p, i) => i > 0 && p.isCoFirstAuthor);
    return order.map((id, i) => {
      const author = existing[id];
      return signedAuthor(author, i, contacts ? Boolean(incoming[i].isCorrespondingAuthor) : author.isCorrespondingAuthor,
        shared ? Boolean(incoming[i].isCoFirstAuthor) : author.isCoFirstAuthor);
    });
  }

  function nameQuality(name) {
    const normalized = nameKey(name);
    const initials = normalized.split(/\s+/).filter((s) => /^\p{L}\.?$/u.test(s)).length;
    return normalized.replace(/[^\p{L}]/gu, '').length - initials * 100;
  }

  function preferredByline(refs) {
    return refs.reduce((best, ref) => {
      const score = nameQuality(ref.author.name) - nameQuality(best.author.name);
      if (score) return score > 0 ? ref : best;
      if (ref.author.name !== best.author.name) return ref.author.name < best.author.name ? ref : best;
      return ref.row.key < best.row.key ? ref : best;
    });
  }

  // Each occurrence starts separate, including identical bare names. Join on
  // stable evidence, rejecting ambiguous bridges and conflicting platform IDs.
  function authorIndex(rows) {
    return historyQuery(rows, 'authors', () => buildAuthorIndex(rows));
  }

  function buildAuthorIndex(rows) {
    const byPaper = new Map();
    const buckets = new Map();
    const refs = [];
    for (const row of rows) {
      const slots = displayAuthors(row).map((author, index) => {
        const ref = { row, index, author };
        ref.group = { refs: [ref] };
        refs.push(ref);
        for (const token of identityKeys(author)) {
          if (!buckets.has(token)) buckets.set(token, []);
          buckets.get(token).push(ref);
        }
        return ref;
      });
      byPaper.set(row.key, slots);
    }
    const rank = (k) => k.startsWith('orcid:') ? 0 : k.startsWith('mail:') ? 2 : 1;
    // Evaluate all bridges of one strength together. An ambiguous intermediary
    // must not attach to whichever conflicting ORCID happened to load first.
    for (const depth of [0, 1, 2]) {
      const edges = new Map();
      for (const [key, members] of buckets) {
        if (members.length < 2 || rank(key) !== depth) continue;
        const first = members[0].group;
        for (const { group } of members) {
          if (group === first) continue;
          if (!edges.has(first)) edges.set(first, new Set());
          if (!edges.has(group)) edges.set(group, new Set());
          edges.get(first).add(group);
          edges.get(group).add(first);
        }
      }
      const seen = new Set();
      for (const start of edges.keys()) {
        if (seen.has(start)) continue;
        const component = new Set([start]), all = [];
        for (const group of component) {
          seen.add(group);
          all.push(...group.refs);
          for (const next of edges.get(group)) component.add(next);
        }
        if (new Set(all.map((r) => r.row.key)).size !== all.length || identityConflict(all.map((r) => r.author))) continue;
        const merged = { refs: all };
        for (const ref of all) ref.group = merged;
      }
    }
    const groups = [...new Set(refs.map((r) => r.group))];
    for (const group of groups) group.lead = preferredByline(group.refs);
    return { byPaper, buckets, groups };
  }

  // A profile is a read-only projection of one confirmed identity. An incomplete
  // address can refine to one more specific site, never bridge two campuses.
  function profileUnits(refs) {
    const schools = new Map();
    for (const ref of refs) {
      for (const unit of authorUnits(ref.author)) {
        const name = institutionKey(unit.name, unitCountry(unit));
        const place = Object.fromEntries(directoryPlaces(unit).map((p) => [p.kind, cityKey(placeLabel(p, unit))]));
        const parts = [unitCountry(unit), place.region, place.city, unit.postal].map((s) => s || '');
        if (!schools.has(name)) schools.set(name, new Map());
        const sites = schools.get(name), id = JSON.stringify(parts);
        if (!sites.has(id)) sites.set(id, { parts, entries: [] });
        sites.get(id).entries.push({ ref, unit });
      }
    }
    const out = [];
    for (const sites of schools.values()) {
      const richer = (a, b) => a !== b && a.parts.every((v, i) => !v || v === b.parts[i]);
      const entries = [...sites.values()];
      const full = entries.filter((a) => !entries.some((b) => richer(a, b)));
      for (const entry of entries) {
        const choices = full.filter((site) => richer(entry, site));
        if (choices.length === 1) choices[0].entries.push(...entry.entries);
        else if (!full.includes(entry)) full.push(entry);
      }
      for (const site of full) {
        const evidence = site.entries;
        const unit = { ...evidence[0].unit };
        unit.description = unique(evidence.flatMap(({unit: u}) => (u.description || '').split(' · '))).sort().join(' · ');
        unit.url ||= evidence.find(({unit: u}) => u.url)?.unit.url || '';
        out.push({ unit, evidence });
      }
    }
    return out;
  }

  function authorSummary(group) {
    const refs = [...group.refs].sort((a,b) => a.row.key < b.row.key ? -1 : a.row.key > b.row.key ? 1 : 0);
    const info = combinePeople([group.lead, ...refs.filter((r) => r !== group.lead)].map((r) => r.author));
    return { info, units: profileUnits(refs) };
  }

  function profileSite() {
    const host = location.hostname.replace(/^www\./, '');
    if (/^scholar\.google\./.test(host)) return 'scholar';
    if (host === 'orcid.org') return 'orcid';
    if ((host === 'scopus.com' || host === 'sciencedirect.com') && profileId(location.href).startsWith('scopus:')) return 'scopus';
    if (host === 'researchgate.net' && profileId(location.href).startsWith('rg:')) return 'rg';
    if (isCampus(host)) return 'campus';
    // Some university domains do not use .edu or .ac. Require an explicit
    // academic Person, not just a path that happens to contain /people/.
    if (/\/(?:people|staff|faculty|profiles?|researchers?|person|teachers?)\//i.test(location.pathname)) {
      const items = readJsonLd();
      const profile = items.find((node) => jsonLdTypes(node).includes('profilepage'));
      const owner = resolveNode(profile?.mainEntity, items);
      if (owner && [...values(owner.affiliation), ...values(owner.worksFor)].some((org) =>
        jsonLdTypes(org).includes('collegeoruniversity') || /university|universit[äé]|大学/i.test(labelOf(org)))) return 'campus';
    }
    return '';
  }

  function personProfileFromPage(site) {
    const id = profileId(location.href);
    if (site !== 'campus' && !id.startsWith(`${site}:`)) return null;
    if (isVerificationPage(bodySample(500))) return null;
    const items = readJsonLd();
    const page = items.find((n) => jsonLdTypes(n).includes('profilepage'));
    const people = items.filter((n) => jsonLdTypes(n).includes('person'));
    if (!page?.mainEntity && people.length > 1) return null;
    const owner = resolveNode(page?.mainEntity, items) || (people.length === 1 ? people[0] : null);
    if (site === 'campus' && !page && (getFirstMeta('citation_title', 'citation_doi') || findArticleJsonLd(items))) return null;
    const selectors = {
      scopus: '[data-testid="author-profile-header"], [data-testid="author-details-header"], [data-testid="author-header"], .author-profile-header, .author-details-header, .author-header, #authorProfileHeader, [itemtype$="/Person"]',
      scholar: '#gsc_prf_i',
      orcid: 'app-record-header, app-record-personal, .record-header, .personal-info, [itemtype$="/Person"]',
      rg: '[data-testid="profile-header"], .profile-header, .researcher-info, [itemtype$="/Person"], [class*="profile-header__info"]',
      campus: '[itemtype$="/Person"], .faculty-profile, .person-profile, .profile-header, .faculty-info, .profile-info, .person-info, .teacher-info, .staff-profile',
    };
    const panels = document.querySelectorAll(selectors[site]);
    if (site !== 'orcid' && panels.length > 1 && !Array.from(panels).every((el) => panels[0].contains(el))) return null;
    const scopusName = site === 'scopus' && (document.querySelector('[data-testid="author-name"], [data-testid="author-profile-name"]') ||
      document.querySelector('main h1, h1, .author-profile-header .author-name'));
    const root = panels[0] || (scopusName && (scopusName.closest?.('header, .author-profile, .author-details, [data-testid="author-profile"]') || scopusName.parentElement)) ||
      (site === 'campus' && id ? document.querySelector('main header, main .contact-info, main .profile') : null);
    if (site === 'campus' && !root && !id && !page && !owner) return null;
    const structured = owner && jsonLdTypes(owner).includes('person') ? fromJsonAuthor(owner, items) : null;
    const label = textOf(root?.querySelector('#gsc_prf_in, [itemprop="name"], h1, .profile-name, .name, .record-name')) ||
      textOf(document.querySelector('h1, #gsc_prf_in, app-record-name .name'));
    const name = structured?.name || textOf(scopusName) || label;
    if (site === 'scopus' && /^(?:scopus|author (?:details|profile|search)|access denied|sign ?in|log ?in|welcome|作者详情|登录)(?:\b|$)/i.test(name)) return null;
    if (!name || name.length > 160 || isPlaceholderTitle(name)) return null;
    // Never scan a whole page of coauthors, publications or directory listings.
    const data = contactInfo(site === 'scopus' && root?.matches?.('html,body,main') ? scopusName : root);
    if (site === 'orcid') {
      for (const el of document.querySelectorAll('app-record-personal, app-researcher-urls, app-record-keywords, app-record-emails')) {
        const extra = contactInfo(el);
        for (const field of Object.keys(extra)) data[field].push(...extra[field]);
      }
    }
    data.links = data.links.filter((href) => profileId(href) || (webLink(href) && isCampus(new URL(webLink(href)).hostname)));
    data.links.push(location.href);
    data.sources = [location.href];
    data.orcid.push(...getMetaValues('orcid', 'profile:orcid'));
    if (site === 'scopus' && root && !root.matches?.('html,body,main')) {
      for (const node of root.querySelectorAll('[data-testid="author-affiliation"], [data-testid="affiliation"], .affiliation-name')) {
        if (!node.closest(unrelated)) data.affiliations.push(textOf(node));
      }
      for (const node of root.querySelectorAll('[data-testid="subject-area"], .subject-area')) data.subjects.push(textOf(node));
      for (const node of root.querySelectorAll('[data-testid="orcid"], [data-orcid-id]')) data.orcid.push(node.getAttribute('data-orcid-id') || textOf(node));
    }
    if (site === 'scholar' && root) {
      const affiliation = root.querySelector('.gsc_prf_il');
      if (affiliation && !affiliation.id) data.affiliations.push(textOf(affiliation));
      data.subjects = Array.from(root.querySelectorAll('#gsc_prf_int a'), textOf);
    }
    const parts = [person(name, data)];
    if (structured) parts.push(structured);
    if (identityConflict(parts)) return null;
    return combinePeople(parts);
  }

  function profileMatches(profile) {
    const keys = identityKeys(profile);
    if (!keys.length || identityConflict([profile])) return [];
    const { buckets } = authorIndex(records);
    const matches = new Set(keys.flatMap((key) => buckets.get(key) || []).map((ref) => ref.group));
    if (matches.size !== 1) return [];
    const [{ refs }] = matches;
    return identityConflict([profile, ...refs.map((r) => r.author)]) ? [] : refs;
  }

  async function syncAuthorProfile(profile, token) {
    if (token !== navigationToken) return false;
    loadRecords();
    const refs = profileMatches(profile);
    matchedProfile = refs.length ? profile : null;
    if (!refs.length) return false;
    // A current profile is not evidence that an older paper carried that address.
    const personal = { ...profile, affiliations: [], affiliationDetails: [],
      profileAffiliations: unique([...values(profile.affiliations), ...values(profile.affiliationDetails).map((u) => u.raw)]) };
    const edited = [];
    for (const { row, index, author } of refs) {
      const updated = signedAuthor(combinePeople([author, personal]), index, author.isCorrespondingAuthor, author.isCoFirstAuthor);
      if (author.contribution) updated.contribution = author.contribution;
      if (JSON.stringify(author) === JSON.stringify(updated)) continue;
      row.authorDetails = displayAuthors(row).slice();
      row.authorDetails[index] = updated;
      edited.push(row.key);
    }
    if (edited.length) await saveRecords({ edited });
    return edited.length > 0;
  }

  // Bounded text sampling avoids forcing layout with body.innerText on long articles.
  function bodySample(limit) {
    const body = document.body;
    if (!body || !document.createTreeWalker) return (body?.innerText || '').slice(0, limit);
    const walker = document.createTreeWalker(body, 4 /* SHOW_TEXT */);
    let value = '';
    for (let text; value.length < limit && (text = walker.nextNode());) {
      if (!text.parentElement?.matches('script, style, template, noscript')) value += text.data.slice(0, limit - value.length) + ' ';
    }
    return value;
  }

  function extractPaper(emailButtons) {
    if (NON_PAPER_HOST_PATTERN.test(location.hostname) || isVerificationPage(bodySample(500))) return null;
    metaSnapshot = readMeta();
    try { return parseArticle(emailButtons); }
    finally { metaSnapshot = null; }
  }

  function parseArticle(emailButtons) {
    const jsonLdItems = readJsonLd();
    const jsonLd = findArticleJsonLd(jsonLdItems);
    const canonicalUrl = normalizeUrl(
      document.querySelector('link[rel~="canonical"]')?.href ||
      getFirstMeta('og:url') ||
      location.href
    );
    const articleTitle = extractTitle(jsonLd);
    const title = articleTitle || cleanText(document.title);
    if (isPlaceholderTitle(title)) return null;
    const { doi, lookupDoi } = extractDoi(jsonLd, canonicalUrl);
    const embedded = articleState(doi);
    const authorDetails = extractByline(jsonLd, jsonLdItems, embedded, emailButtons);
    const authors = authorDetails.map((a) => a.name);
    const dates = extractDates(jsonLd, embedded.dates);
    const abstract = cleanText(
      getFirstMeta('citation_abstract', 'description', 'og:description') ||
      document.querySelector('[class*="abstract"], [id*="abstract"]')?.textContent
    );
    const hasArticleElement = Boolean(document.querySelector('article, main'));
    const hasCitationTitle = getMetaValues('citation_title').some((value) => !isPlaceholderTitle(value));
    const hasAcademicDate = dateFields.some((key) => dates[key]);
    const paperMarkerPatterns = [
      /\babstract\b/i,
      /\bintroduction\b/i,
      /\bmethods?\b/i,
      /\bresults?\b/i,
      /\bdiscussion\b/i,
      /\breferences\b/i,
      /摘要/,
      /引言/,
      /方法/,
      /结果/,
      /讨论/,
      /参考文献/,
    ];
    const sample = hasCitationTitle || (doi && authors.length) ? '' : bodySample(24000);
    const hasPaperWords = sample && paperMarkerPatterns.filter((pattern) => pattern.test(sample)).length >= 2;
    const pathLooksLikeList = /\/(?:search|results?|category|categories|topic|topics|issue|issues|archive|archives|authors?|collections?)(?:\/|$)/i.test(location.pathname);
    const articleType = jsonLdTypes(jsonLd);
    const isScholarlyJsonLd = articleType.some((type) => /^(?:scholarlyarticle|medicalscholarlyarticle|chapter|bookchapter)$/.test(type));
    const isArticleJsonLd = articleType.includes('article') && !articleType.some((type) => /newsarticle|blogposting|socialmediapost/.test(type));

    const evidence = [];
    if (doi) evidence.push('DOI');
    if (hasCitationTitle) evidence.push('citation_title');
    if (authors.length) evidence.push('author');
    if (abstract) evidence.push('abstract');
    if (hasAcademicDate) evidence.push('dates');
    if (hasArticleElement) evidence.push('article/main');
    if (isScholarlyJsonLd || isArticleJsonLd) evidence.push('JSON-LD article');

    const hasFallbackArticleShape = hasArticleElement && hasPaperWords && (authors.length || hasAcademicDate);
    // DOI paths survive redirects and challenges. Require evidence in the document too.
    const supportedDoi = doi && (authors.length || hasPaperWords || isArticleJsonLd ||
      getFirstMeta('citation_doi', 'prism.doi', 'article:doi', 'citation_journal_title', 'citation_publication_date', 'citation_abstract'));
    const likelyPaper = Boolean(
      (supportedDoi || hasCitationTitle || isScholarlyJsonLd || hasFallbackArticleShape || (isScienceDirectChapter() && authors.length && document.querySelector('h1'))) &&
      (!pathLooksLikeList || doi || isScholarlyJsonLd || hasCitationTitle)
    );

    if (!likelyPaper) return null;

    return {
      title,
      fallbackTitle: !articleTitle,
      authors,
      authorDetails,
      ...publicationInfo(jsonLd, jsonLdItems),
      ...dates,
      doi,
      lookupDoi,
      link: canonicalUrl,
      sourceUrl: normalizeUrl(location.href),
      evidence,
    };
  }

  function makeKey(paper) {
    return paper.doi ? `doi:${paper.doi}` : `url:${paper.link}`;
  }

  function getLocalDay(date = new Date()) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
  }

  async function getTabVisits() {
    // Tampermonkey keeps this object across reloads and origins until the tab closes.
    if (typeof GM_getTab === 'function' && typeof GM_saveTab === 'function') {
      try {
        const tab = await new Promise((resolve) => GM_getTab(resolve));
        const days = tab[TAB_VISITS_KEY] ??= {};
        return { days, save: () => GM_saveTab(tab) };
      } catch {
        // Fall back to the current origin's page session.
      }
    }

    let days = {};
    try {
      const saved = JSON.parse(sessionStorage.getItem(TAB_VISITS_KEY));
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) days = saved;
    } catch {
      // Storage can be blocked. Navigation timing still identifies reloads.
    }
    return { days, save: () => sessionStorage.setItem(TAB_VISITS_KEY, JSON.stringify(days)) };
  }

  function shouldCountVisit(record, previousDay, today) {
    if (!record) return true;
    // History changes in a live document, even after midnight, are not reloads.
    if (seenInDocument.has(record.key)) return false;
    if (previousDay) return previousDay !== today;

    // An upgrade or discarded tab may have no marker. Only apply navigation
    // timing to the initial document, not to a later SPA route.
    const type = globalThis.performance?.getEntriesByType?.('navigation')?.[0]?.type;
    if (navigationToken !== 0 || (!document.wasDiscarded && type !== 'reload' && type !== 'back_forward')) return true;
    const last = new Date(record.lastSeenAt || record.firstSeenAt);
    return Number.isFinite(last.getTime()) && getLocalDay(last) !== today;
  }

  function readRecords() {
    const stored = typeof GM_getValue === 'function' ? GM_getValue(STORAGE_KEY, [])
      : JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) throw new Error('Paper Trail: invalid history');
    return stored;
  }

  // Keep the original array and its live listener. A tiny revision lets focus and
  // pageshow catch up on a missed signal without copying megabytes on every check.
  function historyRevision() {
    if (typeof GM_getValue !== 'function') return;
    try {
      const value = GM_getValue(REVISION_KEY, null);
      if (value === null || typeof value === 'string') return value;
    } catch { /* Legacy stores always use the full read path. */ }
  }

  function loadRecords() {
    const revision = historyRevision();
    if (revision && revision === loadedRevision) return;
    const next = readRecords();
    syncRecords(next, Boolean(revision && loadedRevision));
    loadedRevision = revision || '';
  }

  // A notification is not a page visit. Never write a snapshot back here.
  function syncRecords(next, changed = false) {
    if (!Array.isArray(next) || next === records) return;
    if (!changed && records.length === next.length && records.every((record, i) =>
      record === next[i] || (record.key === next[i]?.key && JSON.stringify(record) === JSON.stringify(next[i])))) return;
    dataGeneration++;
    historyQueries.clear();
    records = next;
    if (currentPaper) {
      const latest = findRecordForPaper(currentPaper);
      if (!latest && trackedRecord) {
        removedInDocument.add(trackedRecord.key);
        for (const link of values(trackedRecord.sourceUrls)) removedInDocument.add(link);
      }
      trackedRecord = latest || null;
      if (!trackedRecord) resetZotero();
      else if (currentPaper.doi !== trackedRecord.doi) {
        currentPaper.doi = trackedRecord.doi;
        currentPaper.lookupDoi = undefined;
        refreshZotero();
      }
    }
    widget?.refreshIfOpen();
  }

  function catchUp() {
    try { loadRecords(); }
    catch { widget?.showToast(text.storageError); }
  }

  function refreshVisiblePage() {
    if (document.hidden || document.prerendering || (!routeActive && !libraryMode)) return;
    // Storage events and publisher DOM updates are independent. Read both on return.
    catchUp();
    scheduleDav(1500);
    refreshZotero(false, libraryMode);
    if (!libraryMode) {
      widget?.autoOpen?.();
      scheduleTrack(0);
    }
  }

  function listenForHistory() {
    if (listening) return;
    listening = true;
    if (!libraryMode) document.addEventListener('click', followAuthorControl, true);
    if (typeof GM_addValueChangeListener === 'function') {
      try {
        GM_addValueChangeListener(STORAGE_KEY, (_key, _old, next, remote) => {
          if (remote === false) return;
          loadedRevision = ''; // A concurrent writer may not have published its marker yet.
          if (Array.isArray(next)) syncRecords(next, true);
          else catchUp();
        });
      } catch { /* Activation still re-reads the shared history. */ }
    } else if (typeof GM_getValue !== 'function') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) catchUp();
      });
    }
    let settled;
    const activate = (event) => {
      if (event?.persisted || event?.type === 'resume') pageDirty = true;
      clearTimeout(settled);
      if (document.hidden) {
        if (zoteroCheck?.probe?.pending) cancelZoteroProbe(zoteroCheck);
        if (zoteroCheck?.pending) resetZotero();
        return;
      }
      refreshVisiblePage();
      if (libraryMode || !routeActive || (pageObserver && !pageDirty && trackedRecord)) return;
      const token = navigationToken;
      // A restored page can become visible before its storage or article is ready.
      settled = setTimeout(() => { if (token === navigationToken) refreshVisiblePage(); }, 550);
    };
    document.addEventListener('visibilitychange', activate);
    document.addEventListener('resume', activate);
    window.addEventListener('pageshow', activate);
    window.addEventListener('focus', activate);
  }

  const byLatestVisit = (a, b) => Date.parse(b.lastSeenAt) - Date.parse(a.lastSeenAt) || a.key.localeCompare(b.key, 'en');

  async function saveRecords(change) {
    dataGeneration++;
    historyQueries.clear();
    records.sort(byLatestVisit);
    if (records.length > MAX_RECORDS) records = records.slice(0, MAX_RECORDS);
    if (typeof GM_setValue === 'function') {
      loadedRevision = '';
      await GM_setValue(STORAGE_KEY, records);
      if (historyRevision() !== undefined) {
        const revision = `${Date.now()}:${Math.random()}`;
        try {
          await GM_setValue(REVISION_KEY, revision);
          loadedRevision = revision;
        } catch { /* The array write succeeded; retain the listener and full-read fallback. */ }
      }
      markDavChange(change);
    } else {
      // Never write collected profile details to storage readable by the host site.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records.map(({ authorDetails, ...paper }) => paper)));
    }
  }

  async function recordPaper(paper, { token = navigationToken, enrich = false } = {}) {
    const visits = await getTabVisits();
    // Another tab may have updated the shared list since this page loaded.
    if (token !== navigationToken) return { record: null, counted: false };
    loadRecords();
    const instant = new Date();
    const now = instant.toISOString();
    const today = getLocalDay(instant);
    const key = makeKey(paper);
    let record = findRecordForPaper(paper);
    if (enrich && !record) return { record: null, counted: false };
    const original = record && JSON.stringify(record);
    if (removedInDocument.has(key) || removedInDocument.has(paper.link)) return { record: null, counted: false };
    // A late DOI may already exist on another site. Consume only this tab's
    // provisional URL row; the discovery itself is not an additional visit.
    const provisional = enrich && paper.doi && record?.key === key && !trackedRecord?.doi &&
      trackedRecord?.key === `url:${paper.link}` && records.find((item) => item.key === trackedRecord.key);
    if (provisional) {
      const combined = mergePaperRecords(record, provisional);
      records = records.filter((row) => row !== provisional);
      records[records.indexOf(record)] = combined;
      record = combined;
    }
    const previousDay = [visits.days[key], record?.key && visits.days[record.key], provisional && visits.days[provisional.key]]
      .filter(Boolean)
      .sort()
      .pop() || '';
    const counted = !enrich && shouldCountVisit(record, previousDay, today);

    if (!record) {
      record = {
        key,
        title: paper.title,
        authors: paper.authors,
        authorDetails: displayAuthors(paper).map((p, i) => signedAuthor(p, i)),
        journal: paper.journal || '',
        publisher: paper.publisher || '',
        ...venueUpdates({}, paper),
        ...Object.fromEntries(dateFields.map((key) => [key, paper[key] || ''])),
        doi: paper.doi,
        link: paper.doi || paper.link,
        sourceUrls: unique([paper.sourceUrl, paper.link]),
        firstSeenAt: now,
        lastSeenAt: now,
        openTimes: [now],
        visitCount: 1,
        evidence: paper.evidence,
      };
      records.unshift(record);
    } else {
      record.key = paper.doi ? `doi:${paper.doi}` : record.key;
      Object.assign(record, metadataUpdates(record, paper));
      record.authorDetails = mergeByline(record, paper);
      record.authors = record.authorDetails.map((p) => p.name);
      record.doi = record.doi || paper.doi;
      record.link = record.doi || record.link || paper.link;
      record.sourceUrls = unique([...(record.sourceUrls || []), paper.sourceUrl, paper.link]);
      record.evidence = unique([...(record.evidence || []), ...(paper.evidence || [])]);
      if (counted) {
        record.openTimes = [...(record.openTimes || unique([record.firstSeenAt, record.lastSeenAt])), now];
        record.lastSeenAt = now;
        record.visitCount = Number(record.visitCount || 0) + 1;
      }
    }

    if (provisional || original !== JSON.stringify(record)) await saveRecords({ edited: [record.key] });
    seenInDocument.add(record.key);
    const visitDay = counted ? today : previousDay || today;
    if (visits.days[record.key] !== visitDay) {
      visits.days[record.key] = visitDay;
      try {
        await visits.save();
      } catch {
        // The paper was saved; keep same-document deduplication without storage.
      }
    }
    return { record, counted };
  }

  const LANGUAGE_KEY = 'paperTrail.language';
  const THEME_KEY = 'paperTrail.appearance';
  const LOGOS_KEY = 'paperTrail.onlineLogos';
  const ZOTERO_KEY = 'paperTrail.zoteroScope';
  const AUTO_OPEN_KEY = 'paperTrail.autoOpen';
  const DAV_KEY = 'paperTrail.webdav.connection';
  const DAV_META = 'paperTrail.webdav.changes';
  const DAV_STATUS = 'paperTrail.webdav.status';
  const davPreferences = new Map([
    [LANGUAGE_KEY, ['auto', 'en', 'zh']], [THEME_KEY, ['auto', 'light', 'dark']], [AUTO_OPEN_KEY, [true, false]],
  ]);
  const CREST_CACHE = 'paperTrail.institutionIcons.v1';
  const crestRequests = new Map();
  const messages = {
    en: {
      open: 'View saved papers', heading: 'Saved papers', close: 'Close', language: 'Language', auto: 'Follow browser',
      appearance: 'Appearance', light: 'Light', dark: 'Dark', onlineIcons: 'Online school icons', enabled: 'On', disabled: 'Off',
      zoteroScope: 'Zotero lookup', zoteroPersonal: 'My Library', zoteroGroups: 'My Library and groups', zoteroOff: 'Off',
      zoteroOpen: 'Saved in Zotero · Open item', zoteroRefresh: 'Check now',
      quickZotero: 'Shift+click or Shift+Enter to open the matched Zotero item.',
      zoteroTest: 'Test connection', zoteroChecked: 'Last checked',
      zoteroStates: { idle: 'Zotero not checked', checking: 'Checking Zotero…', connected: 'Zotero connected',
        unavailable: 'Zotero not connected', denied: 'Zotero access denied', off: 'Zotero lookup off', unsupported: 'Zotero unavailable' },
      zoteroHelp: { idle: 'Test the local API without searching your library.', checking: 'Contacting Zotero on this computer…',
        connected: 'Local API available. This connection check does not search your library.',
        matched: 'Current paper: saved in Zotero. Use the red Z to open it.', missing: 'Current paper: no exact match in the selected libraries.',
        incomplete: 'Current paper: lookup incomplete. Try again.', off: 'Choose a library to enable read-only checks.',
        denied: 'Check “Allow other applications on this computer to communicate with Zotero” in Zotero → Settings → Advanced → Miscellaneous, then retry.',
        unavailable: 'Start Zotero Desktop and allow Tampermonkey to connect to 127.0.0.1, then retry.',
        unsupported: 'Use Tampermonkey with the script’s local request permission enabled.' },
      settings: 'Settings', iconPrivacy: 'Look up school names with ROR and website icons with Google. Cached results stay available when off.',
      davTitle: 'WebDAV sync', davServer: 'WebDAV folder URL', davAccount: 'Username', davPassword: 'App password',
      davSave: 'Enable and sync', davSync: 'Sync now', davDisconnect: 'Disconnect', davOpenLibrary: 'Manage in Library',
      davHelp: 'Sync history, language, appearance and automatic opening. Use the same private HTTPS folder on each device. The JSON file may include author contacts and private URLs. Credentials stay in Tampermonkey storage on this device.',
      davConfirm: 'Merge with this folder? The file is not encrypted at rest by Paper Trail. Deletions and clearing history will sync across devices.',
      davRemove: 'Disconnect this device and forget its credentials? Both local and remote history will remain.',
      davDelete: 'This deletion also applies to the other devices using this folder.',
      davOff: 'Off', davConnected: 'Waiting to sync', davSyncing: 'Syncing…', davSynced: 'Last synced', davPending: 'Changes pending',
      davErrors: {
        network: 'Connection failed. Check your network and allow your WebDAV host in Tampermonkey. Local changes are kept.',
        access: 'Access denied. Check permissions or reconnect with a valid app password.',
        address: 'Use an existing HTTPS folder, without a query, redirect or filename.', credentials: 'Enter your username and app password.',
        invalid: 'Invalid sync file. Check the folder and restore a valid copy.', unsafe: 'No strong ETag. This server cannot safely update the file.',
        conflict: 'Changes arrived during sync. Please retry.', missing: 'Remote file missing. Restore it or reconnect to start again.',
        size: 'File too large or server quota exceeded.', local: 'Check local history and Tampermonkey storage.', cancelled: 'Sync stopped.',
      },
      maximize: 'Open library in a new tab', library: 'Library', explore: 'Browse by', local: 'Stored locally',
      panes: { papers: 'All papers', revisited: 'Opened again', author: 'Scholars', institution: 'Institutions', location: 'Locations', journal: 'Journals', publisher: 'Publishers', settings: 'Settings' },
      searchPapers: 'Search title, author, journal or DOI', searchIndex: 'Search this list', noMatch: 'No matches. Try a different search.',
      byPapers: 'Most papers', byName: 'Name A–Z', byVisit: 'Recently opened', columnPapers: 'Papers', noEntries: 'No entries in this view yet.',
      order: 'Order', places: { city: 'Cities', region: 'States and regions', country: 'Countries' },
      autoOpen: 'Open automatically', autoOpenHelp: 'Show the panel when a paper is detected. Closing it keeps it closed on this page.',
      moveIcon: 'Drag or use arrow keys to move. Home resets the position.',
      resize: 'Resize panel', resizeHint: 'Drag or use arrow keys to resize. Double-click or press Home to reset.',
      preferenceError: 'Could not save the setting.',
      excel: 'Export Excel', csv: 'Export CSV', json: 'Export JSON', clear: 'Clear history', delete: 'Delete paper', back: 'All papers',
      exporting: 'Exporting…', exportFailed: 'Could not create the workbook. Export JSON instead.',
      excelLimit: 'Excel size limit reached. Export JSON to keep all details.',
      sheets: { papers: 'Papers', authors: 'Authors', units: 'Institutions', visits: 'Visits', paperId: 'Paper ID',
        position: 'Author order', unitNo: 'Institution no.', visitNo: 'Visit no.', instant: 'Opened (ISO)', local: 'Opened (local)',
        department: 'Department / group', city: 'City', region: 'State / region', code: 'Country code', postal: 'Postal code',
        original: 'Original affiliations', raw: 'Address as recorded', urls: 'Source URLs', journalUrl: 'Journal URL', publisherUrl: 'Publisher URL',
        first: 'Is first author', shared: 'Is co-first author', corresponding: 'Is corresponding author',
        yes: 'Yes', no: 'No' },
      sort: 'Sort by', group: 'Group by', none: 'No grouping', recent: 'Last opened', count: 'Open count',
      processing: 'Time to acceptance', duration: 'Received to accepted', timeline: 'Publication timeline',
      days: (n) => n === 1 ? '1 day' : `${n} days`, earlier: 'Earlier', knownVisits: (n) => n === 1 ? '1 timestamp available' : `${n} timestamps available`,
      journal: 'Journal', year: 'Publication year', publisher: 'Publisher', author: 'Author',
      current: 'Current paper', role: 'Role', allRoles: 'All roles', first: 'First', corresponding: 'Corresponding',
      coFirst: 'Co-first author', coCorresponding: 'Co-corresponding author', firstAuthor: 'First author', correspondingAuthor: 'Corresponding author',
      previous: 'Back', website: 'Website', noSaved: 'No papers left in this view.',
      both: 'First & corresponding', noResults: 'No papers match this role.',
      asc: 'Ascending', desc: 'Descending', unknown: 'Unspecified', more: 'Show more',
      confirmClear: 'Delete all papers and their author details? This cannot be undone.', confirmDelete: 'Delete this paper from your history?',
      empty: 'No papers yet. Open an article page to save it here.', untitled: 'Untitled paper', noAuthors: 'Authors unavailable',
      received: 'Received', accepted: 'Accepted', published: 'Published', firstOpened: 'First opened', lastOpened: 'Last opened',
      visits: (n) => n === 1 ? 'Opened once' : `Opened ${n} times`, paperCount: (n) => n === 1 ? '1 paper' : `${n} papers`,
      saved: 'Saved: ', languageError: 'Could not save your language preference.', storageError: 'Could not update history. Check storage and retry.',
      aliases: 'Also listed as', affiliations: 'Affiliations', roles: 'Position', subjects: 'Research topics',
      addressEvidence: (n) => `As published · ${n === 1 ? '1 paper' : n + ' papers'}`, profileAffiliations: 'Listed on profile',
      contribution: 'Contribution to this paper',
      institution: 'Institution', location: 'Location', institutions: 'Institutions', locations: 'Locations',
      campus: 'Location', scholars: 'Scholars in your history', official: 'Official website', siteMissing: 'Not available', country: 'Country',
      emails: 'Email', links: 'Links', sources: 'Profile sources',
      profileMatched: 'Author matched: ', profileUpdated: 'Author updated: ',
      noProfile: 'No unique identifier. Only this byline is shown; names alone are not matched.',
      revised: 'Revised', availableOnline: 'Available online', versionOfRecord: 'Version of record',
      columns: ['Title', 'Authors', 'Received', 'Accepted', 'Published', 'DOI or URL', 'First opened', 'Last opened', 'Opens', 'Journal', 'Publisher', 'Open times', 'Revised', 'Available online', 'Version of record', 'First authors', 'Corresponding authors', 'Received to accepted (days)'],
    },
    zh: {
      open: '查看已记录论文', heading: '已记录论文', close: '关闭', language: '语言', auto: '跟随浏览器',
      appearance: '外观', light: '浅色', dark: '深色', onlineIcons: '在线校徽', enabled: '开启', disabled: '关闭',
      settings: '设置', iconPrivacy: '向 ROR 查询学校名，向 Google 查询官网图标。关闭后仍可使用已有缓存。',
      davTitle: 'WebDAV 同步', davServer: 'WebDAV 文件夹地址', davAccount: '用户名', davPassword: '应用密码',
      davSave: '启用并同步', davSync: '立即同步', davDisconnect: '断开连接', davOpenLibrary: '在论文库管理',
      davHelp: '同步阅读历史、语言、外观和自动展开。请在各设备填入同一私有 HTTPS 文件夹。JSON 文件可能包含作者联系方式和私人网址。凭据仅保存在本机 Tampermonkey 脚本存储中。',
      davConfirm: '确认与此文件夹合并？同步文件本身未加密。删除论文和清空记录也会同步到其他设备。',
      davRemove: '断开本机连接并移除凭据？本机和远端的阅读记录都会保留。',
      davDelete: '此删除操作还会同步到使用同一文件夹的其他设备。',
      davOff: '未开启', davConnected: '等待同步', davSyncing: '正在同步…', davSynced: '上次同步', davPending: '有修改待同步',
      davErrors: {
        network: '连接失败，已保留本地修改。请检查网络并在 Tampermonkey 中放行 WebDAV 主机。',
        access: '访问被拒绝。请检查权限，或断开后使用正确的应用密码重新连接。',
        address: '请输入已存在的 HTTPS 文件夹地址，不含查询参数、重定向或文件名。', credentials: '请输入用户名和应用密码。',
        invalid: '同步文件格式错误，请核对目录并恢复有效备份。', unsafe: '服务器未提供强 ETag，无法安全更新文件。',
        conflict: '同步时检测到其他修改，请重试。', missing: '远端文件已丢失。请先恢复文件，或断开后重新连接。',
        size: '文件过大或服务器空间不足。', local: '请检查本地历史与脚本存储。', cancelled: '同步已中止。',
      },
      zoteroScope: 'Zotero 核对', zoteroPersonal: '个人库', zoteroGroups: '个人库和群组库', zoteroOff: '关闭',
      zoteroOpen: '已存入 Zotero · 打开对应条目', zoteroRefresh: '立即核对',
      quickZotero: '按住 Shift 单击或按 Shift+Enter 打开匹配的 Zotero 条目。',
      zoteroTest: '检测连接', zoteroChecked: '上次检测',
      zoteroStates: { idle: 'Zotero 待检测', checking: '正在检测 Zotero…', connected: 'Zotero 已连接',
        unavailable: 'Zotero 未连接', denied: 'Zotero 访问受限', off: 'Zotero 核对已关闭', unsupported: 'Zotero 不可用' },
      zoteroHelp: { idle: '可单独检测本地 API，无需查询文献。', checking: '正在连接本机 Zotero…',
        connected: '本地 API 可用。本次连接检测未检索文献。',
        matched: '当前论文：已存入 Zotero，点击红色 Z 打开。', missing: '当前论文：所选文献库中未找到精确匹配。',
        incomplete: '当前论文：核对未完成，请重试。', off: '选择文献库后即可启用只读核对。',
        denied: '请在 Zotero 的“设置 → 高级 → 杂项”检查本地 API 选项“允许此计算机上的其他应用程序与 Zotero 通讯”，然后重试。',
        unavailable: '请启动 Zotero 桌面端，并允许 Tampermonkey 连接 127.0.0.1，然后重试。',
        unsupported: '请使用 Tampermonkey，并允许脚本发起本机请求。' },
      byPapers: '论文数从多到少', byName: '名称顺序', byVisit: '最近打开优先', columnPapers: '论文数', noEntries: '这个分类还没有记录。',
      order: '顺序', places: { city: '城市', region: '省州与地区', country: '国家' },
      autoOpen: '自动展开', autoOpenHelp: '识别到论文后自动显示面板。手动关闭后，本页不再自动展开。',
      moveIcon: '拖动或按方向键移动，按 Home 复位。',
      resize: '调整面板大小', resizeHint: '拖动或按方向键调整大小，双击或按 Home 复位。',
      maximize: '在新标签页打开论文库', library: '论文库', explore: '浏览', local: '保存在本机',
      panes: { papers: '全部论文', revisited: '多次打开', author: '学者', institution: '单位', location: '地点', journal: '期刊', publisher: '出版社', settings: '设置' },
      searchPapers: '搜索题名、作者、期刊或 DOI', searchIndex: '搜索当前列表', noMatch: '没有匹配的记录，试试其他关键词。',
      preferenceError: '设置保存失败。',
      excel: '导出 Excel', csv: '导出 CSV', json: '导出 JSON', clear: '清空记录', delete: '删除论文', back: '全部论文',
      exporting: '正在导出…', exportFailed: '无法生成工作簿，请改用 JSON 导出。',
      excelLimit: '数据超出 Excel 容量限制，请导出 JSON 保留完整信息。',
      sheets: { papers: '论文', authors: '作者', units: '单位', visits: '访问记录', paperId: '论文编号',
        position: '作者序号', unitNo: '单位序号', visitNo: '访问序号', instant: '打开时间（ISO）', local: '打开时间（本地）',
        department: '院系或研究组', city: '城市', region: '省州或地区', code: '国家代码', postal: '邮编',
        original: '原始单位信息', raw: '原始地址', urls: '来源网址', journalUrl: '期刊网址', publisherUrl: '出版社网址',
        first: '是否第一作者', shared: '是否共同第一作者', corresponding: '是否通讯作者',
        yes: '是', no: '否' },
      sort: '排序', group: '分组', none: '不分组', recent: '打开时间', count: '打开次数',
      processing: '收稿到接受', duration: '收稿到接受', timeline: '发表时间线',
      days: (n) => `${n} 天`, earlier: '较早打开', knownVisits: (n) => `仅保存了 ${n} 个时间点`,
      journal: '期刊', year: '发布年份', publisher: '出版社', author: '作者',
      current: '当前论文', role: '署名', allRoles: '全部角色', first: '第一作者', corresponding: '通讯作者',
      coFirst: '共同第一作者', coCorresponding: '共同通讯作者', firstAuthor: '第一作者', correspondingAuthor: '通讯作者',
      previous: '返回', website: '网站', noSaved: '此页已没有记录。',
      both: '一作兼通讯', noResults: '没有符合该署名角色的论文。',
      asc: '升序', desc: '降序', unknown: '未提供', more: '显示更多',
      confirmClear: '确定清空全部论文和关联作者资料吗？此操作无法撤销。', confirmDelete: '确定从历史中删除这篇论文吗？',
      empty: '还没有记录。打开论文页面后，论文会自动出现在这里。', untitled: '无标题论文', noAuthors: '作者未识别',
      received: '收稿', accepted: '接受', published: '发布', firstOpened: '首次打开', lastOpened: '最近打开',
      visits: (n) => `打开 ${n} 次`, paperCount: (n) => `${n} 篇论文`,
      saved: '已记录：', languageError: '无法保存语言偏好。', storageError: '无法更新历史记录，请检查存储后重试。',
      aliases: '其他署名', affiliations: '单位', roles: '职务', subjects: '研究方向',
      addressEvidence: (n) => `署名原文 · ${n} 篇论文`, profileAffiliations: '个人主页所列单位',
      contribution: '本文贡献',
      institution: '单位', location: '地点', institutions: '当地单位', locations: '所在地',
      campus: '所在地', scholars: '已记录学者', official: '官网', siteMissing: '暂无可靠网址', country: '国家',
      emails: '邮箱', links: '相关链接', sources: '资料来源',
      profileMatched: '已匹配作者：', profileUpdated: '已更新作者资料：',
      noProfile: '暂无唯一标识，仅显示本次署名，不按姓名合并。',
      revised: '修回', availableOnline: '在线发表', versionOfRecord: '正式版本',
      columns: ['标题', '作者', '收到稿件日期', '接受日期', '发布日期', 'DOI或网页链接', '首次打开', '最近打开', '打开次数', '期刊', '出版社', '打开时间记录', '修回日期', '在线发表日期', '正式版本日期', '第一作者', '通讯作者', '收稿到接受天数'],
    },
  };
  function resolveLanguage(choice, locale = globalThis.navigator?.language || globalThis.navigator?.languages?.[0]) {
    if (choice === 'en' || choice === 'zh') return choice;
    return /^zh(?:[-_]|$)/i.test(locale || '') ? 'zh' : 'en';
  }

  function readLanguage() {
    try {
      const value = typeof GM_getValue === 'function'
        ? GM_getValue(LANGUAGE_KEY, 'auto') : localStorage.getItem(LANGUAGE_KEY);
      return value === 'zh' || value === 'en' ? value : 'auto';
    } catch {
      return 'auto';
    }
  }

  function saveLanguage(choice) {
    if (typeof GM_setValue === 'function') GM_setValue(LANGUAGE_KEY, choice);
    else localStorage.setItem(LANGUAGE_KEY, choice);
  }

  function readAutoOpen() {
    try {
      const value = typeof GM_getValue === 'function' ? GM_getValue(AUTO_OPEN_KEY, true) : localStorage.getItem(AUTO_OPEN_KEY);
      return value !== false && value !== 'false';
    } catch { return true; }
  }

  function readTheme() {
    try {
      const mode = typeof GM_getValue === 'function' ? GM_getValue(THEME_KEY, 'auto') : localStorage.getItem(THEME_KEY);
      if (mode === 'dark' || mode === 'light') return mode;
    } catch { /* No persisted preference. */ }
    return 'auto';
  }

  function resolveTheme(mode, browserDark) {
    return mode === 'auto' ? (browserDark ? 'dark' : 'light') : mode;
  }

  // Read only the current paper. No library snapshots, item keys or credentials in history.
  const zoteroAPI = 'http://127.0.0.1:23119/api/';
  function zoteroScope() {
    try {
      const value = GM_getValue(ZOTERO_KEY, 'personal');
      return value === 'personal' || value === 'groups' ? value : 'off';
    } catch { return 'off'; }
  }

  // Keep historical keys stable, but require the entire identifier for Zotero.
  // In particular, a closing parenthesis can be part of the DOI suffix.
  function zoteroDoi(value) {
    if (typeof value !== 'string') return '';
    let doi = value.trim().replace(/^doi:\s*/i, '');
    if (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(doi)) {
      try { doi = decodeURIComponent(new URL(doi).pathname.slice(1)); }
      catch { return ''; }
    }
    return /^10\.\d{4,9}\/[-._;()/:+a-z0-9]+$/i.test(doi) ? doi.toLowerCase() : '';
  }

  function zoteroURL(value) {
    if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || !webLink(value)) return '';
    const url = new URL(normalizeUrl(value));
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:via|session(?:id)?|access_token|token|signature|expires|x-amz-.*)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    if (url.pathname === '/' && !url.search) return '';
    return url.host + (url.pathname.replace(/\/$/, '') || '/') + url.search;
  }

  function zoteroTarget(paper) {
    const doi = paper.lookupDoi ?? zoteroDoi(paper.doi);
    const urls = unique([paper.link, paper.sourceUrl].map(zoteroURL));
    // Query just the host/path, never query strings, fragments, titles or author details.
    const paths = urls.map((url) => url.split('?')[0]).filter((path) => path.includes('/') && path.length <= 500);
    return { doi, urls, queries: unique([doi, ...paths]) };
  }

  function zoteroMatch(items, target, groupID = '', best = { score: 0, href: '' }) {
    if (groupID && !/^[1-9]\d*$/.test(groupID)) return best;
    for (const item of items) {
      const data = item?.data;
      if (!data?.itemType || data.deleted || item.deleted || data.parentItem ||
          ['attachment', 'annotation', 'note'].includes(data.itemType)) continue;
      if (item.library?.type && item.library.type !== (groupID ? 'group' : 'user')) continue;
      if (groupID && item.library?.id && String(item.library.id) !== groupID) continue;
      const key = item.key || data.key;
      if (typeof key !== 'string' || !/^[A-Z0-9]{8}$/.test(key) || (data.key && data.key !== key)) continue;
      const identifier = data.DOI || data.extra?.match?.(/^DOI:[ \t]*(.+)$/im)?.[1] ||
        (/^https?:\/\/(?:dx\.)?doi\.org\//i.test(data.url) ? data.url : '');
      const doi = zoteroDoi(identifier);
      if (identifier && target.doi && doi !== target.doi) continue;
      const sameURL = target.urls.includes(zoteroURL(data.url));
      const score = (doi && target.doi === doi ? 2 : 0) + Number(sameURL);
      // Results are sorted newest first. For duplicates prefer DOI + URL, then DOI, then URL.
      if (score <= best.score) continue;
      best = { score, href: `zotero://select/${groupID ? 'groups/' + groupID : 'library'}/items/${key}` };
    }
    return best;
  }

  function zoteroGet(check, path) {
    return new Promise((resolve, reject) => {
      const remaining = check.deadline - Date.now();
      if (remaining <= 0 || check.cancelled) return reject(new Error('unavailable'));
      let handle, done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        check.abort = null;
        if (error) reject(new Error(error));
        else resolve(value);
      };
      const abort = () => { finish('unavailable'); handle?.abort?.(); };
      const timer = setTimeout(abort, Math.min(3500, remaining));
      check.abort = abort;
      const fail = () => finish('unavailable');
      try {
        handle = GM_xmlhttpRequest({
          method: 'GET', url: zoteroAPI + path, responseType: 'json', anonymous: true, redirect: 'error', nocache: true,
          headers: { 'Zotero-API-Version': '3', 'Zotero-Allowed-Request': 'true', Accept: 'application/json' },
          onerror: fail, onabort: fail, ontimeout: fail,
          onload(result) {
            if (result.finalUrl && result.finalUrl !== zoteroAPI + path) return fail();
            if (result.status === 403) return finish('denied');
            if (result.status !== 200) return fail();
            // Some GM adapters return the JSON payload as text even with responseType: 'json'.
            let rows;
            try {
              rows = result.response ?? result.responseText;
              if (typeof rows === 'string') rows = JSON.parse(rows);
            } catch { return fail(); }
            if (!Array.isArray(rows)) return fail();
            const total = Number(result.responseHeaders?.match(/^Total-Results:\s*(\d+)/im)?.[1]);
            finish(null, { rows, total });
          },
        });
      } catch { fail(); }
    });
  }

  async function findZoteroItem(check, target, scope) {
    const lookup = async (group = '') => {
      const library = group ? `groups/${group}` : 'users/0';
      for (const query of target.queries) {
        const base = `${library}/items/top?format=json&include=data&qmode=fields&q=${encodeURIComponent(query)}&sort=dateModified&direction=desc&limit=50`;
        let best;
        for (let start = 0; ; start += 50) {
          const { rows, total } = await zoteroGet(check, `${base}&start=${start}`);
          best = zoteroMatch(rows, target, group, best);
          if (best.score === (target.doi ? 3 : 1)) return best.href;
          if (rows.length < 50 || start + rows.length >= total || start >= 100) {
            if (best.href) return best.href;
            if (start + rows.length < total || (rows.length === 50 && !Number.isFinite(total))) throw new Error('incomplete');
            break;
          }
        }
      }
      return '';
    };
    const personal = await lookup();
    if (personal || scope !== 'groups') return personal;
    const { rows, total } = await zoteroGet(check, 'users/0/groups?limit=100');
    for (const group of rows) {
      const id = String(group?.id ?? group?.data?.id ?? '');
      if (!/^[1-9]\d*$/.test(id)) continue;
      const href = await lookup(id);
      if (href) return href;
    }
    if (total > rows.length) throw new Error('incomplete');
    return '';
  }

  function cancelZoteroProbe(check) {
    const probe = check.probe;
    if (!probe) return;
    delete check.probe;
    probe.abort?.();
  }

  function resetZotero() {
    if (!zoteroCheck) return;
    zoteroCheck.cancelled = true;
    cancelZoteroProbe(zoteroCheck);
    zoteroCheck.abort?.();
    zoteroCheck = null;
    widget?.syncZotero?.();
  }

  // A successful search proves connectivity, even when no item matched. Only a
  // visible library or settings view may request a separate metadata-only probe.
  function zoteroConnection(scope) {
    if (typeof GM_xmlhttpRequest !== 'function' || typeof GM_getValue !== 'function') return 'unsupported';
    if (scope === 'off') return 'off';
    const status = zoteroCheck?.probe?.status || zoteroCheck?.status || 'idle';
    return ['matched', 'missing', 'incomplete'].includes(status) ? 'connected' : status;
  }

  async function probeZotero(check) {
    const { rows } = await zoteroGet(check, 'itemTypes');
    if (!rows.some((type) => type?.itemType === 'journalArticle')) throw new Error('unavailable');
    return '';
  }

  // A manual connection test has its own timeout and never changes the last
  // paper match, search cache or selected Zotero item.
  function testZoteroConnection() {
    const check = zoteroCheck;
    if (!routeActive || libraryMode || document.hidden || document.prerendering || zoteroScope() === 'off' ||
        !check?.recordKey || check.recordKey !== trackedRecord?.key || check.pending) return;
    if (check.probe?.pending) return check.probe.pending;
    const probe = { deadline: Date.now() + 3500, status: 'checking' };
    check.probe = probe;
    probe.pending = probeZotero(probe).then(() => 'connected', (e) => e.message === 'denied' ? 'denied' : 'unavailable')
      .then((status) => {
        if (check !== zoteroCheck || check.probe !== probe) return;
        probe.status = status;
        probe.checkedAt = Date.now();
        probe.pending = null;
        widget?.syncZotero?.();
      });
    widget?.syncZotero?.();
    return probe.pending;
  }

  function refreshZotero(force = false, allowProbe = false) {
    if ((!routeActive && !libraryMode) || document.hidden || document.prerendering || typeof GM_xmlhttpRequest !== 'function') return;
    const scope = zoteroScope();
    if (scope === 'off') return resetZotero();
    const target = !libraryMode && trackedRecord && currentPaper ? zoteroTarget(currentPaper) : null;
    const lookup = Boolean(target?.queries.length);
    if (!lookup && !allowProbe) {
      if (zoteroCheck?.recordKey) resetZotero();
      return;
    }
    const token = navigationToken;
    const id = JSON.stringify([token, scope, lookup ? trackedRecord.key : null, target?.doi, target?.urls]);
    const previous = zoteroCheck;
    if (previous?.id === id) {
      if (previous.pending) return previous.pending;
      if (!force && Date.now() < previous.expires) return;
      cancelZoteroProbe(previous);
    } else resetZotero();
    const check = { id, recordKey: lookup ? trackedRecord.key : null, deadline: Date.now() + 7000, status: 'checking', href: previous?.id === id ? previous.href : '' };
    zoteroCheck = check;
    widget?.syncZotero?.();
    const request = lookup ? findZoteroItem(check, target, scope) : probeZotero(check);
    check.pending = request.then((href) => {
      check.href = href;
      check.status = !lookup ? 'connected' : href ? 'matched' : 'missing';
    }).catch((error) => {
      check.href = '';
      check.status = ['denied', 'incomplete'].includes(error.message) ? error.message : 'unavailable';
    }).finally(() => {
      if (zoteroCheck !== check || token !== navigationToken || check.cancelled) return;
      check.pending = null;
      check.checkedAt = Date.now();
      check.expires = check.checkedAt + (check.status === 'missing' ? 2000 : check.href || check.status === 'connected' ? 10000 : 15000);
      widget?.syncZotero?.();
    });
    return check.pending;
  }

  function onlineLogos() {
    try { return typeof GM_getValue === 'function' && GM_getValue(LOGOS_KEY, true) !== false; }
    catch { return false; }
  }

  // Query only an institutional name, never an address, paper URL, or byline.
  function lookupName(unit) {
    const known = schoolNames(unit?.name, unitCountry(unit));
    if (known) return known.en; // Curated names can include campus punctuation, never a raw address.
    const name = cleanText(unit?.name);
    if (name.length < 3 || name.length > 120 || !/^[\p{L}\p{M} .’'&()\-]+$/u.test(name) || /(?:www\.|\.edu\b|\.com\b|https?|\b(?:department|faculty|division|street|road)\b|邮编|学院路)/i.test(name)) return '';
    return university.test(name) || /\b(?:college|universidad|hochschule)\b|学院/i.test(name) ? name : '';
  }

  function institutionDomain(payload, name, country, labels = {}, details = {}) {
    // ROR uses HK for these institutions, also when a byline ends in Hong Kong, China.
    const registryCountry = country === 'CN' && ['Hong Kong Polytechnic University', 'University of Hong Kong',
      'Chinese University of Hong Kong', 'Hong Kong University of Science and Technology'].includes(schoolNames(name, country)?.en) ? 'HK' : country;
    const matches = [];
    for (const item of values(payload?.items)) {
      if (item.status !== 'active' || !item.types?.includes('education')) continue;
      if (!item.names?.some((n) => !n.types?.includes('acronym') && institutionKey(n.value, country) === institutionKey(name, country))) continue;
      if (registryCountry && !item.locations?.some((l) => l.geonames_details?.country_code === registryCountry)) continue;
      const site = item.links?.find((link) => link.type === 'website')?.value;
      if (!/^https?:\/\/[^/?#@]+(?:[/?#]|$)/i.test(site)) continue;
      try {
        const url = new URL(site);
        if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(url.hostname)) matches.push([url, item]);
      } catch { /* Ignore malformed registry entries. */ }
    }
    if (matches.length !== 1) return '';
    const [[url, entry]] = matches;
    details.website = url.origin + url.pathname;
    for (const lang of ['en','zh']) {
      const label = entry.names.find((n) => n.lang === lang && n.types?.some((t) => t === 'label' || t === 'ror_display'));
      if (label?.value && label.value.length <= 160) labels[lang] = cleanText(label.value);
    }
    return url.hostname;
  }

  function logoRequest(url, responseType) {
    return new Promise((resolve, reject) => {
      let handle;
      const timer = setTimeout(() => { reject(new Error('Icon request timed out')); handle?.abort?.(); }, 9000);
      const fail = () => { clearTimeout(timer); reject(new Error('Icon unavailable')); };
      try {
        handle = GM_xmlhttpRequest({ method: 'GET', url, anonymous: true, redirect: 'error', responseType,
          onerror: fail, onabort: fail, ontimeout: fail,
          onload(result) {
            clearTimeout(timer);
            if (result.status === 404) return resolve(null);
            if (result.status !== 200) return fail();
            resolve(result.response);
          },
        });
      } catch { fail(); }
    });
  }

  function readCrests() {
    try {
      const data = GM_getValue(CREST_CACHE, []);
      return Array.isArray(data) ? data.filter((entry) => entry?.expires > Date.now()) : [];
    } catch { return []; }
  }

  async function fetchCrest(name, country, details, existing) {
    const data = await logoRequest(`https://api.ror.org/v2/organizations?query=${encodeURIComponent(name)}`, 'json');
    const domain = institutionDomain(data, name, country, details.labels, details);
    if (existing) return existing;
    if (!domain || !onlineLogos()) return '';
    const url = `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https%3A%2F%2F${domain}&size=32`;
    const bytes = new Uint8Array(await logoRequest(url, 'arraybuffer'));
    if (bytes.length < 24 || bytes.length > 4400 || ![137,80,78,71,13,10,26,10].every((b,i) => bytes[i] === b)) return '';
    const header = new DataView(bytes.buffer);
    if (header.getUint32(16) > 128 || header.getUint32(20) > 128) return '';
    return localLogo(`data:image/png;base64,${btoa(String.fromCharCode(...bytes))}`);
  }

  function institutionIcon(unit, needSite = false) {
    const name = lookupName(unit);
    if (!name || typeof GM_getValue !== 'function') return Promise.resolve('');
    const country = unitCountry(unit);
    const key = unitKey(unit);
    const hit = readCrests().find((entry) => entry.key === key);
    // Older cache entries contain only an icon. Reuse the icon and look up its site once on the detail page.
    const previous = localLogo(hit?.icon);
    if (hit && (!needSite || 'website' in hit || !previous || !onlineLogos())) return Promise.resolve(previous);
    if (!onlineLogos() || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve('');
    if (crestRequests.has(key)) return crestRequests.get(key);
    const task = (async () => {
      let icon = '', ttl = 86400000;
      const details = { labels: { ...hit?.labels }, website: '' };
      try {
        icon = await fetchCrest(name, country, details, previous || localLogo(unit.logo));
        if (icon) ttl *= 90;
      } catch { icon = previous; ttl = 15 * 60000; }
      if (!onlineLogos() || crestRequests.get(key) !== task) return '';
      const recent = readCrests().filter((entry) => entry.key !== key).slice(0, 199);
      try { GM_setValue(CREST_CACHE, [{key, icon, ...details, expires: Date.now() + ttl}, ...recent]); }
      catch { /* Storage pressure must not break the author view. */ }
      return icon;
    })().finally(() => { if (crestRequests.get(key) === task) crestRequests.delete(key); });
    crestRequests.set(key, task);
    return task;
  }

  let text = messages[resolveLanguage('auto')];

  function csvEscape(value) {
    const cell = String(value ?? '');
    const safe = /^\s*[=+\-@]/.test(cell) ? `'${cell}` : cell;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportFilename(extension, now = new Date()) {
    const time = [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, '0')).join('');
    return `Paper Trail_${getLocalDay(now)} ${time}.${extension}`;
  }

  // Read only the saved byline and already-known sites. Never fetch a profile,
  // contact a registry or merge names across papers as a side effect of export.
  function exportRecords(rows) {
    const sites = new Map(readCrests().map((entry) => [entry.key, entry.website]));
    return rows.map((row) => ({ ...row, authorDetails: displayAuthors(row).map((author, i) => ({
      ...author, isFirstAuthor: Boolean(author.isCoFirstAuthor) || hasRole(author, i, 'first'),
      isCorrespondingAuthor: hasRole(author, i, 'corresponding'),
      units: authorUnits(author).map((unit) => {
        const places = directoryPlaces(unit);
        const place = (kind) => places.find((p) => p.kind === kind)?.name || '';
        const countryCode = unitCountry(unit);
        const bundled = bundledSchools.get(schoolNames(unit.name, countryCode)?.en);
        return { name: unit.name, department: unit.description, city: place('city'), region: place('region'),
          country: place('country'), countryCode, postal: unit.postal, raw: unit.raw,
          website: unit.url || bundled?.website || venueLink(sites.get(unitKey(unit))) };
      }),
    })) }));
  }

  // The original 18 CSV columns keep their positions. Number sparse fields by
  // byline position, not by name, so a missing value cannot shift another author.
  function exportTables(rows, flat = false) {
    const h = text.sheets, c = text.columns;
    const ref = [h.paperId, c[5]], person = [...ref, h.position, text.author];
    const authorFields = [h.first, h.shared, h.corresponding, 'ORCID', text.emails,
      text.aliases, text.links, text.sources, text.roles, text.subjects, text.contribution, h.original];
    const unitFields = [text.institution, h.department, h.city, h.region, text.country, h.code, h.postal, text.official, h.raw];
    const extras = [h.urls, h.journalUrl, h.publisherUrl];
    // The workbook gives visits their own rows, not an unbounded list in one cell.
    const papers = [flat ? [...c, ...authorFields, ...unitFields, ...extras] : [h.paperId, ...c.slice(0, 11), ...c.slice(12), ...extras]];
    const authors = [[...person, ...authorFields]];
    const units = [[...person, 'ORCID', h.unitNo, ...unitFields]];
    const visits = [[...ref, h.visitNo, h.instant, h.local]];
    const join = (items) => values(items).map(labelOf).filter(Boolean).join('; ');
    const flag = (value) => value ? h.yes : h.no;
    rows.forEach((row, index) => {
      const id = index + 1, link = row.doi || row.link || '', people = row.authorDetails;
      const names = (list) => list.map((a) => a.name).join('; ');
      const summary = [row.title, names(people), row.receivedDate, row.acceptedDate, row.publishedDate, link,
        row.firstSeenAt, row.lastSeenAt, row.visitCount, row.journal, row.publisher,
        ...(flat ? [visitTimes(row).join('; ')] : []), row.revisedDate, row.availableOnlineDate, row.versionOfRecordDate,
        names(people.filter((a) => a.isFirstAuthor)), names(people.filter((a) => a.isCorrespondingAuthor)), processingDays(row)];
      const details = flat ? Array.from({ length: authorFields.length + unitFields.length }, () => []) : [];
      const collect = (key, fields, offset) => fields.forEach((v, n) => {
        if (v) details[offset + n].push(`[${key}] ${v}`);
      });
      people.forEach((a, i) => {
        const pos = i + 1, owner = [id, link, pos, a.name];
        const fields = [flag(a.isFirstAuthor), flag(a.isCoFirstAuthor), flag(a.isCorrespondingAuthor), a.orcid,
          join(a.emails), join(a.aliases), join(a.links), join(a.sources), join(a.roles), join(a.subjects), a.contribution,
          join(a.affiliations) || join(a.units.map((unit) => unit.raw))];
        if (flat) collect(pos, fields, 0);
        else authors.push([...owner, ...fields]);
        a.units.forEach((u, j) => {
          const address = [u.name, u.department, u.city, u.region, u.country, u.countryCode, u.postal, u.website, u.raw];
          if (flat) collect(`${pos}.${j + 1}`, address, authorFields.length);
          else units.push([...owner, a.orcid, j + 1, ...address]);
        });
      });
      papers.push([...(flat ? [] : [id]), ...summary, ...details.map((entries) => entries.join('; ')),
        join(row.sourceUrls), row.journalUrl, row.publisherUrl]);
      if (!flat) visitTimeline(row).reverse().forEach((stamp, i) => visits.push([id, link, i + 1, stamp, localIsoTime(stamp)]));
    });
    return [
      { name: h.papers, rows: papers, widths: [14,56,40,16,16,16,36,28,28,12,28,24,16,18,18,28,30,26,42,32,32] },
      { name: h.authors, rows: authors, widths: [14,36,16,25,16,18,24,24,32,28,42,42,26,32,46,56] },
      { name: h.units, rows: units, widths: [14,36,16,25,24,18,36,42,22,21,22,16,16,36,60] },
      { name: h.visits, rows: visits, widths: [14,36,14,29,26] },
    ];
  }

  function exportCsv() {
    const [{ rows }] = exportTables(exportRecords(records), true);
    const csv = '\uFEFF' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
    downloadFile(exportFilename('csv'), csv, 'text/csv;charset=utf-8');
  }

  function exportJson() {
    downloadFile(exportFilename('json'), JSON.stringify(exportRecords(records), null, 2), 'application/json;charset=utf-8');
  }

  // Minimal SpreadsheetML: no executable formulas, external relationships or
  // remote dependencies. Inline strings keep ORCIDs and leading zeroes intact.
  function excelText(value) {
    const s = String(value);
    if (s.length > 32767) throw new RangeError('Excel cell limit');
    return s.replace(/_x[\da-f]{4}_/gi, (token) => `_x005F_${token.slice(1)}`)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff\ufffe\uffff]/gu, '\uFFFD')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\r/g, '&#13;');
  }

  const sheetNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const officeRel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  function* worksheetXml({ rows, widths }) {
    if (rows.length > 1048576) throw new RangeError('Excel row limit');
    const letters = widths.map((_, i) => String.fromCharCode(65 + i)); // All four schemas fit in A:Z.
    const range = `A1:${letters.at(-1)}${rows.length}`;
    const cols = widths.map((width, i) => `<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`).join('');
    yield `<worksheet xmlns="${sheetNS}"><dimension ref="${range}"/>` +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      `<cols>${cols}</cols><sheetData>`;
    let chunk = '';
    for (let i = 0; i < rows.length; i++) {
      const number = i + 1;
      chunk += `<row r="${number}"${i ? '' : ' ht="32" customHeight="1"'}>`;
      rows[i].forEach((value, j) => {
        if (value == null || value === '') return;
        const ref = letters[j] + number;
        chunk += Number.isFinite(value) ? `<c r="${ref}"><v>${value}</v></c>` :
          `<c r="${ref}" s="${i ? 2 : 1}" t="inlineStr"><is><t xml:space="preserve">${excelText(value)}</t></is></c>`;
      });
      chunk += '</row>';
      if (chunk.length >= 131072) { yield chunk; chunk = ''; }
    }
    yield `${chunk}</sheetData><autoFilter ref="${range}"/></worksheet>`;
  }

  // ZIP32 with fixed ASCII paths. Encode in chunks and compress one part at a
  // time; browsers lacking raw DEFLATE can still open the uncompressed archive.
  async function workbookZip(files) {
    const encode = new TextEncoder();
    const u16 = (n) => [n & 255, (n >>> 8) & 255];
    const u32 = (n) => [...u16(n), ...u16(n >>> 16)];
    const table = Uint32Array.from({ length: 256 }, (_, n) => {
      for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
      return n;
    });
    const body = [], directory = [];
    let offset = 0;
    for (const [path, parts] of files) {
      const name = encode.encode(path), chunks = [];
      let crc = -1;
      for (const part of parts) {
        const bytes = encode.encode(part);
        for (let i = 0; i < bytes.length; i++) crc = table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
        chunks.push(bytes);
      }
      const raw = new Blob(chunks);
      let compression;
      if (raw.size > 1024 && typeof CompressionStream === 'function') {
        try { compression = new CompressionStream('deflate-raw'); } catch { /* store without compression */ }
      }
      const data = compression ? await new Response(raw.stream().pipeThrough(compression)).blob() : raw;
      const common = [...u16(20), ...u16(0), ...u16(compression ? 8 : 0), ...u16(0), ...u16(33),
        ...u32(~crc), ...u32(data.size), ...u32(raw.size), ...u16(name.length), ...u16(0)];
      const local = new Uint8Array([80,75,3,4, ...common, ...name]);
      directory.push(new Uint8Array([80,75,1,2, ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset), ...name]));
      body.push(local, data);
      offset += local.length + data.size;
      if (raw.size >= 0xffffffff || offset >= 0xffffffff) throw new RangeError('ZIP32 limit');
    }
    const size = directory.reduce((total, entry) => total + entry.length, 0);
    const end = new Uint8Array([80,75,5,6, ...u32(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(offset), ...u16(0)]);
    return new Blob([...body, ...directory, end]);
  }

  function excelWorkbook(sheets) {
    const rels = (items) => '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      items.map(([kind, target], i) => `<Relationship Id="rId${i+1}" Type="${officeRel}/${kind}" Target="${target}"/>`).join('') + '</Relationships>';
    const form = (path, kind) => `<Override PartName="/xl/${path}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;
    const paths = sheets.map((_, i) => `worksheets/sheet${i+1}.xml`);
    const types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      form('workbook.xml', 'sheet.main') + form('styles.xml', 'styles') + paths.map((path) => form(path, 'worksheet')).join('') + '</Types>';
    const book = `<workbook xmlns="${sheetNS}" xmlns:r="${officeRel}"><bookViews><workbookView/></bookViews><sheets>` +
      sheets.map((sheet, i) => `<sheet name="${excelText(sheet.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('') + '</sheets></workbook>';
    const styles = `<styleSheet xmlns="${sheetNS}">
      <fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Arial"/></font></fonts>
      <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
        <fill><patternFill patternType="solid"><fgColor rgb="FF164D82"/><bgColor indexed="64"/></patternFill></fill></fills>
      <borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
      <cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
        <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
        <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>
      <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return workbookZip([
      ['[Content_Types].xml', [types]], ['_rels/.rels', [rels([['officeDocument', 'xl/workbook.xml']])]],
      ['xl/workbook.xml', [book]], ['xl/_rels/workbook.xml.rels', [rels([...paths.map((path) => ['worksheet', path]), ['styles', 'styles.xml']])]],
      ['xl/styles.xml', [styles]], ...sheets.map((sheet, i) => [`xl/${paths[i]}`, worksheetXml(sheet)]),
    ]);
  }

  async function exportExcel() {
    const filename = exportFilename('xlsx');
    const tables = exportTables(exportRecords(records));
    const workbook = await excelWorkbook(tables);
    downloadFile(filename, workbook, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  function isoDate(value) {
    const raw = cleanText(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return '';
    const date = new Date(`${raw}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().startsWith(raw) ? raw : '';
  }

  function isoTime(value) {
    if (typeof value !== 'string') return '';
    // A date-only legacy entry has no known clock time or time zone.
    if (value.length === 10) return isoDate(value);
    if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)
        || !isoDate(value.slice(0, 10))) return '';
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }

  // Use local wall time in the panel. Keep the exact UTC instant in <time> and exports.
  function localIsoTime(value) {
    const iso = isoTime(value);
    if (iso.length <= 10) return iso;
    const date = new Date(iso);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
  }

  function dayDifference(start, end) {
    const a = isoDate(start), b = isoDate(end);
    if (!a || !b) return null;
    const days = Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
    return Number.isFinite(days) && days >= 0 ? days : null;
  }

  function processingDays(row) {
    return dayDifference(row.receivedDate, row.acceptedDate);
  }

  const milestoneFields = ['receivedDate', 'revisedDate', 'acceptedDate', 'availableOnlineDate', 'versionOfRecordDate'];

  function timelineEntries(row) {
    // A generic issue date may precede the version of record. Keep it independent.
    const fields = milestoneFields.filter((field) => cleanText(row[field]));
    if (row.publishedDate && !row.availableOnlineDate && !row.versionOfRecordDate) fields.push('publishedDate');
    return fields.map((field, i) => ({
      field, date: cleanText(row[field]),
      gap: i ? dayDifference(row[fields[i - 1]], row[field]) : null,
    }));
  }

  function visitTimes(row) {
    return Array.isArray(row.openTimes) && row.openTimes.length ? row.openTimes : unique([row.firstSeenAt, row.lastSeenAt]);
  }

  function visitTimeline(row) {
    const known = Array.isArray(row.openTimes) ? row.openTimes.map(isoTime).filter(Boolean) : [];
    for (const stamp of [row.firstSeenAt, row.lastSeenAt].map(isoTime)) {
      if (stamp && !known.includes(stamp)) known.push(stamp);
    }
    return known.sort().reverse();
  }

  function paperHref(row) {
    const doi = normalizeDoi(row.doi);
    if (doi) return `https://doi.org/${doi}`;
    return [row.link, ...values(row.sourceUrls)].filter((s) => /^https?:\/\//i.test(s)).map(webLink).find(Boolean) || '';
  }

  function orderedPapers(rows, key = 'recent', direction = 'desc') {
    const collator = new Intl.Collator(text === messages.zh ? 'zh-CN' : 'en', { numeric: true, sensitivity: 'base' });
    const time = (row) => Date.parse(row.lastSeenAt || row.firstSeenAt) || 0;
    const sign = direction === 'asc' ? 1 : -1;
    const intervals = key === 'processing' ? new Map(rows.map((row) => [row, processingDays(row)])) : null;
    return rows.slice().sort((a, b) => {
      if (intervals) {
        const left = intervals.get(a), right = intervals.get(b);
        if ((left === null) !== (right === null)) return left === null ? 1 : -1;
        return sign * (left - right) || time(b) - time(a);
      }
      if (key === 'journal' && !a.journal !== !b.journal) return a.journal ? -1 : 1;
      const diff = key === 'journal' ? collator.compare(a.journal || '', b.journal || '') :
        key === 'count' ? (a.visitCount || 1) - (b.visitCount || 1) : time(a) - time(b);
      return sign * diff || time(b) - time(a);
    });
  }

  function hasRole(author, i, role) {
    const first = author.isFirstAuthor ?? (i === 0);
    const corresponding = Boolean(author.isCorrespondingAuthor);
    if (role === 'first') return first;
    if (role === 'corresponding') return corresponding;
    if (role === 'both') return first && corresponding;
    return true;
  }

  function historySections(rows, currentKey, sort, direction, mode, role = 'all') {
    const filtered = role === 'all' ? rows : rows.filter((row) =>
      displayAuthors(row).some((author, i) => hasRole(author, i, role)));
    const current = filtered.find((row) => row.key === currentKey);
    const rest = orderedPapers(filtered.filter((row) => row !== current), sort, direction);
    const groups = groupedPapers(rest, mode, role);
    if (current) groups.unshift({ pinned: true, rows: [current] });
    return groups;
  }

  function groupedPapers(ordered, mode = 'none', role = 'all') {
    if (mode === 'none') return [{ label: '', rows: ordered }];
    const groups = new Map();
    const add = (key, label, row) => {
      if (!groups.has(key)) groups.set(key, { label, rows: [] });
      groups.get(key).rows.push(row);
    };
    const index = mode === 'author' ? authorIndex(ordered) : null;
    for (const row of ordered) {
      if (index) {
        const slots = index.byPaper.get(row.key);
        if (!slots.length && role === 'all') add('', '', row);
        for (const slot of slots) {
          if (hasRole(slot.author, slot.index, role)) add(slot.group, slot.group.lead.author.name, row);
        }
      } else {
        const label = mode === 'year' ? String(row.publishedDate || '').match(/^\d{4}/)?.[0] : cleanText(row[mode]);
        add(venueKey(label), label || '', row);
      }
    }
    const collator = new Intl.Collator(text === messages.zh ? 'zh-CN' : 'en', { numeric: true });
    return [...groups.values()].sort((a, b) => {
      if (!a.label || !b.label) return Number(!a.label) - Number(!b.label);
      return (mode === 'year' ? -1 : 1) * collator.compare(a.label, b.label);
    });
  }

  // WebDAV exchanges one versioned document, never a dump of userscript storage.
  const davFormat = 'paper-trail/1';
  const davLimit = 64 * 1024 * 1024;
  const davToken = () => `${Date.now()}:${Math.random()}`;
  const davObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const davTime = (v) => Number.isSafeInteger(v) && v >= 0 && v < 8640000000000000;

  function davConnection() {
    if (typeof GM_getValue !== 'function' || typeof GM_setValue !== 'function' || typeof GM_xmlhttpRequest !== 'function') return null;
    try {
      const saved = GM_getValue(DAV_KEY, null);
      return saved?.id && saved.folder && saved.auth && saved.user ? saved : null;
    } catch { return null; }
  }

  const davKey = (v) => typeof v === 'string' && (/^doi:10\.\d{4,9}\/\S+$/i.test(v) ||
    (v.startsWith('url:') && /^https?:\/\//i.test(v.slice(4)) && Boolean(webLink(v.slice(4)))));

  function davMeta(connection) {
    const data = GM_getValue(DAV_META, null);
    return data?.id === connection.id ? {
      id: connection.id, stamp: data.stamp || '', cleared: davTime(data.cleared) ? data.cleared : 0,
      deleted: davObject(data.deleted) ? data.deleted : {}, edits: davObject(data.edits) ? data.edits : {}, clocks: davObject(data.clocks) ? data.clocks : {},
    } : { id: connection.id, stamp: '', cleared: 0, deleted: {}, edits: {}, clocks: {} };
  }

  function markDavChange(change) {
    try { recordDavChange(change); }
    catch {
      try { GM_setValue(DAV_STATUS, { id: davConnection()?.id, error: 'local' }); } catch { /* Storage unavailable. */ }
      widget?.syncDavUI?.();
    }
  }
  function recordDavChange({ edited = [], removed = [], clear, preference } = {}) {
    const connection = davConnection();
    if (!connection) return;
    const meta = davMeta(connection);
    const now = Date.now();
    if (clear) {
      meta.cleared = now;
      meta.deleted = {};
      meta.edits = {};
    } else {
      for (const row of removed) {
        for (const key of davAliases(row)) {
          // A DOI's URL alias can retire an old URL-only copy, never a different DOI.
          const marker = row.doi && key !== row.key ? `alias:${key}` : key;
          meta.deleted[marker] = now;
        }
        delete meta.edits[row.key];
      }
      for (const key of edited) meta.edits[key] = now;
    }
    if (preference) meta.clocks[preference] = now;
    meta.stamp = davToken();
    GM_setValue(DAV_META, meta);
    widget?.syncDavUI?.();
    scheduleDav(2500);
  }

  function davAliases(row) {
    return unique([row.key, ...values(row.sourceUrls).filter((url) => /^https?:\/\//i.test(url)).map((url) => `url:${url}`)]);
  }

  function validDavRow(row) {
    const strings = (v) => v == null || (Array.isArray(v) && v.every((s) => typeof s === 'string'));
    const fields = (obj, names) => names.every((name) => obj[name] == null || typeof obj[name] === 'string');
    const validUnit = (u) => davObject(u) && typeof u.name === 'string' && fields(u, ['url','raw','description','locality','postal','logo']) &&
      (!u.logo || !!localLogo(u.logo)) && (!u.locations || (Array.isArray(u.locations) && u.locations.every((p) =>
        davObject(p) && typeof p.name === 'string' && fields(p, ['code','kind','url']))));
    if (!davObject(row) || !davKey(row.key) || row.key !== makeKey(row) || typeof row.title !== 'string' ||
        !fields(row, ['doi','link','journal','publisher','journalUrl','publisherUrl', ...dateFields]) ||
        !isoTime(row.firstSeenAt) || !isoTime(row.lastSeenAt) || !Number.isSafeInteger(row.visitCount) || row.visitCount < 1 ||
        !strings(row.authors) || !strings(row.sourceUrls) || !strings(row.evidence) || !strings(row.openTimes) ||
        row.openTimes?.some((t) => !isoTime(t))) return false;
    return !row.authorDetails || (Array.isArray(row.authorDetails) && row.authorDetails.every((a) =>
      davObject(a) && typeof a.name === 'string' && fields(a, ['orcid', 'contribution']) && strings(a.roleNotes) &&
      personFields.every((field) => field === 'affiliationDetails' ? !a[field] || (Array.isArray(a[field]) && a[field].every(validUnit)) : strings(a[field]))));
  }

  function parseDavDocument(raw) {
    if (typeof raw !== 'string' || raw.length > davLimit) throw new Error('invalid');
    let doc;
    try {
      doc = JSON.parse(raw, (key, value) => {
        if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error();
        return value;
      });
    } catch { throw new Error('invalid'); }
    const times = (map, allowAliases = false) => davObject(map) && Object.entries(map).every(([k, v]) =>
      davTime(v) && (davKey(k) || (allowAliases && k.startsWith('alias:url:') && davKey(k.slice(6)))));
    if (doc?.format !== davFormat || !Array.isArray(doc.papers) || doc.papers.length > MAX_RECORDS ||
        !doc.papers.every(validDavRow) || !times(doc.deleted, true) || !times(doc.edits) || !davTime(doc.cleared) ||
        !davObject(doc.preferences) || !Object.entries(doc.preferences).every(([k, p]) =>
          davObject(p) && davPreferences.get(k)?.includes(p.value) && davTime(p.at))) throw new Error('invalid');
    return doc;
  }

  function davSnapshot(meta) {
    const preferences = {};
    for (const [key, allowed] of davPreferences) {
      const value = GM_getValue(key, allowed[0]);
      preferences[key] = { value: allowed.includes(value) ? value : allowed[0], at: meta.clocks[key] || 0 };
    }
    const papers = readRecords();
    if (!papers.every(validDavRow)) throw new Error('local');
    return { format: davFormat, papers, cleared: meta.cleared, deleted: meta.deleted, edits: meta.edits, preferences };
  }

  // Multiset union keeps repeated equal timestamps already present on one device.
  // Legacy visits without a timestamp contribute their maximum known remainder only once.
  function mergePaperRecords(older, newer) {
    if (JSON.stringify(older) === JSON.stringify(newer)) return newer;
    const a = visitTimeline(older), b = visitTimeline(newer);
    const unknown = Math.max(0, older.visitCount - a.length, newer.visitCount - b.length);
    const counts = new Map();
    for (const time of a) counts.set(time, (counts.get(time) || 0) + 1);
    for (const time of b) {
      if (counts.get(time)) counts.set(time, counts.get(time) - 1);
      else a.push(time);
    }
    const openTimes = a.sort();
    const row = { ...older, ...metadataUpdates(older, newer) };
    const identified = newer.doi ? newer : older;
    row.doi = identified.doi || '';
    row.link = row.doi || identified.link;
    row.key = identified.key;
    row.authorDetails = mergeByline(older, newer);
    row.authors = row.authorDetails.map((author) => author.name);
    for (const field of ['sourceUrls', 'evidence']) row[field] = unique([...values(older[field]), ...values(newer[field])]).sort();
    return { ...row, openTimes, firstSeenAt: openTimes[0], lastSeenAt: openTimes.at(-1), visitCount: openTimes.length + unknown };
  }

  function mergeDav(local, remote) {
    const cleared = Math.max(local.cleared, remote?.cleared || 0);
    const deleted = {}, edits = {}, preferences = {};
    const papers = new Map(), aliases = new Map();
    const sources = remote ? [local, remote] : [local];
    for (const source of sources) {
      for (const [key, when] of Object.entries(source.deleted)) {
        if (when > cleared) deleted[key] = Math.max(deleted[key] || 0, when);
      }
      for (const [key, setting] of Object.entries(source.preferences)) {
        if (!preferences[key] || setting.at >= preferences[key].at) preferences[key] = setting;
      }
      for (const row of source.papers) {
        if (!row.doi) continue;
        for (const key of davAliases(row)) {
          if (key !== row.key) aliases.set(key, aliases.has(key) && aliases.get(key) !== row.key ? null : row.key);
        }
      }
    }
    for (const source of sources) {
      for (let row of source.papers) {
        const key = aliases.get(row.key) || row.key;
        let cutoff = Math.max(cleared, deleted[row.key] || 0, deleted[key] || 0);
        if (!row.doi) cutoff = Math.max(cutoff, deleted[`alias:${row.key}`] || 0);
        for (const alias of davAliases(row)) if (aliases.get(alias) === key) cutoff = Math.max(cutoff, deleted[alias] || 0);
        if (cutoff && Date.parse(row.firstSeenAt) <= cutoff) {
          const openTimes = visitTimeline(row).filter((time) => Date.parse(time) > cutoff).reverse();
          if (!openTimes.length) continue;
          row = { ...row, openTimes, firstSeenAt: openTimes[0], lastSeenAt: openTimes.at(-1), visitCount: openTimes.length };
        }
        const at = source.edits[row.key] || Date.parse(row.lastSeenAt);
        const prior = papers.get(key);
        if (prior) row = at >= edits[key] ? mergePaperRecords(prior, row) : mergePaperRecords(row, prior);
        papers.set(key, row);
        edits[key] = Math.max(at, edits[key] || 0);
      }
    }
    const sorted = [...papers.values()].sort(byLatestVisit);
    const kept = sorted.slice(0, MAX_RECORDS);
    const versions = Object.fromEntries(kept.map((row) => [row.key, edits[aliases.get(row.key) || row.key]]));
    const markers = Object.fromEntries(Object.keys(deleted).sort().map((key) => [key, deleted[key]]));
    return { format: davFormat, papers: kept, cleared, deleted: markers, edits: versions, preferences };
  }

  const davFile = 'paper-trail-v1.json';
  const davInterval = 5 * 60 * 1000;
  let davTimer, davJob, davRequest;

  function davFolder(input) {
    let url;
    try { url = new URL(input.trim()); } catch { throw new Error('address'); }
    if (url.protocol !== 'https:' || url.username || url.password || /[?#]/.test(url.href) ||
        !/^https:\/\//i.test(input.trim()) || /[\\\r\n]/.test(input) || /\.json\/?$/i.test(url.pathname)) throw new Error('address');
    return url.href.replace(/\/*$/, '/');
  }

  function makeDavConnection(folder, account, secret) {
    const user = account.trim();
    if (!user || /[:\r\n]/.test(user) || !secret || /[\r\n]/.test(secret) || user.length + secret.length > 4096) throw new Error('credentials');
    const auth = btoa(String.fromCharCode(...new TextEncoder().encode(`${user}:${secret}`)));
    return { id: davToken(), folder: davFolder(folder), user, auth };
  }
  function davStatus(connection) {
    const value = GM_getValue(DAV_STATUS, null);
    return value?.id === connection.id ? value : { id: connection.id };
  }

  const davBusy = (state) => state.run && state.until > Date.now();
  const davPaused = (state) => ['access', 'invalid', 'unsafe', 'missing', 'address', 'size', 'local'].includes(state.error);
  const davActive = () => !document.hidden && !document.prerendering && (routeActive || libraryMode);

  function scheduleDav(delay = davInterval) {
    if (davTimer) clearTimeout(davTimer);
    davTimer = null;
    const connection = davConnection();
    if (!connection || !davActive() || davPaused(davStatus(connection))) return;
    davTimer = setTimeout(() => { davTimer = null; runDav(false); }, delay);
  }

  function requestDav(connection, method, headers = {}, data) {
    const url = davFolder(connection.folder) + davFile;
    return new Promise((resolve, reject) => {
      let handle, done = false;
      const finish = (error, result) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (davRequest?.abort === abort) davRequest = null;
        if (error) reject(new Error(error));
        else resolve(result);
      };
      const abort = (reason = 'cancelled') => { finish(reason); handle?.abort?.(); };
      const timer = setTimeout(() => abort('network'), 30000);
      davRequest = { id: connection.id, abort };
      try {
        handle = GM_xmlhttpRequest({
          method, url, data, anonymous: true, redirect: 'error', nocache: true,
          headers: { Accept: 'application/json', Authorization: `Basic ${connection.auth}`, ...headers },
          onprogress(event) { if (event.loaded > davLimit) abort('size'); },
          onerror: () => finish('network'), ontimeout: () => finish('network'), onabort: () => finish('cancelled'),
          onload(result) {
            const { status, finalUrl, responseHeaders } = result;
            if (finalUrl && finalUrl !== url) return finish('address');
            if ([401, 403].includes(status)) return finish('access');
            if (status === 412) return finish('conflict');
            if ([409, 404].includes(status) && method === 'PUT') return finish('address');
            if ([413, 507].includes(status)) return finish('size');
            if (method === 'PUT' ? ![200, 201, 204].includes(status) : ![200, 304, 404].includes(status)) return finish('network');
            const etag = responseHeaders?.match(/^etag:[ \t]*("[^"\r\n]+")\s*$/im)?.[1];
            finish(null, { status, etag, raw: result.responseText });
          },
        });
      } catch { finish('network'); }
    });
  }

  async function readDav(connection, etag) {
    const result = await requestDav(connection, 'GET', etag ? { 'If-None-Match': etag } : {});
    if (result.status === 304 && !etag) throw new Error('invalid');
    if (result.status === 200) {
      result.doc = parseDavDocument(result.raw);
      if (!result.etag) throw new Error('unsafe');
    }
    return result;
  }

  function applyDav(merged, local, meta) {
    const clocks = {};
    for (const [key, { value, at }] of Object.entries(merged.preferences)) {
      if (value !== local.preferences[key].value) GM_setValue(key, value);
      clocks[key] = at;
    }
    const { deleted, cleared, edits, papers } = merged;
    const nextMeta = { ...meta, deleted, cleared, edits, clocks };
    if (JSON.stringify(nextMeta) !== JSON.stringify(meta)) GM_setValue(DAV_META, nextMeta);
    if (JSON.stringify(papers) !== JSON.stringify(local.papers)) {
      // Do not call recordPaper or requeue a local edit for a remote notification.
      GM_setValue(STORAGE_KEY, papers);
      const revision = davToken();
      GM_setValue(REVISION_KEY, revision);
      loadedRevision = revision;
      syncRecords(papers, true);
    }
    widget?.syncSettings?.();
  }

  async function exchangeDav(connection, state, manual) {
    const check = () => {
      if (davConnection()?.id !== connection.id || davStatus(connection).run !== state.run) throw new Error('cancelled');
    };
    for (let attempt = 0; attempt < 3; attempt++) {
      check();
      const revision = historyRevision();
      const meta = davMeta(connection);
      const unchanged = () => historyRevision() === revision && davMeta(connection).stamp === meta.stamp;
      const cached = !attempt && !manual && state.stamp === meta.stamp && revision === state.revision && state.etag;
      const remote = await readDav(connection, cached);
      check();
      if (!unchanged()) continue;
      if (remote.status === 304) return { etag: state.etag, stamp: meta.stamp, revision };
      if (remote.status === 404 && state.last) throw new Error('missing');
      const local = davSnapshot(meta);
      const merged = mergeDav(local, remote.doc);
      const raw = JSON.stringify(merged);
      if (raw.length > davLimit || new TextEncoder().encode(raw).length > davLimit) throw new Error('size');
      let etag = remote.etag;
      if (raw !== remote.raw) {
        const condition = remote.doc ? { 'If-Match': remote.etag } : { 'If-None-Match': '*' };
        try {
          const put = await requestDav(connection, 'PUT', { ...condition, 'Content-Type': 'application/json; charset=utf-8' }, raw);
          check();
          etag = put.etag;
          if (!etag || !state.last || put.status === 200) {
            const verify = await readDav(connection);
            if (verify.raw !== raw) throw new Error('conflict');
            etag = verify.etag;
          }
        } catch (error) {
          if (error.message === 'conflict') continue;
          throw error;
        }
      }
      check();
      if (!unchanged()) continue;
      applyDav(merged, local, meta);
      return { etag, stamp: meta.stamp, revision: historyRevision() };
    }
    throw new Error('conflict');
  }

  function runDav(manual = true) {
    const connection = davConnection();
    if (!connection || !davActive()) return;
    if (davJob) return davJob;
    const status = davStatus(connection);
    if (davBusy(status)) { scheduleDav(30000); return; }
    if (!manual) {
      if (davPaused(status)) return;
      const dirty = status.stamp !== davMeta(connection).stamp || status.revision !== historyRevision();
      const wait = (status.attempt || 0) + (status.error ? 60000 : davInterval) - Date.now();
      if ((!dirty || status.error) && wait > 0) { scheduleDav(wait); return; }
    }
    const state = { ...status, error: '', run: davToken(), until: Date.now() + 100000 };
    GM_setValue(DAV_STATUS, state);
    widget?.syncDavUI?.();
    davJob = exchangeDav(connection, state, manual).then((success) => ({ ...success, last: Date.now() }), (error) => ({
      error: ['access','invalid','unsafe','address','size','local','conflict','missing','network','cancelled'].includes(error.message) ? error.message : 'local',
    })).then((result) => {
      if (davConnection()?.id === connection.id && davStatus(connection).run === state.run) {
        GM_setValue(DAV_STATUS, { ...status, error: '', ...result, attempt: Date.now(), run: '', until: 0 });
      }
      return result;
    }).finally(() => {
      davJob = null;
      widget?.syncDavUI?.();
      scheduleDav(davConnection()?.id === connection.id ? davInterval : 1500);
    });
    return davJob;
  }

  function watchDav() {
    if (typeof GM_xmlhttpRequest !== 'function' || typeof GM_setValue !== 'function' || typeof GM_getValue !== 'function') return;
    if (typeof GM_addValueChangeListener === 'function') {
      for (const key of [DAV_KEY, DAV_STATUS, DAV_META]) {
        try {
          GM_addValueChangeListener(key, (_key, _old, _next, remote) => {
            if (!remote) return;
            if (key === DAV_KEY && davRequest && davRequest.id !== davConnection()?.id) davRequest.abort();
            widget?.syncDavUI?.();
            if (key !== DAV_STATUS) scheduleDav(3000);
          });
        } catch { /* Recheck on focus and on the next scheduled sync. */ }
      }
    }
    window.addEventListener('online', () => scheduleDav(1000));
    scheduleDav(1500);
  }

  async function removePapers(key) {
    loadRecords();
    const removed = records.filter((row) => key == null || row.key === key);
    if (!removed.length) return;
    const before = records;
    records = key == null ? [] : records.filter((row) => row.key !== key);
    try { await saveRecords({ removed, clear: key == null }); } catch (error) { records = before; throw error; }
    if (key == null) {
      crestRequests.clear();
      try { if (readCrests().length) GM_setValue(CREST_CACHE, []); } catch { /* History deletion succeeded. */ }
    }
    for (const row of removed) {
      removedInDocument.add(row.key);
      if (row.key === trackedRecord?.key) { trackedRecord = null; resetZotero(); }
      for (const url of values(row.sourceUrls)) removedInDocument.add(url);
    }
  }

  function profileLinks(info) {
    const links = new Map();
    const labels = { orcid: 'ORCID', scopus: 'Scopus', scholar: 'Google Scholar', rg: 'ResearchGate', campus: 'University' };
    const orcid = validOrcid(info.orcid);
    for (const href of unique([orcid && `https://orcid.org/${orcid}`, ...values(info.links), ...values(info.sources)])) {
      if (!/^https?:\/\//i.test(href) || !webLink(href)) continue;
      const url = new URL(href);
      const id = profileId(href);
      const type = id ? id.split(':')[0] : 'website';
      const key = id || href;
      if (links.has(key) && !(type === 'scopus' && /^(www\.)?scopus\.com$/.test(url.hostname))) continue;
      let identifier = id && type !== 'campus' ? id.slice(type.length + 1) : url.pathname.split('/').filter(Boolean).pop() || url.hostname;
      try { identifier = decodeURIComponent(identifier); } catch { /* Keep malformed escapes literal. */ }
      links.set(key, { type, href, label: labels[type] || url.hostname, identifier });
    }
    return [...links.values()];
  }

  // Small local copy of the site icon from https://www.psu.edu/favicon.ico.
  const pennStateIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAcBAMAAACAI8KnAAAAMFBMVEXt8fcgQX3+/v6Xr9AvT4exx+JSbp7////+/v4ILG5zirGIm7x0m8mysswAAAATN3VtAeAZAAAAEHRSTlP5/g3+/v7+WZn7/v7+CgD+q58uYAAAAXxJREFUeNotkEFIFGEYQN/8O4uhy9pshGUHp6WgLnvZRYRANoVUWGk86G1hbyVexEOEiHiSThEpkpAkmoJ4cK4q0kR0M9BOniaZgkWKj8amEdrc38N6fDze5RlBisLI1ee80D+nKCb2FuOts4Fr+T+79dGz12TpfKy11noxGnMmjGo2Pk1nANLH8zWTkR6/JGSQzPXqnAkH3x8WlfDk2H6DCajJIczlpRNAATS7nJdXbcAEkkMxUJYVUNC9FvO+wtPphl1Lkfj1j/63jVbjnHubDNLAQZK4NYcK/FY1F+r5YcADFH9dxm2fH+1QdlVpdjm5Grzi8FEx7ZBou+kf3vp69K1+cENFW2RtzFDHdObDSAUEVVotq6OXDWvuZU6l+mZOgaad9a4v8yBZ2wgtS78LIxWIIRH3Z2dI320Ju10PkZy9YVlRYaEpEDGEiNv/7Tveku96ICK5e6b+5KhARBCRQMY/fL7i50REAanCxMcHz0zvcg77xW1VKXnABcgDmgdy7PnHAAAAAElFTkSuQmCC';
  // 32 px site icon for www.polyu.edu.hk (ROR 0030zas98). Also overrides an old negative cache entry.
  const polyuIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAMFBMVEVHcEyeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDWeJDUFXL9xAAAAD3RSTlMAs0PjoHFdzo6DLA3BG/KUVo9SAAABJklEQVQ4jYVTWZbEIAhEibuG+992AJc26fYNPyFWSQGVAOyRozGpwDESabgTftEIe8aNtUiER/ziZ7mJ8g+ViQME1sD4xg3jEWaFhhS/8QQ3GS2AWelf96N0GXQKswQ3HJTB4cfRh5Fzy5qkiT8YkbuiIIxinajIof+MVWkWLkjKCIzTPRlygkpyvEMq8u690i7tF2U+aPdywXUc+/IMEBcTeVwutX5fMuHthNwkFZGNsEnk2CU0sGj/Rt8d6H3ZgpUtBxGhendRmcAVSVWGB9Uxe6xFuGKH02Q1s5Li+CyqWvlaNW8/Ly/qf2YNO9O027/xzmjdqMBNTv8fjGrH53z9wplR/XB6a/oRblY44GyHbM/qAn7iy4Ujvn5ef8LZ1GSMe/7+fwiBFuspMq71AAAAAElFTkSuQmCC';
  // Downsampled official site icon: https://www.tongji.edu.cn/images/favicon.png
  const tongjiIcon = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgBAMAAACBVGfHAAAAMFBMVEUAAABel8plnM2Qttry9PpSj8auzOQaabQqdLiKs9lXk8krdLYA//8ud7o9gsAAAP8fOMRNAAAAEHRSTlMAWycnC5Ee4adM4RkBYJkB4eUtBwAAAg5JREFUeNo9wc1Lk3EAB/Dv7/c8bjq3npdtD6KUz5456aDptt5f6Bm16hA6Za0IkkkdrEOMLp2ChOjWwf4AWRBEh2ggdXLtCQJzFFMYib3gJpZGS59n5lzOZ+vW50MAqJp8KGiZSa8DAAWgubfM6fQ1RoQGEAC+3j/OVY26GjUdAECKuCkBJEL3ySoAuGW5RRAEMZ4iMTsAMtxKhe6AxSMC7rhGtYMzvj5q66yFOBcTTqnMitThfW+oF1OFVeuRK9UFQgZ/VvuSwd8r/SMJrnPrPMI9rKjYAXCjvBOEh+8s4YWaCoB1kC7Ks6Uvx1xdTZun5oIf23dL5REawtqO/TGv9IqiZ5S1Z9jIpFee+s5lkI+eKNQBVuWdhV+VhxtPtw23DoAqlmbNXFyo6PezH3iiNuiw/S4ejb94ae6ca0khBkQUaYwwbXQMhxOq6CU0opuxT+qgWHjw9XiCdfAMAvWT4z3FC2ttjtrpJxuEvs3snzjaeGfOMpX+b6YRolFPIFtNbtfBvr6eGjiQZnJGUV++k4uIbxy3nnV3/CDlG4VWWeL/WmHMbsbv1QgEJTgVtQFksibIwnNwA1LQL51RFNdEULjNgzEXw9aKY6kJlWUiYg5MveGYF/PRoSXSfjk7XwUDGM27un+9XM9ztnwdFHhV8nvx2btHSOamAQAcyCWB9whDMv6je69GRNmuAfgHJTu0m1K8VdsAAAAASUVORK5CYII=';
  const bundledSchools = new Map([
    ['Pennsylvania State University', { icon: pennStateIcon, website: 'https://www.psu.edu/' }],
    ['Hong Kong Polytechnic University', { icon: polyuIcon, website: 'https://www.polyu.edu.hk/' }],
    ['Tongji University', { icon: tongjiIcon, website: 'https://www.tongji.edu.cn/' }],
  ]);

  const platformArt = {
    orcid: '<circle cx="12" cy="12" r="11.7" fill="#91b715"/><path fill="white" d="M6 9h1.7v9H6zm4-2h4.2a5.5 5.5 0 010 11H10zm1.7 1.6v7.8h2.5a3.9 3.9 0 000-7.8z" fill-rule="evenodd"/><circle fill="white" cx="6.85" cy="6.4" r="1.1"/>',
    scopus: '<rect width="24" height="24" rx="5" fill="#c45004"/><path stroke="white" stroke-width="2" fill="none" stroke-linecap="round" d="M11 6.8C7 4 3.8 6 4.5 9c.6 2.5 7 2.3 7 5.8 0 3.6-4.4 4.1-7.3 2M20 10.3c-4-3-8 1-6 5.5 1 2 4 2.7 6 .8"/>',
    scholar: '<path fill="#4285f4" d="M0 10L12 1l12 9-12 9z"/><path fill="#1a59b8" d="M12 1v18L0 10z"/><circle fill="#b2d1ff" cx="12" cy="16.5" r="7"/>',
    rg: '<rect width="24" height="24" rx="4" fill="#087e76"/><path d="M6 19V6h4a4 4 0 010 8H6m4 0l4 5M20 6a3 3 0 10.2 4V8.5h-2" stroke="white" fill="none" stroke-width="1.7"/>',
    campus: '<path d="M2 9L12 3l10 6H2zm3 3v6m5-6v6m5-6v6m4-6v6M2 21h20" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    website: '<g fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></g>',
  };

  function flagArt(code) {
    // Common flags have a vector fallback for Windows fonts lacking flag ligatures.
    if (code === 'US') {
      const stripes = Array.from({length: 6}, (_, i) => `<rect y="${i * 2 + 1}" width="24" height="1" fill="white"/>`).join('');
      const stars = Array.from({length: 50}, (_, i) => `<circle cx="${.9 + (i % 11) * .82}" cy="${.7 + Math.floor(i / 11) * 1.4 + (i % 11 % 2) * .7}" r=".24" fill="white"/>`).join('');
      return `<rect width="24" height="13" fill="#b22234"/>${stripes}<rect width="10" height="7" fill="#3c3b6e"/>${stars}`;
    }
    if (code === 'CN') {
      const star = 'M0-1 .225-.309 .951-.309 .363.118 .588.809 0 .382-.588.809-.363.118-.951-.309-.225-.309Z';
      return '<rect width="24" height="13" fill="#de2910"/>' + [[4,3.5,2.1,0],[8,0.9,.74,23],[9.6,2.6,.74,46],[9.6,4.8,.74,70],[8,6.5,.74,21]]
        .map(([x,y,s,r]) => `<path d="${star}" transform="translate(${x} ${y}) scale(${s}) rotate(${r})" fill="#ffde00"/>`).join('');
    }
    const bands = { DE: ['#161616','#d00','#ffce00'], NL: ['#ae1c28','white','#21468b'], RU: ['white','#0039a6','#d52b1e'], AT: ['#ed2939','white','#ed2939'],
      FR: ['#002654','white','#ed2939'], IT: ['#009246','white','#ce2b37'], IE: ['#169b62','white','#ff883e'], BE: ['black','#fdda24','#ef3340'] };
    if (bands[code]) return bands[code].map((color, i) => ['FR','IT','IE','BE'].includes(code) ?
      `<rect x="${i * 8}" width="8" height="13" fill="${color}"/>` : `<rect y="${i * 13 / 3}" width="24" height="4.4" fill="${color}"/>`).join('');
    if (code === 'GB') return '<rect width="24" height="13" fill="#012169"/><path stroke="white" stroke-width="3" d="M0 0l24 13M0 13L24 0"/><path stroke="#c8102e" stroke-width="1.3" d="M0 0l24 13M0 13L24 0"/><path stroke="white" stroke-width="4.4" d="M12 0v13M0 6.5h24"/><path stroke="#c8102e" stroke-width="2.6" d="M12 0v13M0 6.5h24"/>';
    if (code === 'AU') {
      const star = (x, y, radius, points = 7) => {
        const vertices = Array.from({ length: points * 2 }, (_, i) => {
          const angle = Math.PI * i / points, r = i % 2 ? radius * .44 : radius;
          return `${(x + r * Math.sin(angle)).toFixed(2)},${(y - r * Math.cos(angle)).toFixed(2)}`;
        });
        return `<polygon points="${vertices.join(' ')}" fill="white"/>`;
      };
      return `<rect width="24" height="13" fill="#012169"/><g transform="scale(.5)">${flagArt('GB')}</g>` +
        star(6, 9.75, 1.95) + star(18, 2.2, .95) + star(15, 5.4, .95) + star(20.7, 4.5, .95) +
        star(19.25, 6.9, .55, 5) + star(18, 10.8, .95);
    }
    if (code === 'JP') return '<rect width="24" height="13" fill="white"/><circle cx="12" cy="6.5" r="4" fill="#bc002d"/>';
    return '';
  }

  // Build a directory only when it is visited. Never group people by a bare name.
  function libraryDirectory(rows, type, locale) {
    const entries = new Map();
    const add = (id, row, target, caption) => {
      if (!entries.has(id)) entries.set(id, { ...target, count: 0, caption, lastSeenAt: row.lastSeenAt || '' });
      const entry = entries.get(id);
      if (entry.lastRow !== row) { entry.lastRow = row; entry.count++; }
      if (!entry.caption) entry.caption = caption;
      if (row.lastSeenAt > entry.lastSeenAt) entry.lastSeenAt = row.lastSeenAt;
    };
    if (type === 'author') {
      for (const group of authorIndex(rows).groups) {
        const { refs, lead: { author, row, index } } = group;
        const units = refs.length === 1 ? authorUnits(author) : profileUnits([...refs].sort((a,b) => a.row.key.localeCompare(b.row.key))).map((s) => s.unit);
        const caption = unique(units.map((u) => displayName('institution', u.name, locale, affiliationTarget(u)))).join(' · ') || row.title;
        const lastSeenAt = refs.reduce((last, r) => r.row.lastSeenAt > last ? r.row.lastSeenAt : last, '');
        entries.set(refs, { label: author.name, row, index, caption, count: refs.length, lastSeenAt,
          aliases: unique(refs.flatMap((ref) => [ref.author.name, ...values(ref.author.aliases)])).join(' ') });
      }
    } else {
      for (const row of rows) {
        if (type === 'journal' || type === 'publisher') {
          if (row[type]) add(venueKey(row[type]), row, { label: row[type] }, type === 'journal' ? row.publisher : '');
          continue;
        }
        for (const author of displayAuthors(row)) {
          for (const unit of authorUnits(author)) {
            const country = unit.locations.find((p) => p.kind === 'country');
            if (type === 'institution') {
              const target = affiliationTarget(unit);
              const address = unit.locations.map((p) => displayName('location', placeLabel(p, unit), locale, affiliationTarget(unit, p)));
              if (unit.locality) address.unshift(displayName('location', unit.locality, locale, {kind: 'city', country: target.country}));
              target.aliases = [unit.locality, ...unit.locations.map((p) => placeLabel(p, unit))].join(' ');
              add(unitKey(unit), row, target, unique(address).join(' · '));
            } else if (type === 'location') {
              for (const place of directoryPlaces(unit)) {
                const target = affiliationTarget(unit, place);
                const caption = target.kind === 'country' ? text.country : country && displayName('location', country.name, locale, affiliationTarget(unit, country));
                add(`${target.kind}:${target.country}:${venueKey(target.label)}`, row, target, caption);
              }
            }
          }
        }
      }
    }
    return Array.from(entries.values(), (entry) => {
      const shown = displayName(type, entry.label, locale, entry);
      const alternate = displayName(type, entry.label, locale === 'en' ? 'zh' : 'en', entry);
      return { ...entry, shown, searchKey: venueKey([shown, alternate, entry.label, entry.aliases, entry.caption].join(' ')) };
    });
  }

  const libraryArt = {
    papers: 'M5 3h10l4 4v14H5z M14 3v5h5M9 12h6M9 16h5',
    revisited: 'M3 11a9 9 0 1 1 2 7M3 6v5h5M12 7v5l3 2',
    author: 'M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 20v-1a7 5 0 0 1 14 0v1',
    institution: 'M2 9l10-6 10 6H2ZM5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
    location: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    city: 'M2 21h20M4 21V8h6m0 13V3h7v18m0-10h4v10M7 11v1m0 3v1m6-9h1m-1 4h1m-1 4h1m-1 6v-3h1v3',
    sort: 'M3 6h12M3 12h9M3 18h6m9-13v14m-3-3 3 3 3-3',
    order: 'M7 4v16m-4-12 4-4 4 4m6 12V4m-4 12 4 4 4-4',
    group: 'm3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
    journal: 'M4 4h16v16H4zM8 4v16M11 9h6m-6 4h4',
    publisher: 'M4 20V4m5 16V4m4 1 4-1 4 15-4 1z',
    search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM16 16l5 5',
    maximize: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5M14 10l6-6M4 20l6-6',
    storage: 'M3 15h18v5H3zM3 15 6 5h12l3 10M7 17.5h.1',
  };
  const libraryIcon = (name) => `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${libraryArt[name]}"/></svg>`;

  // Geometry belongs to this document, not the tab or history.
  const within = (value, min, max) => Math.min(max, Math.max(min, value));
  function panelFrame(width, height, size = {}) {
    const maxWidth = Math.max(1, width - 36), maxHeight = Math.max(1, height - 92);
    return { width: within(size.width ?? 660, 320, maxWidth), maxWidth,
      height: size.height == null ? null : within(size.height, 340, maxHeight) };
  }

  const launcherSize = 32;
  function launcherPosition(width, height, point) {
    const limit = (value, extent) => within(value, 6, Math.max(6, extent - launcherSize - 6));
    return { x: limit(point?.x ?? width - launcherSize - 6, width), y: limit(point?.y ?? height - launcherSize - 18, height) };
  }

  function onPanelDrag(control, start) {
    let drag, moved = false;
    control.addEventListener('pointerdown', (event) => {
      if (drag || event.button !== 0 || !event.isPrimary) return;
      control.setPointerCapture(event.pointerId);
      moved = false;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ...start() };
    });
    const move = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      moved = true;
      drag.update(dx, dy);
    };
    control.addEventListener('pointermove', move);
    const finish = (event) => {
      if (!drag || event.pointerId !== drag.id) return;
      if (event.type === 'pointerup') move(event);
      else if (moved) drag.cancel();
      drag = null;
    };
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) control.addEventListener(type, finish);
    control.addEventListener('click', (event) => {
      if (!moved || !event.detail) return; // Keep keyboard activation available after dragging.
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  }

  function setupPanelLayout(panel, button) {
    const launcher = button.parentElement;
    const handles = panel.querySelectorAll('[data-resize]');
    const divider = panel.querySelector('[data-resize="left"]');
    const root = document.documentElement;
    let size = {}, position, icon, viewportWidth, viewportHeight;

    function placeIcon() {
      icon = launcherPosition(viewportWidth, viewportHeight, position);
      launcher.style.transform = `translate3d(${icon.x}px, ${icon.y}px, 0)`;
    }

    function layout() {
      const frame = panelFrame(viewportWidth, viewportHeight, size);
      panel.style.width = `${frame.width}px`;
      panel.style.height = frame.height == null ? '' : `${frame.height}px`;
      panel.classList.toggle('sized', frame.height != null);
      divider.setAttribute('aria-valuenow', String(Math.round(frame.width)));
      divider.setAttribute('aria-valuemin', String(Math.min(320, frame.maxWidth)));
      divider.setAttribute('aria-valuemax', String(frame.maxWidth));
      placeIcon();
    }

    function keyboard(control, adjust, reset) {
      control.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const step = event.shiftKey ? 1 : 12;
        const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
        if (event.key === 'Home') reset();
        else if (delta) adjust(...delta);
        else return;
        event.preventDefault();
        event.stopPropagation();
      });
    }
    const moveIcon = (point) => { position = point; placeIcon(); };
    onPanelDrag(button, () => {
      const before = position, { x, y } = icon;
      return { update: (dx, dy) => moveIcon({ x: x + dx, y: y + dy }), cancel: () => moveIcon(before) };
    });
    keyboard(button, (dx, dy) => moveIcon({ x: icon.x + dx, y: icon.y + dy }), () => moveIcon(null));

    for (const handle of handles) {
      const edge = handle.dataset.resize;
      const reset = () => { size = {}; layout(); };
      const begin = () => {
        const original = size;
        const { width, height } = panel.getBoundingClientRect();
        return {
          update(dx, dy) {
            const next = { ...original };
            if (edge !== 'top') next.width = width - dx;
            if (edge !== 'left') next.height = height - dy;
            size = next;
            layout();
          },
          cancel() { size = original; layout(); },
        };
      };
      onPanelDrag(handle, begin);
      handle.addEventListener('dblclick', reset);
      keyboard(handle, (dx, dy) => begin().update(dx, dy), reset);
    }
    function fitViewport() {
      viewportWidth = document.compatMode === 'CSS1Compat' && root.clientWidth || window.innerWidth;
      viewportHeight = document.compatMode === 'CSS1Compat' && root.clientHeight || window.innerHeight;
      layout();
    }
    window.addEventListener('resize', fitViewport);
    return () => {
      for (const handle of handles) {
        handle.title = text.resizeHint;
        handle.tabIndex = handle.dataset.resize === 'corner' ? 0 : -1;
        handle.setAttribute('aria-label', text.resize);
      }
      fitViewport();
    };
  }

  function createWidget() {
    if (widget || !document.body) return widget;

    const host = document.createElement('div');
    host.id = WIDGET_ID;
    if (libraryMode) host.dataset.library = 'true';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host {
          all: initial; color-scheme: light; direction: ltr;
          --surface: #fff; --ink: #14233b; --muted: #46576f; --line: #e2e9f1;
          --control: #273954; --border: #c4d2e2; --hover: #edf5ff; --pressed: #dcecff;
          --link: #095ebb; --strong-link: #164d82; --active: #0755aa; --focus: #0865cc;
          --danger: #ab2938; --danger-bg: #fff1f2; --scroll: #bcccdc;
          --first: #103f79; --first-bg: #cbe2ff; --first-edge: #4876ac;
          --corresponding: #105647; --corresponding-bg: #d7f3ea; --corresponding-edge: #398270;
          --zotero: #b21f32;
          --toast: #14233b; --toast-text: #fff;
        }
        :host([data-theme="dark"]) {
          color-scheme: dark;
          --surface: #161e29; --ink: #f0f5fc; --muted: #b5c4d7; --line: #354152;
          --control: #dce6f4; --border: #52647c; --hover: #26364b; --pressed: #31455e;
          --link: #88c2ff; --strong-link: #aacff8; --active: #d0e8ff; --focus: #75bdff;
          --first: #e3f2ff; --first-bg: #214e78; --first-edge: #87bbea;
          --corresponding: #b8f6e4; --corresponding-bg: #16463f; --corresponding-edge: #6fc7b2;
          --zotero: #ff8791;
          --danger: #ff99a4; --danger-bg: #492632; --scroll: #60738d;
          --toast: #e1eafa; --toast-text: #152236;
        }
        * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
        button, select { cursor: pointer; color: var(--control); background: var(--surface); border: 1px solid var(--border); border-radius: 7px; font-size: 13px; min-height: 32px; padding: 5px 10px; }
        button:hover, select:hover { background: var(--hover); border-color: var(--link); }
        button:active { background: var(--pressed); }
        :focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
        .launcher, .panel, .toast { position: fixed; z-index: 2147483647; right: 18px; bottom: 18px; }
        .launcher { inset: 0 auto auto 0; width: ${launcherSize}px; height: ${launcherSize}px; }
        .button { display: grid; place-items: center; width: 100%; height: 100%; position: relative; padding: 0; border: 0; border-radius: 9px; background: transparent; cursor: grab; touch-action: none; user-select: none; }
        .button svg { width: 24px; height: 24px; pointer-events: none; opacity: .66; }
        .button[data-match]::after { content: ''; position: absolute; top: 3px; right: 3px; width: 7px; height: 7px; border: 1.5px solid var(--surface); border-radius: 50%; background: var(--zotero); pointer-events: none; }
        .button:focus-visible svg, .button[aria-expanded="true"] svg, .button:active svg { opacity: 1; }
        .button:active { cursor: grabbing; background: var(--pressed); }
        @media (hover:hover) and (pointer:fine) { .button:hover svg { opacity: 1; } .button:hover { background: var(--surface); } }
        .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
        .panel { bottom: 72px; width: min(660px, calc(100vw - 36px)); max-height: min(100vh - 92px, 740px); overflow: auto; display: flex; flex-direction: column; border: 1px solid var(--border); border-radius: 16px; background: var(--surface); color: var(--ink); box-shadow: 0 12px 40px #112c5130; font-size: 14px; line-height: 1.5; }
        .hidden { display: none !important; }
        .header, .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; flex: none; padding: 12px 18px; }
        .panel { container: panel / inline-size; overscroll-behavior: contain; }
        :host(:not([data-library])) .panel { z-index: 2147483646; }
        .panel.sized { max-height: calc(100vh - 92px); }
        .panel.sized .list, .panel.sized .settings-page { flex: 1; }
        [data-resize] { position: absolute; z-index: 2; top: 0; left: 0; user-select: none; touch-action: none; outline-offset: -2px; }
        [data-resize="left"] { height: 100%; width: 8px; cursor: ew-resize; }
        [data-resize="top"] { height: 8px; width: 100%; cursor: ns-resize; }
        [data-resize="corner"] { width: 16px; height: 16px; cursor: nwse-resize; }
        :host([data-library]) :is([data-resize], .launcher) { display: none; }
        :is(.list, .settings-page) { overscroll-behavior: contain; min-height: 88px; }
        .header strong { margin-right: auto; font-size: 17px; min-width: 0; }
        label { font-size: 13px; color: var(--muted); display: flex; align-items: center; gap: 7px; }
        select { padding: 4px 7px; }
        .close, .settings-button { display: grid; place-items: center; width: 32px; border-color: transparent; padding: 0; }
        .panel:not(.settings-open) .settings-only, .settings-open :is(#heading, .author-back, .settings-button, .browse-controls, .list, .actions) { display: none; }
        .settings-page { padding: 0 18px 12px; overflow: auto; }
        .setting { display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding: 14px 0; border-top: 1px solid var(--line); color: var(--ink); font-size: 14px; font-weight: 550; }
        .setting select { min-width: min(160px, 100%); max-width: 100%; }
        .setting small { display: block; flex-basis: 100%; font-size: 12px; line-height: 1.55; font-weight: 400; color: var(--muted); }
        .setting input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--link); margin: 6px 0; cursor: pointer; }
        .actions { border-top: 1px solid var(--line); }
        [data-action="clear"] { margin-left: auto; border-color: transparent; color: var(--danger); }
        [data-action="clear"]:hover { background: var(--danger-bg); }
        .list { overflow: auto; overflow-anchor: none; padding: 0 18px; scrollbar-color: var(--scroll) transparent; }
        .record { padding: 15px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
        .record:last-child { border-bottom: 0; }
        .title { font-weight: 650; line-height: 1.4; }
        .meta { margin-top: 4px; color: var(--muted); font-size: 13px; line-height: 1.65; font-variant-numeric: tabular-nums; white-space: pre-line; }
        .empty { padding: 30px 8px; color: var(--muted); text-align: center; }
        .toast { --offset: 72px; right: var(--offset); max-width: min(420px, 100vw - var(--offset) - 18px); padding: 10px 14px; border-radius: 10px; background: var(--toast); color: var(--toast-text); box-shadow: 0 4px 16px #10264230; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; pointer-events: none; }
        .panel:not(.hidden) ~ .toast { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .zotero-state { display: inline-flex; align-items: center; gap: 7px; color: var(--muted); font-weight: 600; }
        .zotero-state::before { content: ''; flex: none; width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
        .zotero-state[data-state="connected"] { color: var(--corresponding); }
        .zotero-state[data-state="checking"] { color: var(--link); }
        .zotero-state:is([data-state="denied"], [data-state="unavailable"], [data-state="unsupported"]) { color: var(--danger); }
        .zotero-indicator { display: grid; place-items: center; position: relative; width: 32px; height: 32px; flex: none; border-radius: 7px; text-decoration: none; color: var(--muted); cursor: pointer; }
        .zotero-indicator svg { display: block; width: 18px; height: 18px; }
        .zotero-indicator::after { content: ''; position: absolute; right: 3px; bottom: 3px; width: 6px; height: 6px; border: 1px solid var(--surface); border-radius: 50%; background: currentColor; }
        .zotero-indicator[data-state="connected"] { color: var(--corresponding); }
        .zotero-indicator[data-state="checking"]::after { background: transparent; border-color: var(--link); }
        .zotero-indicator:is([data-state="denied"], [data-state="unavailable"], [data-state="unsupported"])::after { background: var(--danger); }
        .zotero-indicator[data-state="off"]::after { width: 22px; height: 2px; top: 14px; left: 4px; border-radius: 2px; transform: rotate(-45deg); }
        .zotero-indicator.zotero-link { color: var(--zotero); }
        .zotero-indicator.zotero-link[data-state="connected"]::after { background: var(--corresponding); }
        .zotero-indicator:is(:hover, :focus-visible) { background: var(--hover); text-decoration: none; }
        .zotero-indicator:active { background: var(--pressed); }
        .settings-open .zotero-indicator { display: none; }
        .zotero-status { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 12px; flex-basis: 100%; font-weight: 400; }
        .zotero-status [role="status"] { display: flex; flex: 1 1 190px; align-items: baseline; flex-wrap: wrap; gap: 3px 12px; }
        .zotero-status time { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
        #zotero-help { flex-basis: 100%; color: var(--muted); font-size: 13px; line-height: 1.5; }
        .zotero-status button:disabled { opacity: .6; cursor: default; }
        .dav-setting { gap: 10px 16px; }
        .dav-config { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; flex-basis: 100%; min-width: 0; }
        .dav-config label { display: grid; gap: 4px; min-width: 0; font-size: 13px; font-weight: 500; }
        .dav-config label:first-child, .dav-config .dav-actions { grid-column: 1 / -1; }
        .dav-config input { width: 100%; min-width: 0; height: 38px; background: var(--surface); color: var(--ink); padding: 6px 10px; border: 1px solid var(--border); border-radius: 7px; font-size: 14px; }
        .dav-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .dav-actions button:disabled { opacity: .55; cursor: default; }
        [data-label="davSave"] { background: var(--link); color: var(--surface); border-color: var(--link); font-weight: 600; }
        .dav-status { color: var(--muted); font-weight: 400; font-size: 13px; overflow-wrap: anywhere; }
        .dav-status.failed { color: var(--danger); }
        .dav-library-link { color: var(--link); font-size: 13px; }
        .dav-folder { overflow-wrap: anywhere; }
        .browse-controls { display: grid; grid-template-columns: 1.18fr .95fr 1.12fr 1.4fr; gap: 4px; padding: 0 14px 8px; border-bottom: 1px solid var(--line); flex: none; }
        .browse-controls:has(label.hidden) { grid-template-columns: 1.2fr .9fr 1.3fr; }
        .browse-controls label { gap: 2px; min-width: 0; padding-left: 4px; border-radius: 6px; cursor: pointer; }
        .browse-controls label svg { width: 15px; height: 15px; flex: none; }
        .browse-controls label:focus-within, .browse-controls label:hover { color: var(--link); background: var(--hover); }
        .browse-controls select, .index-tools select { background: transparent; min-width: 0; font-size: 12px; padding: 3px 1px; border: 0; color: var(--control); text-overflow: ellipsis; }
        .browse-controls select { flex: 1; width: 100%; }
        .browse-controls option, .index-tools option { color: var(--ink); background: var(--surface); }
        .record.current-paper { margin-block: 12px 4px; padding: 14px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--link) 44%, var(--surface)); background: var(--hover); }
        .current-paper .title { font-size: 16px; font-weight: 700; }
        .pinned { display: flex; align-items: center; gap: 6px; color: var(--strong-link); font-weight: 700; font-size: 13px; margin-bottom: 6px; }
        .pinned svg { width: 16px; height: 16px; }
        .group-heading { padding: 14px 0 6px; color: var(--muted); font-size: 13px; font-weight: 650; overflow-wrap: anywhere; }
        .title-line { display: flex; align-items: flex-start; gap: 8px; }
        .title { flex: 1; color: var(--ink); font-size: 15px; text-decoration: none; text-underline-offset: 3px; }
        a:hover, .author-button:hover, .venue-button:hover { color: var(--active); text-decoration: underline; }
        .author-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; margin-block: 4px; font-size: 13px; }
        .author-button, .venue-button { min-height: 26px; max-width: 100%; padding: 0; border: 0; background: transparent; color: var(--link); text-align: left; overflow-wrap: anywhere; text-underline-offset: 3px; }
        .author-button:hover, .venue-button:hover { background: transparent; }
        .author-button.first, .author-button.corresponding { padding: 1px 6px; border-radius: 5px; border: 1px solid; font-weight: 600; }
        .author-button.first { color: var(--first); background: var(--first-bg); border-color: var(--first-edge); }
        .author-button.corresponding { color: var(--corresponding); background: var(--corresponding-bg); border-color: var(--corresponding-edge); }
        .author-button.first.corresponding { color: var(--ink); border-color: var(--first-edge); background: linear-gradient(110deg, var(--first-bg) 50%, var(--corresponding-bg) 50%); }
        .author-button .role { margin-inline-start: 2px; vertical-align: super; font-size: 12px; line-height: 0; color: var(--first); font-weight: 700; }
        .author-button .role.corresponding { color: var(--corresponding); }
        .venue-button { font-weight: 550; color: var(--strong-link); vertical-align: baseline; }
        .delete-button { flex: none; display: grid; place-items: center; width: 32px; padding: 0; border-color: transparent; color: var(--muted); }
        .delete-button:hover { color: var(--danger); background: var(--danger-bg); }
        .venue { color: var(--muted); font-weight: 550; font-size: 13px; }
        .author-summary, .venue-summary { padding: 16px 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
        .venue-summary h2 { margin: 2px 0; }
        .venue-summary h2 { margin-bottom: 8px; }
        .info-line { display: flex; flex-wrap: wrap; gap: 0 12px; align-items: baseline; }
        .info-line b { flex: 0 0 auto; }
        .info-line > :last-child { min-width: 0; }
        .info-line a { overflow-wrap: anywhere; }
        .info-line a + a { display: block; }
        .directory-heading { margin: 16px 0 4px; color: var(--muted); font-size: 13px; font-weight: 600; }
        .directory { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(248px, 100%), 1fr)); column-gap: 24px; }
        .directory li { min-width: 0; display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: baseline; column-gap: 8px; border-top: 1px solid var(--line); padding: 4px 0; }
        .directory button { font-size: 13px; min-height: 28px; line-height: 1.45; padding-block: 4px; }
        .schools [data-venue="institution"] { display: grid; grid-template-columns: 18px minmax(0, 1fr); align-items: start; column-gap: 8px; }
        .schools [data-venue="institution"]:not(:has(.unit-crest))::before { content: ''; }
        .schools [data-venue="location"] { grid-column: 1; justify-self: start; padding: 0 0 0 26px; min-height: 22px; color: var(--muted); font-size: 12px; font-weight: 400; }
        .directory .unit-crest { margin: 1px 0 0; }
        .directory-count { color: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; }
        .scholars { grid-template-columns: repeat(auto-fit, minmax(min(175px, 100%), 1fr)); }
        .scholar-button { display: block; justify-self: start; }
        .directory-more { display: block; margin: 6px 0 0; color: var(--strong-link); font-size: 12px; }
        h2 { margin: 0 0 8px; font-size: 19px; }
        .author-summary a, .venue-summary a { color: var(--link); text-underline-offset: 3px; }
        .profile-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; margin-bottom: 8px; }
        .profile-heading h2 { margin: 0; max-width: 100%; }
        .platforms { display: flex; flex-wrap: wrap; gap: 2px; }
        .platform { display: inline-grid; place-items: center; width: 28px; height: 28px; border-radius: 5px; }
        .platform:hover, .platform:focus-visible { background: var(--hover); }
        .platform svg { width: 19px; height: 19px; }
        .unit { position: relative; margin: 6px 0 9px; line-height: 1.5; font-size: 13px; }
        .unit.numbered { padding-inline-start: 17px; }
        .unit sup { position: absolute; top: 1px; left: 0; font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
        .unit .venue-button { min-height: 23px; }
        .unit [data-venue="institution"] { font-weight: 650; color: var(--strong-link); font-size: 14px; }
        .unit-description, .unit-address { color: var(--muted); overflow-wrap: anywhere; }
        .unit-evidence { font-size: 12px; margin-top: 3px; color: var(--muted); }
        .unit-evidence summary { color: var(--strong-link); }
        .unit-evidence p { margin: 6px 0; }
        .publication, .visit-log { font-size: 12px; line-height: 1.45; color: var(--muted); font-variant-numeric: tabular-nums; }
        .publication { margin: 8px 0; }
        .publication-head { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; justify-content: space-between; }
        .timeline-toggle { display: inline-flex; align-items: center; gap: 6px; color: var(--strong-link); background: transparent; min-height: 28px; padding: 2px 4px; border: none; font-size: 12px; }
        .timeline-toggle::after { content: ''; width: 6px; height: 6px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: translateY(-2px) rotate(45deg); }
        .timeline-toggle[aria-expanded="true"]::after { transform: translateY(2px) rotate(225deg); }
        .publication-head .issue-date { margin-left: auto; }
        .duration { color: var(--strong-link); font-weight: 550; }
        .duration strong { margin-inline-start: 6px; color: var(--ink); font-size: 15px; font-weight: 700; }
        .timeline { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); list-style: none; padding: 0; margin: 6px 0 0; max-width: calc(148px * var(--steps)); }
        .milestone { min-width: 0; position: relative; text-align: center; display: grid; grid-template-rows: 1fr 20px auto; }
        .stage { align-self: end; text-wrap: balance; }
        .rail { position: relative; display: flex; align-items: center; justify-content: center; }
        .rail::before { content: ''; position: absolute; height: 1px; background: var(--scroll); width: 100%; right: 50%; }
        .milestone:first-child .rail::before { width: 0; }
        .rail::after, .visit-dot { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--scroll); box-shadow: 0 0 0 3px var(--surface); z-index: 1; }
        .milestone[data-stage="received"] .rail::after, .milestone[data-stage="accepted"] .rail::after { background: var(--link); }
        .milestone time { color: var(--ink); white-space: nowrap; }
        .milestone[data-stage="accepted"] time { color: var(--strong-link); font-weight: 650; }
        .current-paper .timeline-gap { background: var(--hover); }
        .timeline-gap { grid-row: 2 / 3; align-self: center; position: absolute; left: 0; transform: translateX(-50%); background: var(--surface); padding: 0 5px; white-space: nowrap; font-size: 11px; z-index: 2; }
        .visit-log { margin-top: 6px; }
        .visit-entry { display: grid; grid-template-columns: 12px 7em minmax(0, 1fr) auto 14px; gap: 0 6px; min-height: 28px; align-items: center; position: relative; }
        .visit-entry time { color: var(--ink); justify-self: start; letter-spacing: .01em; }
        .visit-dot { justify-self: center; }
        .visit-summary .visit-dot { background: var(--link); }
        .visit-log[open] .visit-entry::before { content: ''; position: absolute; left: 5.5px; top: 0; bottom: 0; width: 1px; background: var(--scroll); }
        .visit-log[open] .visit-summary::before { top: 50%; }
        .visit-log[open] .visit-entry:not(:has(+ .visit-entry))::before { bottom: 50%; }
        .visit-summary { list-style: none; color: var(--muted); }
        .visit-summary::-webkit-details-marker { display: none; }
        summary.visit-summary:hover, summary.visit-summary:hover time { color: var(--active); }
        .visit-count { display: inline-flex; align-items: center; justify-content: end; gap: 5px; font-size: 16px; font-weight: 700; color: var(--strong-link); min-width: 34px; }
        .visit-count svg { width: 15px; height: 15px; color: var(--muted); }
        .visit-toggle { width: 14px; height: 14px; display: grid; place-items: center; }
        .visit-toggle::after { content: ''; width: 6px; height: 6px; border-right: 1.6px solid currentColor; border-bottom: 1.6px solid currentColor; transform: translateY(-2px) rotate(45deg); }
        details[open] .visit-toggle::after { transform: translateY(2px) rotate(225deg); }
        .visit-note { padding-left: 18px; margin-top: 3px; }
        @container panel (max-width: 590px) {
          .timeline { grid-auto-flow: row; grid-template-columns: 12px minmax(0, 1fr) max-content max-content; column-gap: 6px; max-width: none; }
          .milestone { grid-column: 1 / -1; grid-template-columns: subgrid; grid-template-rows: auto; min-height: 28px; text-align: left; align-items: center; }
          .stage { align-self: center; grid-column: 2; }
          .milestone time { grid-column: 3; }
          .rail { grid-column: 1; grid-row: 1; align-self: stretch; }
          .milestone .rail::before, .milestone:first-child .rail::before { width: 1px; height: auto; left: 5.5px; top: 0; bottom: 0; }
          .milestone:first-child .rail::before { top: 50%; }
          .milestone:last-child .rail::before { bottom: 50%; }
          .timeline-gap { position: static; grid-column: 4; grid-row: 1; justify-self: end; transform: none; padding: 0; }
          .visit-entry { grid-template-columns: 12px minmax(0, 1fr) auto 14px; padding-block: 3px; }
          .visit-entry time { grid-column: 2; grid-row: 1; }
          .visit-label { grid-column: 2; grid-row: 2; font-size: 11px; }
          .visit-dot { grid-column: 1; grid-row: 1 / 3; }
          .visit-count { grid-column: 3; grid-row: 1 / 3; }
          .visit-toggle { grid-column: 4; grid-row: 1 / 3; }
        }
        .unit-address .venue-button { font-weight: 450; color: var(--muted); text-decoration: underline dotted var(--scroll); }
        .unit-address .venue-button:hover, .unit [data-venue]:hover { color: var(--active); text-decoration: underline; }
        .unit-crest, .country-flag { display: inline-block; margin-right: 5px; vertical-align: -3px; pointer-events: none; }
        .unit-crest { height: 17px; width: 17px; object-fit: contain; }
        .city-icon { display: inline-flex; color: var(--muted); margin-inline-end: 4px; vertical-align: -.18em; }
        .city-icon svg { width: 1.12em; height: 1.12em; }
        .country-flag { vertical-align: 0; }
        .country-flag svg { display: block; width: 19px; height: 11px; outline: 1px solid #15253621; border-radius: 1px; }
        .author-summary b { font-weight: 600; margin-right: 8px; }
        summary { cursor: pointer; color: var(--link); }
        .more { margin: 12px auto; display: block; }
        .header strong { overflow-wrap: anywhere; }
        @container panel (max-width: 650px) {
          .dav-config { grid-template-columns: 1fr; }
          .browse-controls, .browse-controls:has(label.hidden) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px 8px; }
          .browse-controls:has(label.hidden) .role-control { grid-column: 1 / -1; }
        }
        @container panel (max-width: 480px) {
          .header, .actions, .browse-controls, .settings-page { padding-inline: 12px; gap: 6px; }
          :host(:not([data-library])) .header { flex-wrap: nowrap; }
          .actions button, select { padding-inline: 5px; }
          .actions button { font-size: 12px; }
          .actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .actions [data-action="clear"] { margin-left: 0; }
          .record.current-paper { padding: 12px; }
          .list { padding-inline: 12px; }
        }
        .maximize { display: grid; place-items: center; width: 32px; height: 32px; color: var(--control); border-radius: 7px; }
        .maximize:hover { color: var(--active); background: var(--hover); }
        .settings-open .maximize, .settings-open .library-search, .settings-open .index-tools { display: none; }
        :host([data-library]) { --side: 238px; --side-bg: #f4f7fb; --content-pad: max(36px, (100% - 1040px) / 2); }
        :host([data-library][data-theme="dark"]) { --side-bg: #101823; }
        :host([data-library]) :is(.button, .close, .maximize, .settings-button) { display: none; }
        :host([data-library]) .panel { inset: 0 0 0 var(--side); max-height: none; width: auto; border: none; border-radius: 0; box-shadow: none; }
        .library-side { position: fixed; inset: 0 auto 0 0; width: var(--side); display: flex; flex-direction: column; background: var(--side-bg); color: var(--ink); border-right: 1px solid var(--line); padding: 32px 16px 20px; overflow: auto; }
        .library-brand { display: flex; align-items: center; gap: 10px; margin: 0 12px 32px; font-weight: 700; font-size: 20px; letter-spacing: -.035em; white-space: nowrap; }
        .library-brand svg { width: 32px; height: 32px; flex: none; }
        .library-side nav { display: flex; flex-direction: column; gap: 4px; }
        .nav-label { font-size: 12px; font-weight: 600; color: var(--muted); margin: 20px 12px 6px; }
        .library-side button { display: flex; align-items: center; gap: 12px; width: 100%; padding: 0 13px; min-height: 42px; border: 0; background: transparent; font-size: 14px; font-weight: 500; text-align: start; }
        .library-side button:hover { background: var(--hover); }
        .library-side button[aria-current="page"] { color: var(--active); background: var(--pressed); font-weight: 650; }
        .library-side button svg { flex: none; }
        .library-side [data-pane="settings"] { margin-top: auto; flex: none; }
        .library-local { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: 12px; margin: 16px 12px 0; padding-top: 18px; border-top: 1px solid var(--line); }
        .library-local small { font-size: 12px; margin-left: auto; font-variant-numeric: tabular-nums; }
        :host([data-library]) .header { padding: 30px var(--content-pad) 20px; gap: 16px; }
        :host([data-library]) .header strong { font-size: 26px; line-height: 1.35; letter-spacing: -.025em; }
        .header .view-count { font-size: 15px; font-weight: 500; color: var(--muted); margin-inline-start: 12px; font-variant-numeric: tabular-nums; letter-spacing: 0; }
        .library-search { width: min(350px, 100%); gap: 9px; height: 40px; background: var(--side-bg); padding: 0 12px; border: 1px solid var(--line); border-radius: 9px; }
        .library-search:focus-within { border-color: var(--focus); outline: 2px solid var(--pressed); background: var(--surface); }
        .library-search input { font-size: 14px; min-width: 0; flex: 1; outline: none; border: none; background: transparent; color: var(--ink); }
        .library-search input::placeholder { color: var(--muted); opacity: 1; }
        .library-search kbd { border: 1px solid var(--border); border-radius: 4px; padding: 1px 5px; font-size: 11px; }
        :host([data-library]) .browse-controls, .index-tools { padding: 0 var(--content-pad) 10px; gap: 6px; }
        :host([data-library]) .browse-controls select, .index-tools select { font-size: 13px; }
        .index-tools { display: flex; align-items: center; border-bottom: 1px solid var(--line); }
        .index-tools small { margin-left: auto; font-size: 13px; color: var(--muted); }
        :host([data-library]) .list { flex: 1; padding: 0 var(--content-pad) 48px; counter-reset: entry; }
        :host([data-library]) .record { position: relative; padding: 22px 0 19px 46px; counter-increment: entry; }
        :host([data-library]) .record::before { content: counter(entry, decimal-leading-zero); position: absolute; left: 0; top: 27px; font-size: 13px; font-variant-numeric: tabular-nums; color: var(--muted); }
        :host([data-library]) .title { font-size: 18px; line-height: 1.45; letter-spacing: -.01em; }
        :host([data-library]) .author-row { margin: 7px 0; }
        :host([data-library]) .venue, :host([data-library]) .author-button, :host([data-library]) .venue-button { font-size: 14px; }
        :host([data-library]) .visit-log, :host([data-library]) .publication { margin: 8px 0 0; font-size: 13px; }
        :host([data-library]) .publication-head { justify-content: start; gap: 6px 20px; }
        :host([data-library]) .issue-date { margin-left: 0; }
        :host([data-library]) :is(.settings-page, .actions) { padding-inline: var(--content-pad); }
        :host([data-library]) .setting { padding: 22px 0; font-size: 16px; }
        :host([data-library]) .setting small { font-size: 14px; }
        :host([data-library]) .empty { padding-block: 14vh; font-size: 16px; }
        :host([data-library]) .author-summary, :host([data-library]) .venue-summary { padding-block: 24px; }
        :host([data-library]) h2 { font-size: 22px; }
        .catalog-heading { display: flex; align-items: baseline; gap: 8px; font-size: 16px; margin: 28px 0 0; padding-bottom: 8px; border-bottom: 1px solid var(--border); }
        .catalog-heading:first-child { margin-top: 18px; }
        .catalog-heading span { font-size: 13px; color: var(--muted); font-weight: 500; font-variant-numeric: tabular-nums; }
        .catalog-row { position: relative; display: grid; grid-template-columns: minmax(0,1fr) minmax(0, .85fr) 68px; align-items: center; gap: 18px; padding: 16px 0; border-bottom: 1px solid var(--line); }
        .catalog-row:hover { background: var(--side-bg); }
        .catalog-row button { font-size: 15px; font-weight: 600; line-height: 1.5; justify-self: start; }
        .catalog-row button::after { content: ''; position: absolute; inset: 0; }
        .catalog-row .unit-crest { width: 22px; height: 22px; margin-right: 10px; vertical-align: -5px; }
        .catalog-note { color: var(--muted); font-size: 13px; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
        .catalog-count { text-align: right; color: var(--ink); font-size: 14px; font-variant-numeric: tabular-nums; }
        @media (min-width: 1260px) {
          :host([data-library]) .record { display: grid; grid-template-columns: minmax(0,1fr) 340px; gap: 0 22px; }
          :host([data-library]) .record > :is(.title-line,.author-row,.venue) { grid-column: 1 / -1; }
          :host([data-library]) .visit-log { grid-column: 2; }
          :host([data-library]) .visit-entry { grid-template-columns: 12px 6.3em minmax(0,1fr) auto 14px; column-gap: 4px; }
        }
        @media (max-width: 980px) {
          :host([data-library]) { --side: 74px; --content-pad: 24px; }
          .library-side { padding-inline: 10px; }
          .library-side button { justify-content: center; }
          .library-side :is(span, .nav-label, .library-local) { display: none; }
          .library-brand { margin-inline: auto; }
        }
        @media (max-width: 700px) {
          :host([data-library]) { --side: 0px; --content-pad: 16px; }
          :host([data-library]) .panel { top: 58px; }
          .library-side { padding: 8px; inset: 0 0 auto; height: 58px; width: auto; flex-direction: row; align-items: center; border: 0; border-bottom: 1px solid var(--line); }
          .library-brand { display: none; }
          .library-side nav { flex-direction: row; gap: 2px; flex: 1; }
          .library-side button { width: auto; flex: 1; min-width: 36px; padding: 0 6px; }
          .library-side [data-pane="settings"] { margin: 0; }
          :host([data-library]) .header { padding-block: 16px 12px; gap: 10px; }
          :host([data-library]) .header strong { font-size: 21px; }
          .library-search { width: 100%; order: 4; }
          .library-search kbd { display: none; }
          :host([data-library]) .record { padding-left: 0; }
          :host([data-library]) .record::before { display: none; }
          .catalog-row { grid-template-columns: minmax(0,1fr) auto; gap: 2px 12px; }
          .catalog-note { grid-column: 1; grid-row: 2; }
          .catalog-count { grid-column: 2; grid-row: 1 / 3; }
        }
      </style>
      <div class="launcher">
      <button type="button" class="button" aria-expanded="false" aria-controls="history">
        <svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
          <title>Paper Trail</title>
          <defs>
            <linearGradient id="blue" x2="0" y2="1">
              <stop stop-color="#53acff"/>
              <stop offset="1" stop-color="#0767df"/>
            </linearGradient>
          </defs>
          <rect width="96" height="96" rx="28.8" fill="url(#blue)"/>
          <path fill="#fff" d="M77 16C31 17 12 33 42 49S61 67 17 80C66 79 86 62 56 46S35 29 77 16Z"/>
          <circle fill="#fff" cx="26" cy="57" r="5.5"/>
        </svg>
      </button>
      </div>
      <section class="panel hidden" id="history" role="dialog" aria-labelledby="heading">
        <div data-resize="left" role="separator" aria-orientation="vertical"></div>
        <div data-resize="top" role="separator" aria-orientation="horizontal"></div>
        <div data-resize="corner" role="group"></div>
        <div class="header">
          <strong id="heading" data-label="heading"></strong>
          <button type="button" class="author-back hidden" data-label="back"></button>
          <strong id="settings-heading" class="settings-only" data-label="settings"></strong>
          <button type="button" class="settings-only settings-back" data-label="previous"></button>
          <a class="zotero-indicator" role="button" tabindex="0" aria-controls="settings-page" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6"><path d="M4 3.5h12L4 16.5h10"/></svg><span class="sr-only"></span></a>
          <a class="maximize" target="_blank" rel="noopener noreferrer" href="${LIBRARY_URL}">${libraryIcon('maximize')}</a>
          <button type="button" class="settings-button" aria-controls="settings-page"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M10 2h4l.5 2.3 1.2.5 2-1.2 2.7 2.7-1.2 2 .5 1.2L22 10v4l-2.3.5-.5 1.2 1.2 2-2.7 2.7-2-1.2-1.2.5L14 22h-4l-.5-2.3-1.2-.5-2 1.2-2.7-2.7 1.2-2-.5-1.2L2 14v-4l2.3-.5.5-1.2-1.2-2 2.7-2.7 2 1.2 1.2-.5Z"/><circle cx="12" cy="12" r="3.5"/></svg></button>
          <button type="button" class="close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M4 4l10 10M14 4 4 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>
        </div>
        <section id="settings-page" class="settings-only settings-page" aria-labelledby="settings-heading">
          <label class="setting"><span data-label="appearance"></span><select id="preference-theme"><option value="auto" data-label="auto"></option><option value="light" data-label="light"></option><option value="dark" data-label="dark"></option></select></label>
          <label class="setting"><span data-label="language"></span><select id="preference-language"><option value="auto" data-label="auto"></option><option value="zh">简体中文</option><option value="en">English</option></select></label>
          <label class="setting"><span id="auto-open-label" data-label="autoOpen"></span><input id="preference-auto-open" type="checkbox" aria-labelledby="auto-open-label" aria-describedby="auto-open-help"><small id="auto-open-help" data-label="autoOpenHelp"></small></label>
          <label class="setting"><span data-label="onlineIcons"></span><input id="preference-icons" type="checkbox" aria-describedby="icon-privacy"><small id="icon-privacy" data-label="iconPrivacy"></small></label>
          <div class="setting" id="zotero-setting">
            <label for="preference-zotero" data-label="zoteroScope"></label>
            <select id="preference-zotero" aria-describedby="zotero-help">
              <option value="personal" data-label="zoteroPersonal"></option>
              <option value="groups" data-label="zoteroGroups"></option>
              <option value="off" data-label="zoteroOff"></option>
            </select>
            <div class="zotero-status">
              <div role="status" aria-atomic="true"><span class="zotero-state"></span><time></time><span id="zotero-help"></span></div>
              <button type="button"></button>
              <button type="button" class="zotero-test" data-label="zoteroTest" hidden></button>
            </div>
          </div>
          <div class="setting dav-setting" id="dav-setting">
            <strong data-label="davTitle"></strong>
            <span class="dav-status" role="status"></span>
            ${libraryMode ? `
              <small data-label="davHelp"></small>
              <small class="dav-folder hidden"></small>
              <div class="dav-config">
                <label><span data-label="davServer"></span><input id="dav-server" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://dav.example.org/PaperTrail/"></label>
                <label><span data-label="davAccount"></span><input id="dav-account" type="text" autocomplete="off" spellcheck="false"></label>
                <label><span data-label="davPassword"></span><input id="dav-secret" type="password" autocomplete="new-password"></label>
                <div class="dav-actions"><button type="button" data-label="davSave"></button></div>
              </div>
              <div class="dav-actions dav-connected hidden"><button type="button" data-label="davSync"></button><button type="button" data-label="davDisconnect"></button></div>` :
              `<a class="dav-library-link" target="_blank" rel="noopener noreferrer" href="${DAV_SETUP_URL}" data-label="davOpenLibrary"></a>`}
          </div>
        </section>
        <div class="browse-controls">
          <label>${libraryIcon('sort')}<span class="sr-only" data-label="sort"></span><select class="sort"><option value="recent" data-label="recent"></option><option value="count" data-label="count"></option><option value="processing" data-label="processing"></option><option value="journal" data-label="journal"></option></select></label>
          <label>${libraryIcon('order')}<span class="sr-only" data-label="order"></span><select class="direction"><option value="desc" data-label="desc"></option><option value="asc" data-label="asc"></option></select></label>
          <label>${libraryIcon('group')}<span class="sr-only" data-label="group"></span><select class="group"><option value="none" data-label="none"></option><option value="year" data-label="year"></option><option value="journal" data-label="journal"></option><option value="publisher" data-label="publisher"></option><option value="author" data-label="author"></option></select></label>
          <label class="role-control">${libraryIcon('author')}<span class="sr-only" data-label="role"></span><select class="role-filter"><option value="all" data-label="allRoles"></option><option value="first" data-label="first"></option><option value="corresponding" data-label="corresponding"></option><option value="both" data-label="both"></option></select></label>
        </div>
        <div class="list"></div>
        <div class="actions">
          <button type="button" data-action="excel" data-label="excel"></button>
          <button data-action="csv" data-label="csv"></button>
          <button data-action="json" data-label="json"></button>
          <button data-action="clear" data-label="clear"></button>
        </div>
      </section>
      <div class="toast hidden" role="status"></div>
    `;
    document.body.appendChild(host);

    const button = shadow.querySelector('.button');
    // One observer per panel; queued work follows scroll and never starts in a hidden view.
    const schoolJobs = new WeakMap();
    const visibleSchools = new Set();
    let schoolObserver, cacheBySchool, schoolLoads = 0;
    function resetSchools() {
      schoolObserver?.disconnect();
      visibleSchools.clear();
      cacheBySchool = null;
    }
    function loadSchools() {
      while (visibleSchools.size && schoolLoads < 3) {
        const [target] = visibleSchools;
        visibleSchools.delete(target);
        schoolObserver?.unobserve(target);
        if (!target.isConnected || settingsState || panel.classList.contains('hidden') || !onlineLogos()) continue;
        const job = schoolJobs.get(target);
        if (!job) continue;
        schoolJobs.delete(target);
        delete target.dataset.loadSchool;
        schoolLoads++;
        job().finally(() => { schoolLoads--; loadSchools(); });
      }
    }
    function watchSchools() {
      const targets = list.querySelectorAll('[data-load-school]');
      if (!targets.length) return;
      if (typeof window.IntersectionObserver === 'function') {
        schoolObserver ??= new window.IntersectionObserver((entries) => {
          for (const { target, isIntersecting } of entries) {
            if (isIntersecting) visibleSchools.add(target);
            else visibleSchools.delete(target);
          }
          loadSchools();
        }, { root: list });
        for (const target of targets) schoolObserver.observe(target);
      } else {
        for (const target of targets) visibleSchools.add(target);
        loadSchools();
      }
    }
    const decorate = (target, type, label, context) => {
      const { unit, kind } = context;
      const key = type === 'institution' && unit && unitKey(unit);
      if (key && !cacheBySchool) cacheBySchool = new Map(readCrests().map((entry) => [entry.key, entry]));
      const cached = key && cacheBySchool.get(key);
      const showName = (labels) => {
        const shown = displayName(type, label, text === messages.zh ? 'zh' : 'en', { ...context, labels });
        if (target.lastChild?.nodeType === 3) target.lastChild.nodeValue = shown;
        else target.append(shown);
        if (shown !== label) target.title = label;
        if (target.matches('button')) target.setAttribute('aria-label', `${text[type]}: ${shown}`);
      };
      showName(cached?.labels);
      if (type === 'institution') {
        const bundled = bundledSchools.get(schoolNames(label, context.country)?.en);
        const src = bundled?.icon || localLogo(unit?.logo) || localLogo(cached?.icon);
        const website = bundled?.website || cached?.website;
        if (website) context.onSite?.(website);
        const needSite = Boolean(context.onSite && !website && !unit?.url && (!cached || (cached.icon && !('website' in cached))));
        const load = key && (!src && !cached || needSite) && onlineLogos() && lookupName(unit);
        if (!src && !load) return;
        const crest = el('img', 'unit-crest');
        crest.alt = '';
        if (src) crest.src = src;
        else crest.style.visibility = 'hidden';
        target.prepend(crest);
        if (load) {
          target.dataset.loadSchool = '';
          schoolJobs.set(target, async () => {
            const icon = await institutionIcon(unit, needSite);
            if (!target.isConnected) return;
            const entry = readCrests().find((item) => item.key === key);
            showName(entry?.labels);
            if (entry?.website) context.onSite?.(entry.website);
            if (!icon && !src) { crest.remove(); return; }
            crest.src = src || icon;
            crest.style.visibility = '';
          });
        }
      }
      if (type === 'location' && kind === 'city') {
        const icon = el('span', 'city-icon');
        icon.innerHTML = libraryIcon('city');
        target.prepend(icon);
      }
      if (type !== 'location' || kind !== 'country') return;
      const country = countryInfo(label);
      if (country?.name !== label) return;
      const art = flagArt(country.code);
      if (!art) return; // Regional indicator pairs can render as two letters on Windows.
      const flag = el('span', 'country-flag');
      flag.setAttribute('aria-hidden', 'true');
      flag.innerHTML = `<svg viewBox="0 0 24 13">${art}</svg>`;
      target.prepend(flag);
    };
    const panel = shadow.querySelector('.panel');
    const list = shadow.querySelector('.list');
    const toast = shadow.querySelector('.toast');
    let toastTimer = null;
    const sort = shadow.querySelector('.sort');
    const group = shadow.querySelector('.group');
    const close = shadow.querySelector('.close');
    const authorBack = shadow.querySelector('.author-back');
    const settingsButton = shadow.querySelector('.settings-button');
    const settingsBack = shadow.querySelector('.settings-back');
    const themeChoice = shadow.querySelector('#preference-theme');
    const languageChoice = shadow.querySelector('#preference-language');
    const autoChoice = shadow.querySelector('#preference-auto-open');
    const updateLayout = libraryMode ? null : setupPanelLayout(panel, button);
    let offeredToken = -1;
    const iconChoice = shadow.querySelector('#preference-icons');
    const zoteroChoice = shadow.querySelector('#preference-zotero');
    const zoteroStatus = shadow.querySelector('.zotero-status');
    const zoteroRefresh = zoteroStatus.querySelector('button');
    const zoteroTest = zoteroStatus.querySelector('.zotero-test');
    const zoteroIndicator = shadow.querySelector('.zotero-indicator');
    const zoteroTime = zoteroStatus.querySelector('time');
    const zoteroHelp = zoteroStatus.querySelector('#zotero-help');
    const davSetting = shadow.querySelector('#dav-setting');
    const davServer = shadow.querySelector('#dav-server');
    const davAccount = shadow.querySelector('#dav-account');
    const davSecret = shadow.querySelector('#dav-secret');
    const davSave = davSetting.querySelector('[data-label="davSave"]');
    const davSync = davSetting.querySelector('[data-label="davSync"]');
    const davDisconnect = davSetting.querySelector('[data-label="davDisconnect"]');
    const davStatusNode = davSetting.querySelector('.dav-status');
    let settingsState = null;
    const menuItems = new Map();
    const browserTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
    const direction = shadow.querySelector('.direction');
    const roleFilter = shadow.querySelector('.role-filter');
    const trail = [];
    const maximize = shadow.querySelector('.maximize');
    let pane = 'papers';
    let search, sidebar, indexTools, indexOrder, searchTimer;
    let directoryGeneration = -1;
    const directories = new Map();
    const paperKeys = new WeakMap();
    let detail = null;
    let limit = 80;
    const el = (tag, cls, content) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (content) node.textContent = content;
      return node;
    };

    function syncZotero() {
      const state = zoteroConnection(zoteroChoice.value);
      const disabled = state === 'off' || state === 'unsupported';
      const result = disabled ? null : zoteroCheck;
      const label = text.zoteroStates[state];
      const status = zoteroStatus.querySelector('.zotero-state');
      status.dataset.state = zoteroIndicator.dataset.state = state;
      status.textContent = zoteroIndicator.querySelector('.sr-only').textContent = label;
      const checkedAt = result?.probe?.checkedAt || result?.checkedAt;
      const stamp = checkedAt && new Date(checkedAt);
      zoteroTime.hidden = !stamp;
      zoteroTime.textContent = stamp ? `${text.zoteroChecked} ${stamp.toLocaleTimeString(text === messages.zh ? 'zh-CN' : 'en')}` : '';
      if (stamp) zoteroTime.dateTime = stamp.toISOString();
      else zoteroTime.removeAttribute('datetime');
      const help = result?.probe && (state !== 'connected' || !['matched', 'missing', 'incomplete'].includes(result.status))
        ? state : result?.status || state;
      zoteroHelp.textContent = text.zoteroHelp[help];
      // One fixed-size control: an item link on a match, otherwise a settings button.
      const href = !libraryMode && result?.recordKey === trackedRecord?.key && result?.href;
      zoteroIndicator.classList.toggle('zotero-link', Boolean(href));
      if (href) {
        zoteroIndicator.href = href;
        zoteroIndicator.removeAttribute('role');
        zoteroIndicator.removeAttribute('aria-controls');
        button.dataset.match = result.status;
      } else {
        zoteroIndicator.removeAttribute('href');
        zoteroIndicator.setAttribute('role', 'button');
        zoteroIndicator.setAttribute('aria-controls', 'settings-page');
        delete button.dataset.match;
      }
      const action = href ? text.zoteroOpen : text.settings;
      zoteroIndicator.title = [label, action, zoteroTime.textContent].filter(Boolean).join(' · ');
      zoteroIndicator.setAttribute('aria-label', `${label} · ${action}`);
      const hint = [href && text.quickZotero, text.moveIcon].filter(Boolean).join(' ');
      button.title = `${text.open} · ${hint}`;
      button.setAttribute('aria-description', hint);
      zoteroRefresh.textContent = result?.recordKey ? text.zoteroRefresh : text.zoteroTest;
      zoteroRefresh.hidden = disabled;
      zoteroRefresh.disabled = disabled || state === 'checking';
      zoteroTest.hidden = !result?.recordKey;
      zoteroTest.disabled = disabled || state === 'checking';
    }

    const external = (href, label) => {
      if (!href) return el('span', '', label);
      const link = el('a', '', label);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      return link;
    };
    const venueButton = (type, label, context = {}) => {
      const button = el('button', 'venue-button');
      button.dataset.venue = type;
      button.dataset.original = label;
      if (context.kind) button.dataset.kind = context.kind;
      if (context.country) button.dataset.country = context.country;
      decorate(button, type, label, context);
      return button;
    };
    const focusKey = ({ dataset }) => JSON.stringify([dataset.original, dataset.kind, dataset.country, dataset.paperKey, dataset.authorIndex]);
    function summaryButton(selector, key) {
      return Array.from(list.querySelectorAll(selector)).find((button) => !button.closest('.record') && focusKey(button) === key);
    }
    function addressLine(unit) {
      const address = el('div', 'unit-address');
      const area = unit.locations.find((p) => p.kind !== 'country');
      const country = unit.locations.find((p) => p.kind === 'country');
      if (unit.locality) address.append(venueButton('location', unit.locality, { kind: 'city', country: unitCountry(unit) }), area ? ', ' : '');
      if (area) address.append(venueButton('location', placeLabel(area, unit), affiliationTarget(unit, area)));
      if (unit.postal) address.append(` ${unit.postal}`);
      if (country) address.append(address.textContent ? ' · ' : '', venueButton('location', country.name, affiliationTarget(unit, country)));
      return address;
    }

    function directory(section, title, kind, entries, makeButton) {
      if (!entries.length) return;
      const heading = el('h3', 'directory-heading', `${title} (${entries.length})`);
      const grid = el('ul', `directory ${kind}`);
      const makeItem = (entry) => {
        const item = el('li');
        const count = el('span', 'directory-count', String(entry.count));
        count.title = text.paperCount(entry.count);
        const link = makeButton(entry);
        link.setAttribute('aria-description', count.title);
        item.append(link, count);
        if (kind === 'schools' && detail.kind === 'country') {
          const area = entry.unit.locations.find((p) => p.kind !== 'country');
          if (area) item.append(venueButton('location', placeLabel(area, entry.unit), affiliationTarget(entry.unit, area)));
        }
        return item;
      };
      const batch = 12;
      const more = el('button', 'directory-more');
      const append = (end) => {
        const items = entries.slice(grid.childElementCount, end);
        grid.append(...items.map(makeItem));
        more.hidden = grid.childElementCount === entries.length;
        more.textContent = `${text.more} (${grid.childElementCount}/${entries.length})`;
        more.setAttribute('aria-label', `${title}: ${more.textContent}`);
      };
      append(detail.shown?.[kind] || batch);
      section.append(heading, grid);
      if (!more.hidden) section.append(more);
      more.onclick = () => {
        const start = grid.childElementCount;
        append(start + batch);
        (detail.shown ??= {})[kind] = grid.childElementCount;
        if (more.hidden) more.remove();
        if (kind === 'schools') watchSchools();
        grid.children[start]?.querySelector('button')?.focus({ preventScroll: true });
      };
    }

    const renderVenue = (rows, affiliation) => {
      const { type, label } = detail;
      const section = el('section', 'venue-summary');
      const title = el('h2');
      section.append(el('div', 'meta', text[type]), title);
      const line = (caption, value) => {
        const field = el('div', 'meta info-line');
        field.append(el('b', '', caption), value);
        section.append(field);
      };
      const urls = affiliation?.sites || rows.map((row) => row[`${type}Url`]);
      const links = unique(urls.filter((href) => /^https?:\/\//i.test(href)).map(webLink));
      let onSite;
      if (type === 'institution') {
        const site = el('div', 'school-site', text.siteMissing);
        onSite = (value) => {
          const href = /^https?:\/\//i.test(value) && webLink(value);
          if (href) site.replaceChildren(external(href, href));
        };
        if (links.length) site.replaceChildren(...links.map((url) => external(url, url)));
        line(text.official, site);
        const addresses = el('div');
        for (const unit of affiliation.addresses) {
          const address = addressLine(unit);
          if (address.textContent) addresses.append(address);
        }
        if (addresses.childElementCount) line(text.campus, addresses);
      } else {
        for (const href of links) line(text.website, external(href, new URL(href).hostname));
      }
      decorate(title, type, label, { ...detail, unit: affiliation?.unit, onSite });
      if (affiliation?.parent) line(text.country, venueButton('location', affiliation.parent.label, affiliation.parent));
      if (type === 'location') directory(section, text.institutions, 'schools', affiliation.related,
        (peer) => venueButton('institution', peer.label, peer));
      if (affiliation) directory(section, text.scholars, 'scholars', affiliation.scholars, ({ row, author, index }) => {
        const link = el('button', 'author-button scholar-button', author.name);
        link.dataset.authorIndex = String(index);
        link.dataset.paperKey = row.key;
        link.title = row.title || text.untitled;
        return link;
      });
      return section;
    };
    const timelineChoices = new Map();
    const publicationTimeline = (row) => {
      const entries = timelineEntries(row);
      if (!entries.length) return null;
      const section = el('section', 'publication');
      section.setAttribute('aria-label', text.timeline);
      const header = el('div', 'publication-head');
      const duration = processingDays(row);
      if (duration !== null) {
        const total = el('span', 'duration', text.duration);
        total.append(el('strong', '', text.days(duration)));
        header.append(total);
      }
      const publication = ['publishedDate', 'versionOfRecordDate', 'availableOnlineDate'].find((key) => row[key]);
      if (publication) header.append(el('span', 'issue-date', `${text[publication.slice(0, -4)]} ${row[publication]}`));
      section.append(header);
      if (entries.length === 1 && publication === entries[0].field) return section;
      const expanded = timelineChoices.get(row.key) ?? (trackedRecord?.key === row.key);
      const toggle = el('button', 'timeline-toggle', text.timeline);
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.setAttribute('aria-label', `${text.timeline}: ${row.title || text.untitled}`);
      header.append(toggle);
      if (!expanded) return section;
      if (entries.length === 1) {
        const [{field, date}] = entries;
        section.append(el('span', 'single-date', `${text[field.slice(0, -4)]} ${date}`));
        return section;
      }
      const steps = el('ol', 'timeline');
      steps.style.setProperty('--steps', String(entries.length));
      for (const { field, date, gap } of entries) {
        const stage = field.slice(0, -4);
        const step = el('li', 'milestone');
        step.dataset.stage = stage;
        const rail = el('span', 'rail');
        if (gap !== null) step.append(el('span', 'timeline-gap', `+${text.days(gap)}`));
        const stamp = el('time', '', date);
        if (isoDate(date) || /^\d{4}$/.test(date)) stamp.dateTime = date;
        step.append(el('span', 'stage', text[stage]), rail, stamp);
        steps.append(step);
      }
      section.append(steps);
      return section;
    };

    const visitLog = (row) => {
      const times = visitTimeline(row);
      const count = Number(row.visitCount) || times.length || 1;
      const expandable = times.length > 1;
      const log = el(expandable ? 'details' : 'div', 'visit-log');
      const entry = (value, label, first) => {
        const line = el(first && expandable ? 'summary' : 'div', first ? 'visit-entry visit-summary' : 'visit-entry');
        const stamp = el('time', '', localIsoTime(value) || text.unknown);
        if (value) { stamp.dateTime = value; stamp.title = value; }
        line.append(el('span', 'visit-dot'), el('span', 'visit-label', label), stamp);
        return line;
      };
      const recent = entry(times[0], text.lastOpened, true);
      const number = el('span', 'visit-count');
      number.title = text.visits(count);
      number.setAttribute('role', 'img');
      number.setAttribute('aria-label', number.title);
      number.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8a7.6 7.6 0 1 1 1 6M2.5 3.8V8h4.2M10 6v4l3 2"/></svg>';
      number.append(String(count));
      recent.append(number);
      if (expandable) recent.append(el('span', 'visit-toggle'));
      log.append(recent);
      for (let i = 1; i < times.length; i++) {
        const first = i === times.length - 1 && times[i] === isoTime(row.firstSeenAt);
        log.append(entry(times[i], first ? text.firstOpened : text.earlier, false));
      }
      if (times.length && times.length < count) log.append(el('div', 'visit-note', text.knownVisits(times.length)));
      return log;
    };

    function markRoles(button, author, index, sharedFirst, sharedContact) {
      const roles = [];
      const add = (kind, symbol, label) => {
        button.classList.add(kind);
        const mark = el('sup', `role ${kind}`, symbol);
        mark.setAttribute('aria-hidden', 'true');
        button.append(mark);
        roles.push(label);
      };
      if (hasRole(author, index, 'first')) add('first', '†', sharedFirst ? text.coFirst : text.firstAuthor);
      if (hasRole(author, index, 'corresponding')) add('corresponding', '*', sharedContact ? text.coCorresponding : text.correspondingAuthor);
      if (!roles.length) return;
      button.title = roles.join(' · ');
      button.setAttribute('aria-label', `${author.name} · ${button.title}`);
    }

    const renderRecord = (row) => {
      const item = el('article', 'record');
      item.dataset.key = row.key;
      if (trackedRecord?.key === row.key) {
        item.classList.add('current-paper');
        item.setAttribute('aria-current', 'page');
        const pin = el('div', 'pinned');
        pin.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m14 3 7 7-3 1-4 5-1 4-9-9 4-1 5-4zM8.5 15.5 3 21"/></svg>';
        pin.append(text.current);
        item.append(pin);
      }
      const line = el('div', 'title-line');
      const title = external(paperHref(row), row.title || text.untitled);
      title.className = 'title';
      const remove = el('button', 'delete-button');
      remove.dataset.deleteKey = row.key;
      remove.title = text.delete;
      remove.setAttribute('aria-label', `${text.delete}: ${row.title || text.untitled}`);
      remove.innerHTML = '<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8.5 8v6m3-6v6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      line.append(title, remove);
      const byline = el('div', 'author-row');
      const authors = displayAuthors(row);
      const sharedFirst = authors.some((author, i) => i > 0 && hasRole(author, i, 'first'));
      const sharedContact = authors.filter((author) => author.isCorrespondingAuthor).length > 1;
      authors.forEach((author, i) => {
        if (detail?.type !== 'author' && !hasRole(author, i, roleFilter.value)) return;
        const button = el('button', 'author-button', author.name);
        button.dataset.authorIndex = String(i);
        markRoles(button, author, i, sharedFirst, sharedContact);
        byline.append(button);
      });
      if (!byline.childElementCount) byline.textContent = text.noAuthors;
      const venue = el('div', 'venue');
      for (const type of Object.keys(venueNodes)) {
        if (!row[type]) continue;
        if (venue.childElementCount) venue.append(' · ');
        venue.append(venueButton(type, row[type]));
      }
      item.append(line, byline);
      if (venue.childElementCount) item.append(venue);
      const publication = publicationTimeline(row);
      if (publication) item.append(publication);
      item.append(visitLog(row));
      return item;
    };

    const renderProfile = (group) => {
      const { info, units } = authorSummary(group);
      const summary = el('section', 'author-summary');
      const heading = el('div', 'profile-heading');
      heading.append(el('h2', '', info.name));
      const icons = el('div', 'platforms');
      for (const {type, href, label, identifier} of profileLinks(info)) {
        const link = external(href, '');
        link.className = 'platform';
        link.dataset.platform = type;
        link.title = identifier;
        link.setAttribute('aria-label', `${label}: ${identifier}`);
        link.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">${platformArt[type]}</svg>`;
        icons.append(link);
      }
      if (icons.childElementCount) heading.append(icons);
      summary.append(heading);
      const field = (label, entries) => {
        if (!entries.length) return;
        const line = el('div', 'meta');
        line.append(el('b', '', label));
        entries.forEach((entry, i) => {
          if (i) line.append(' · ');
          line.append(entry);
        });
        summary.append(line);
      };
      field(text.aliases, info.aliases);
      if (units.length) summary.append(el('b', 'meta', text.affiliations));
      units.forEach(({unit, evidence}, i) => {
        const block = el('div', units.length > 1 ? 'unit numbered' : 'unit');
        if (units.length > 1) block.append(el('sup', '', String(i + 1)));
        block.append(venueButton('institution', unit.name, affiliationTarget(unit)));
        if (unit.description) block.append(el('div', 'unit-description', unit.description));
        const address = addressLine(unit);
        if (address.textContent) block.append(address);
        if (group.refs.length > 1) {
          const sources = el('details', 'unit-evidence');
          sources.append(el('summary', '', text.addressEvidence(new Set(evidence.map((e) => e.ref.row.key)).size)));
          const site = JSON.stringify([unitKey(unit), unit.locality, unit.postal, unit.locations.map((p) => p.name)]);
          const expanded = detail.expandedUnits;
          const showSources = () => {
            if (!sources.open) { expanded.delete(site); return; }
            expanded.add(site);
            if (sources.childElementCount > 1) return;
            for (const {ref: {row, author}, unit: original} of evidence) {
              const note = el('p');
              note.append(external(paperHref(row), row.title || text.untitled));
              const raw = values(author.affiliations).flatMap(affiliationEntries).filter((s) => {
                const candidate = normalizeAffiliation(s);
                return candidate && unitKey(candidate) === unitKey(original) &&
                  addressKey(directoryPlaces(candidate).map((p) => placeLabel(p, candidate)).join(' ')) ===
                  addressKey(directoryPlaces(original).map((p) => placeLabel(p, original)).join(' '));
              });
              for (const line of unique([original.raw, ...raw])) note.append(el('br'), line);
              sources.append(note);
            }
          };
          sources.addEventListener('toggle', showSources);
          if (expanded.has(site)) { sources.open = true; showSources(); }
          block.append(sources);
        }
        summary.append(block);
      });
      field(text.profileAffiliations, info.profileAffiliations || []);
      for (const key of ['roles', 'subjects']) field(text[key], info[key]);
      if (detail.author.contribution) field(text.contribution, [detail.author.contribution]);
      field(text.emails, info.emails.map((email) => external(`mailto:${email}`, email)));
      if (!identityKeys(info).length) summary.append(el('div', 'meta', text.noProfile));
      return summary;
    };

    const controlSelector = (target) => {
      if (target.dataset.venue) return `[data-venue="${target.dataset.venue}"]`;
      if (target.matches('.timeline-toggle')) return '.timeline-toggle';
      if (target.dataset.authorIndex != null) return `[data-author-index="${target.dataset.authorIndex}"]`;
      return target.matches('.delete-button') ? '.delete-button' : target.matches('summary') ? 'summary' : '.title';
    };

    // Reconcile only the changed rows. Each coauthor group can show the same paper.
    const updateList = (nodes, preserve) => {
      const scroll = list.scrollTop;
      const panelScroll = panel.scrollTop;
      const edge = list.getBoundingClientRect().top;
      const old = new Map();
      const anchors = [];
      const focus = shadow.activeElement;
      const focused = focus?.closest('.record');
      if (preserve) {
        for (const node of list.querySelectorAll('.record')) {
          old.set(node.dataset.viewId, node);
          const box = node.getBoundingClientRect();
          if (box.bottom > edge && anchors.length < 3) anchors.push([node.dataset.viewId, box.top - edge]);
        }
      }
      const next = new Map();
      const occurrence = new Map();
      let cursor = list.firstChild;
      for (let node of nodes) {
        const key = node.dataset.key;
        if (key) {
          const number = occurrence.get(key) || 0;
          occurrence.set(key, number + 1);
          const id = JSON.stringify([key, number]);
          node.dataset.viewId = id;
          const prior = old.get(id);
          const log = node.querySelector('details.visit-log');
          if (log && prior?.querySelector('details.visit-log[open]')) log.open = true;
          if (prior?.isEqualNode(node)) node = prior;
          next.set(id, node);
        }
        // A directory with more entries has a handler bound to this snapshot.
        if (cursor === node || (!key && !node.querySelector('.directory-more, .unit-evidence') && cursor?.isEqualNode(node))) cursor = cursor.nextSibling;
        else list.insertBefore(node, cursor);
      }
      while (cursor) { const rest = cursor.nextSibling; cursor.remove(); cursor = rest; }
      if (preserve && focused && shadow.activeElement !== focus) {
        next.get(focused.dataset.viewId)?.querySelector(controlSelector(focus))?.focus({ preventScroll: true });
      } else if (preserve && focus?.matches('a') && !focus.isConnected) {
        Array.from(list.querySelectorAll('a')).find((a) => a.href === focus.href)?.focus({ preventScroll: true });
      } else if (preserve && (focus?.dataset.venue || focus?.dataset.paperKey) && !focus.isConnected) {
        summaryButton(controlSelector(focus), focusKey(focus))?.focus({ preventScroll: true });
      }
      panel.scrollTop = preserve ? panelScroll : 0;
      const anchor = anchors.find(([id]) => next.has(id));
      if (scroll && anchor) {
        list.scrollTop += next.get(anchor[0]).getBoundingClientRect().top - list.getBoundingClientRect().top - anchor[1];
      } else list.scrollTop = preserve ? scroll : 0;
    };

    function setupLibrary() {
      document.title = 'Paper Trail';
      const logo = button.querySelector('svg').cloneNode(true);
      const favicon = document.createElement('link');
      favicon.rel = 'icon';
      favicon.href = `data:image/svg+xml,${encodeURIComponent(logo.outerHTML)}`;
      document.head.append(favicon);
      panel.setAttribute('role', 'main');
      sidebar = el('aside', 'library-side');
      const brand = el('div', 'library-brand');
      brand.append(logo, el('span', '', 'Paper Trail'));
      const nav = el('nav');
      sidebar.append(brand, nav);
      for (const kind of Object.keys(text.panes)) {
        if (kind === 'author') nav.append(el('div', 'nav-label'));
        const control = el('button');
        control.dataset.pane = kind;
        if (kind === 'settings') control.append(settingsButton.querySelector('svg').cloneNode(true));
        else control.innerHTML = libraryIcon(kind);
        control.append(el('span'));
        control.addEventListener('click', () => selectPane(kind));
        (kind === 'settings' ? sidebar : nav).append(control);
      }
      const storage = el('div', 'library-local');
      storage.innerHTML = libraryIcon('storage');
      storage.append(el('span'), el('small'));
      sidebar.append(storage);
      shadow.insertBefore(sidebar, panel);
      const bar = el('label', 'library-search');
      bar.innerHTML = libraryIcon('search');
      search = el('input');
      search.type = 'search';
      search.autocomplete = 'off';
      search.spellcheck = false;
      search.setAttribute('aria-keyshortcuts', 'Control+k Meta+k');
      bar.append(search, el('kbd', '', 'Ctrl K'));
      panel.querySelector('.header').append(bar);
      indexTools = el('div', 'index-tools hidden');
      indexOrder = el('select');
      for (const key of ['byPapers', 'byName', 'byVisit']) {
        const option = el('option');
        option.value = key;
        indexOrder.append(option);
      }
      indexTools.append(indexOrder, el('small'));
      panel.insertBefore(indexTools, list);
      search.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(resetList, 100);
      });
      indexOrder.addEventListener('change', resetList);
      document.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          if (settingsState) leaveSettings();
          search.focus();
          search.select();
        }
      });
    }

    function selectPane(kind) {
      clearTimeout(searchTimer);
      if (kind === 'settings') return openSettings();
      if (settingsState) leaveSettings(false);
      pane = kind;
      detail = null;
      trail.length = 0;
      search.value = '';
      roleFilter.value = 'all';
      group.value = 'none';
      resetList();
    }

    function libraryChrome() {
      const active = settingsState ? 'settings' : detail?.type || pane;
      for (const control of sidebar.querySelectorAll('[data-pane]')) {
        const kind = control.dataset.pane;
        const label = text.panes[kind];
        control.title = label;
        control.setAttribute('aria-label', label);
        control.querySelector('span').textContent = label;
        if (active === kind) control.setAttribute('aria-current', 'page');
        else control.removeAttribute('aria-current');
      }
      sidebar.querySelector('nav').setAttribute('aria-label', text.library);
      sidebar.querySelector('.nav-label').textContent = text.explore;
      sidebar.querySelector('.library-local span').textContent = text.local;
      sidebar.querySelector('.library-local small').textContent = `${records.length} / ${MAX_RECORDS}`;
      const catalog = !detail && !['papers','revisited'].includes(pane);
      shadow.querySelector('.browse-controls').classList.toggle('hidden', catalog);
      indexTools.classList.toggle('hidden', !catalog);
      indexTools.querySelector('small').textContent = text.panes.papers;
      indexTools.querySelector('small').textContent = text.columnPapers;
      for (const option of indexOrder.options) option.textContent = text[option.value];
      search.placeholder = catalog ? text.searchIndex : text.searchPapers;
      search.setAttribute('aria-label', search.placeholder);
      document.title = `${text.panes[active]} · Paper Trail`;
      return catalog;
    }

    function libraryHeading(count) {
      const heading = shadow.querySelector('#heading');
      heading.textContent = text.panes[detail?.type || pane];
      heading.append(el('span', 'view-count', detail ? text.paperCount(count) : String(count)));
    }

    function renderCatalog(preserve, terms) {
      const locale = text === messages.zh ? 'zh' : 'en';
      const key = `${locale}:${pane}`;
      if (directoryGeneration !== dataGeneration) { directories.clear(); directoryGeneration = dataGeneration; }
      if (!directories.has(key)) directories.set(key, libraryDirectory(records, pane, locale));
      const entries = directories.get(key).filter((entry) => terms.every((term) => entry.searchKey.includes(term)));
      const compare = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }).compare;
      const order = indexOrder.value;
      entries.sort((a,b) => (order === 'byPapers' ? b.count - a.count : order === 'byVisit' ? compare(b.lastSeenAt, a.lastSeenAt) : 0) || compare(a.shown, b.shown));
      libraryHeading(entries.length);
      authorBack.classList.add('hidden');
      shadow.querySelector('.actions').classList.add('hidden');
      const catalogRow = (entry) => {
        const line = el('div', 'catalog-row');
        let link;
        if (pane === 'author') {
          link = el('button', 'author-button', entry.label);
          link.dataset.authorIndex = String(entry.index);
          link.dataset.paperKey = entry.row.key;
        } else link = venueButton(pane, entry.label, entry);
        const caption = el('span', 'catalog-note', entry.caption || (entry.shown !== entry.label ? entry.label : ''));
        caption.title = caption.textContent;
        const count = el('span', 'catalog-count', String(entry.count));
        count.title = text.paperCount(entry.count);
        link.setAttribute('aria-description', [caption.textContent, count.title].filter(Boolean).join(' · '));
        line.append(link, caption, count);
        return line;
      };
      const nodes = [];
      const sections = pane === 'location' ? Object.keys(text.places) : [''];
      for (const kind of sections) {
        const rows = kind ? entries.filter((entry) => entry.kind === kind) : entries;
        if (!rows.length) continue;
        if (kind) {
          const heading = el('h3', 'catalog-heading', text.places[kind]);
          heading.append(el('span', '', String(rows.length)));
          nodes.push(heading);
        }
        nodes.push(...rows.slice(0, limit).map(catalogRow));
        if (rows.length > limit) {
          const more = el('button', 'more', `${text.more} · ${limit}/${rows.length}`);
          more.onclick = () => { limit += 80; render(); };
          nodes.push(more);
        }
      }
      if (!entries.length) nodes.push(el('div', 'empty', terms.length ? text.noMatch : text.noEntries));
      updateList(nodes, preserve);
      if (pane === 'institution') watchSchools();
    }

    const render = (preserve = true) => {
      if (settingsState) return;
      resetSchools();
      const terms = search ? venueKey(search.value).split(/\s+/).filter(Boolean) : [];
      if (libraryMode && libraryChrome()) return renderCatalog(preserve, terms);
      const nodes = [];
      let rows = records;
      const authorView = detail?.type === 'author';
      let empty = false;
      if (authorView) {
        const index = authorIndex(rows);
        const { key, author, position } = detail;
        const slots = index.byPaper.get(key) || [];
        let slot = slots[position];
        if (!slot || nameKey(slot.author.name) !== nameKey(author.name) || identityConflict([author, slot.author])) {
          // Re-resolve a moved byline or a deleted source without matching names across papers.
          const matches = new Set(identityKeys(author).flatMap((id) => index.buckets.get(id) || []).map((r) => r.group));
          const [match] = matches;
          slot = matches.size === 1 && !identityConflict([author, ...match.refs.map((r) => r.author)]) ? match.refs[0] : null;
          if (!slot && (slots.length || key.startsWith('url:'))) {
            const migrated = !slots.length && rows.find((row) => row.sourceUrls?.includes(key.slice(4)));
            const local = (index.byPaper.get(migrated?.key) || slots).filter((r) => nameKey(r.author.name) === nameKey(author.name));
            if (local.length === 1 && !identityConflict([author, local[0].author])) slot = local[0];
          }
        }
        if (!slot) return goBack();
        const refs = slot.group.refs;
        detail = { type: 'author', key: slot.row.key, position: slot.index, author: slot.author, expandedUnits: detail.expandedUnits || new Set() };
        nodes.push(renderProfile(slot.group));
        rows = refs.filter((ref) => hasRole(ref.author, ref.index, roleFilter.value)).map((ref) => ref.row);
      } else if (detail) {
        const affiliation = ['institution', 'location'].includes(detail.type)
          ? affiliationView(rows, detail.type, detail.label, roleFilter.value, detail) : null;
        rows = affiliation?.rows || venuePapers(rows, detail.type, detail.label);
        empty = !rows.length && (!affiliation || roleFilter.value === 'all');
        nodes.push(renderVenue(rows, affiliation));
      }
      if (libraryMode && !detail && pane === 'revisited') rows = rows.filter((row) => row.visitCount > 1);
      if (terms.length) rows = rows.filter((row) => {
        if (!paperKeys.has(row)) paperKeys.set(row, venueKey([row.title, row.doi, row.journal, row.publisher, ...values(row.authors)].join(' ')));
        return terms.every((term) => paperKeys.get(row).includes(term));
      });
      authorBack.classList.toggle('hidden', !detail);
      authorBack.textContent = libraryMode || trail.length > 1 ? text.previous : text.back;
      shadow.querySelector('.actions').classList.toggle('hidden', Boolean(detail));
      group.parentElement.classList.toggle('hidden', Boolean(detail));
      const mode = detail ? 'none' : group.value;
      const sections = historySections(rows, trackedRecord?.key, sort.value, direction.value, mode, authorView ? 'all' : roleFilter.value);
      const count = new Set(sections.flatMap((section) => section.rows)).size;
      if (libraryMode) libraryHeading(count);
      else shadow.querySelector('#heading').textContent = detail ? text.paperCount(count) : `${text.heading} (${count})`;
      if (!count) nodes.push(el('div', 'empty', terms.length ? text.noMatch : empty ? text.noSaved : !records.length ? text.empty :
        roleFilter.value === 'all' ? text.noEntries : text.noResults));
      let rendered = 0;
      draw: for (const section of sections) {
        if (mode !== 'none' && !section.pinned && rendered < limit) {
          const heading = el('div', 'group-heading');
          heading.append(venueNodes[mode] && section.label ? venueButton(mode, section.label) : section.label || text.unknown, ` · ${section.rows.length}`);
          nodes.push(heading);
        }
        for (const record of section.rows) {
          if (rendered++ === limit) {
            const more = el('button', 'more', text.more);
            more.onclick = () => { limit += 80; render(); };
            nodes.push(more);
            break draw;
          }
          nodes.push(renderRecord(record));
        }
      }
      updateList(nodes, preserve);
      if (detail) watchSchools();
    };
    const resetList = () => { limit = 80; render(false); };

    // Save controls and positions, not the old DOM or a stale copy of the papers.
    const openDetail = (next, target) => {
      if (detail?.type === next.type && (next.type === 'author' ? detail.key === next.key && detail.position === next.position :
          detail.kind === next.kind && detail.country === next.country && venueKey(detail.label) === venueKey(next.label))) {
        list.scrollTop = 0;
        authorBack.focus({ preventScroll: true });
        return;
      }
      const item = target.closest('.record');
      trail.push({ detail, limit, sort: sort.value, direction: direction.value, role: roleFilter.value, group: group.value,
        query: search?.value, pane,
        scroll: list.scrollTop, panelScroll: panel.scrollTop, id: item?.dataset.viewId, selector: controlSelector(target),
        focus: focusKey(target), offset: target.getBoundingClientRect().top - list.getBoundingClientRect().top,
        expanded: new Set(Array.from(list.querySelectorAll('.record details.visit-log[open]'), (log) => log.closest('.record').dataset.viewId)) });
      clearTimeout(searchTimer);
      if (search) search.value = '';
      detail = next;
      roleFilter.value = 'all';
      resetList();
      authorBack.focus({ preventScroll: true });
    };
    function restoreControls(state) {
      detail = state.detail;
      pane = state.pane;
      if (search) search.value = state.query;
      limit = state.limit;
      sort.value = state.sort;
      direction.value = state.direction;
      group.value = state.group;
      roleFilter.value = state.role;
    }
    function goBack() {
      const state = trail.pop();
      if (!state) return;
      restoreControls(state);
      render(false);
      if (detail?.type !== state.detail?.type) return;
      let target;
      for (const item of list.querySelectorAll('.record')) {
        const log = item.querySelector('details.visit-log');
        if (log && state.expanded.has(item.dataset.viewId)) log.open = true;
        if (state.id === item.dataset.viewId) target = item.querySelector(state.selector);
      }
      if (!state.id) target = summaryButton(state.selector, state.focus);
      panel.scrollTop = state.panelScroll;
      list.scrollTop = state.scroll;
      if (target && state.scroll) list.scrollTop += target.getBoundingClientRect().top - list.getBoundingClientRect().top - state.offset;
      (target || sort).focus({ preventScroll: true });
    }

    function openSettings() {
      if (settingsState) return;
      resetSchools();
      settingsState = { scroll: list.scrollTop, panelScroll: panel.scrollTop };
      panel.classList.remove('hidden');
      panel.classList.add('settings-open');
      panel.setAttribute('aria-labelledby', 'settings-heading');
      button.setAttribute('aria-expanded', 'true');
      syncSettings();
      if (libraryMode) libraryChrome();
      themeChoice.focus({ preventScroll: true });
    }
    function leaveSettings(returnToList = true) {
      if (!settingsState) return;
      if (davSecret) davSecret.value = '';
      const { scroll, panelScroll } = settingsState;
      settingsState = null;
      panel.classList.remove('settings-open');
      panel.setAttribute('aria-labelledby', 'heading');
      if (!returnToList) return;
      catchUp();
      render();
      list.scrollTop = scroll;
      panel.scrollTop = panelScroll;
      (libraryMode ? sidebar.querySelector('[data-pane="settings"]') : settingsButton).focus({ preventScroll: true });
    }

    const showPanel = (open, automatic = false) => {
      if (libraryMode && !open) return;
      if (!libraryMode) offeredToken = navigationToken;
      if (settingsState) {
        leaveSettings(open);
        if (open) return;
      }
      panel.classList.toggle('hidden', !open);
      updateLayout?.();
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        if (!automatic) refreshVisiblePage();
        const ref = matchedProfile && profileMatches(matchedProfile)[0];
        if (ref && !detail) {
          openDetail({ type: 'author', key: ref.row.key, position: ref.index, author: ref.author }, button);
          return;
        }
        resetList();
        if (!libraryMode && !automatic) close.focus({ preventScroll: true });
      } else {
        if (trail.length) restoreControls(trail[0]);
        timelineChoices.clear();
        trail.length = 0;
        resetSchools();
        list.replaceChildren();
        if (!automatic) button.focus({ preventScroll: true });
      }
    };

    function menu(key, label, action) {
      if (typeof GM_registerMenuCommand !== 'function') return;
      const old = menuItems.get(key);
      if (old?.label === label) return;
      const id = GM_registerMenuCommand(label, action, { id: old?.id });
      menuItems.set(key, { label, id });
    }
    function syncDavUI() {
      const connection = davConnection();
      const state = connection && davStatus(connection);
      const busy = state && davBusy(state);
      davStatusNode.classList.toggle('failed', Boolean(state?.error));
      davStatusNode.textContent = !connection ? text.davOff : busy ? text.davSyncing :
        state.error ? (text.davErrors[state.error] || text.davErrors.local) :
        !state.last ? text.davConnected : state.revision !== historyRevision() || state.stamp !== davMeta(connection).stamp ? text.davPending :
        `${text.davSynced} ${localIsoTime(new Date(state.last).toISOString()).replace('T', ' ')}`;
      if (!libraryMode) return;
      davSetting.querySelector('.dav-config').classList.toggle('hidden', Boolean(connection));
      davSetting.querySelector('.dav-connected').classList.toggle('hidden', !connection);
      const folder = davSetting.querySelector('.dav-folder');
      folder.textContent = connection?.folder || '';
      folder.classList.toggle('hidden', !connection);
      davSave.disabled = typeof GM_getValue !== 'function' || typeof GM_setValue !== 'function' || typeof GM_xmlhttpRequest !== 'function';
      davSync.disabled = Boolean(busy);
      if (connection) davSecret.value = '';
    }
    function saveDavUI() {
      if (!libraryMode || davConnection()) return;
      try {
        const connection = makeDavConnection(davServer.value, davAccount.value, davSecret.value);
        if (!confirm(`${text.davConfirm}\n\n${connection.folder}${davFile}`)) return;
        GM_setValue(DAV_KEY, connection);
        davServer.value = davAccount.value = davSecret.value = '';
        syncDavUI();
        runDav(true);
      } catch (error) {
        davStatusNode.classList.add('failed');
        davStatusNode.textContent = text.davErrors[error.message] || text.davErrors.local;
      }
    }
    function disconnectDavUI() {
      if (!libraryMode || !confirm(text.davRemove)) return;
      try {
        GM_setValue(DAV_KEY, null);
        davRequest?.abort();
        clearTimeout(davTimer);
        davTimer = null;
        GM_setValue(DAV_META, null);
        GM_setValue(DAV_STATUS, null);
      } catch { widget.showToast(text.preferenceError); }
      syncDavUI();
    }

    function choose(key, value) {
      try {
        if (key === LANGUAGE_KEY) saveLanguage(value);
        else if (typeof GM_setValue === 'function') GM_setValue(key, value);
        else localStorage.setItem(key, value);
        if (davPreferences.has(key)) markDavChange({ preference: key });
        syncSettings();
      } catch {
        if (key === ZOTERO_KEY) zoteroChoice.value = zoteroScope();
        if (key === AUTO_OPEN_KEY) autoChoice.checked = readAutoOpen();
        widget.showToast(text.preferenceError);
      }
    }
    let lastOnline, lastZoteroScope;
    function syncSettings() {
      const choice = readLanguage();
      const locale = resolveLanguage(choice);
      const appearance = readTheme();
      host.dataset.theme = resolveTheme(appearance, Boolean(browserTheme?.matches));
      const online = onlineLogos();
      const lang = locale === 'zh' ? 'zh-CN' : 'en';
      const labelsChanged = host.lang !== lang;
      text = messages[locale];
      if (libraryMode && settingsState) libraryChrome();
      menu('open', text.open, () => showPanel(true));
      menu('settings', text.settings, openSettings);
      themeChoice.value = appearance;
      languageChoice.value = choice;
      autoChoice.checked = readAutoOpen();
      updateLayout?.();
      iconChoice.checked = online;
      iconChoice.disabled = typeof GM_getValue !== 'function' || typeof GM_setValue !== 'function';
      const scope = zoteroScope();
      zoteroChoice.value = scope;
      zoteroChoice.disabled = iconChoice.disabled || typeof GM_xmlhttpRequest !== 'function';
      const scopeChanged = lastZoteroScope !== scope;
      if (scopeChanged) {
        lastZoteroScope = scope;
        resetZotero();
      }
      if (scope !== 'off' && (scopeChanged || settingsState || libraryMode)) {
        refreshZotero(scopeChanged, libraryMode || Boolean(settingsState));
      }
      syncZotero();
      syncDavUI();
      if (!online) crestRequests.clear();
      const iconsChanged = online !== lastOnline;
      lastOnline = online;
      if (!labelsChanged) {
        if (iconsChanged && (detail || pane === 'institution') && !panel.classList.contains('hidden')) render();
        return;
      }
      host.lang = lang;
      direction.setAttribute('aria-label', text.order);
      for (const node of shadow.querySelectorAll('[data-label]')) node.textContent = text[node.dataset.label];
      for (const label of shadow.querySelectorAll('.browse-controls label')) label.title = label.querySelector('[data-label]').textContent;
      button.setAttribute('aria-label', text.open);
      close.title = text.close;
      maximize.title = text.maximize;
      maximize.setAttribute('aria-label', text.maximize);
      settingsButton.title = text.settings;
      settingsButton.setAttribute('aria-label', text.settings);
      close.setAttribute('aria-label', text.close);
      toast.classList.add('hidden');
      if (!panel.classList.contains('hidden')) render();
    }
    browserTheme?.addEventListener?.('change', syncSettings);
    window.addEventListener('languagechange', syncSettings);
    window.addEventListener('focus', syncSettings);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSettings(); });
    if (typeof GM_addValueChangeListener === 'function' && typeof GM_registerMenuCommand === 'function') {
      for (const key of [LANGUAGE_KEY, THEME_KEY, LOGOS_KEY, ZOTERO_KEY, AUTO_OPEN_KEY]) {
        try { GM_addValueChangeListener(key, (_key, _old, _next, remote) => { if (remote) syncSettings(); }); }
        catch { /* Focus and visibility changes also resynchronize preferences. */ }
      }
    }
    davSave?.addEventListener('click', saveDavUI);
    davSync?.addEventListener('click', () => runDav(true));
    davDisconnect?.addEventListener('click', disconnectDavUI);
    sort.addEventListener('change', () => {
      direction.value = ['journal', 'processing'].includes(sort.value) ? 'asc' : 'desc';
      resetList();
    });
    direction.addEventListener('change', resetList);
    group.addEventListener('change', resetList);
    roleFilter.addEventListener('change', resetList);
    authorBack.addEventListener('click', goBack);
    settingsButton.addEventListener('click', openSettings);
    settingsBack.addEventListener('click', () => leaveSettings());
    themeChoice.addEventListener('change', () => choose(THEME_KEY, themeChoice.value));
    languageChoice.addEventListener('change', () => choose(LANGUAGE_KEY, languageChoice.value));
    autoChoice.addEventListener('change', () => choose(AUTO_OPEN_KEY, autoChoice.checked));
    iconChoice.addEventListener('change', () => choose(LOGOS_KEY, iconChoice.checked));
    zoteroChoice.addEventListener('change', () => choose(ZOTERO_KEY, zoteroChoice.value));
    zoteroRefresh.addEventListener('click', () => refreshZotero(true, true));
    zoteroTest.addEventListener('click', testZoteroConnection);
    zoteroIndicator.addEventListener('keydown', (event) => {
      if (!zoteroIndicator.hasAttribute('href') && ['Enter', ' '].includes(event.key)) {
        event.preventDefault();
        zoteroIndicator.click();
      }
    });
    zoteroIndicator.addEventListener('click', () => {
      if (zoteroIndicator.hasAttribute('href')) return;
      openSettings();
      shadow.querySelector('#zotero-setting').scrollIntoView({ block: 'nearest' });
      (zoteroRefresh.disabled ? zoteroChoice : zoteroRefresh).focus({ preventScroll: true });
    });
    list.addEventListener('click', async (event) => {
      const toggle = event.target.closest('.timeline-toggle');
      if (toggle) {
        const key = toggle.closest('.record').dataset.key;
        const row = records.find((record) => record.key === key);
        if (!row) return;
        timelineChoices.set(key, toggle.getAttribute('aria-expanded') !== 'true');
        for (const item of list.querySelectorAll('.record')) {
          if (item.dataset.key !== key) continue;
          const active = item.contains(toggle);
          const section = publicationTimeline(row);
          item.querySelector('.publication').replaceWith(section);
          if (active) section.querySelector('.timeline-toggle')?.focus({ preventScroll: true });
        }
        return;
      }
      const venue = event.target.closest('[data-venue]');
      if (venue) return openDetail({ type: venue.dataset.venue, label: venue.dataset.original, kind: venue.dataset.kind, country: venue.dataset.country }, venue);
      const author = event.target.closest('[data-author-index]');
      if (author) {
        const position = Number(author.dataset.authorIndex);
        const key = author.dataset.paperKey || author.closest('.record')?.dataset.key;
        const row = records.find((r) => r.key === key);
        const person = row && displayAuthors(row)[position];
        if (person) openDetail({ type: 'author', key, position, author: person }, author);
        return;
      }
      const item = event.target.closest('.record');
      if (!item) return;
      const key = item.dataset.key;
      if (event.target.closest('[data-delete-key]')) {
        if (!confirm(`${text.confirmDelete}\n\n${item.querySelector('.title').textContent}${davConnection() ? '\n\n' + text.davDelete : ''}`)) return;
        try {
          await removePapers(key);
          render();
        } catch { widget.showToast(text.storageError); }
        return;
      }
    });
    button.addEventListener('click', (event) => {
      if (event.shiftKey && zoteroIndicator.hasAttribute('href')) zoteroIndicator.click();
      else showPanel(panel.classList.contains('hidden'));
    });
    button.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' || !event.shiftKey || !zoteroIndicator.hasAttribute('href')) return;
      event.preventDefault();
      if (!event.repeat) zoteroIndicator.click();
    });
    close.addEventListener('click', () => showPanel(false));
    panel.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      if (settingsState) leaveSettings();
      else if (libraryMode && search.value) { search.value = ''; clearTimeout(searchTimer); resetList(); }
      else if (libraryMode && trail.length) goBack();
      else if (!libraryMode) showPanel(false);
    });
    const excel = shadow.querySelector('[data-action="excel"]');
    excel.addEventListener('click', async () => {
      excel.disabled = true;
      excel.textContent = text.exporting;
      try { await exportExcel(); }
      catch (error) { widget.showToast(error instanceof RangeError ? text.excelLimit : text.exportFailed); }
      finally { excel.disabled = false; excel.textContent = text.excel; }
    });
    shadow.querySelector('[data-action="csv"]').addEventListener('click', exportCsv);
    shadow.querySelector('[data-action="json"]').addEventListener('click', exportJson);
    shadow.querySelector('[data-action="clear"]').addEventListener('click', async () => {
      if (!confirm(text.confirmClear + (davConnection() ? '\n\n' + text.davDelete : ''))) return;
      try { await removePapers(null); resetList(); }
      catch { widget.showToast(text.storageError); }
    });

    widget = {
      syncDavUI,
      syncSettings,
      openDavSettings() {
        openSettings();
        davSetting.scrollIntoView({ block: 'nearest' });
        (davConnection() ? davSync : davServer).focus({ preventScroll: true });
      },
      syncZotero,
      autoOpen() {
        if (libraryMode || !routeActive || !trackedRecord || !currentPaper || document.hidden || document.prerendering ||
            offeredToken === navigationToken) return;
        offeredToken = navigationToken;
        if (autoChoice.checked && panel.classList.contains('hidden')) showPanel(true, true);
      },
      setAvailable(visible) {
        if (!visible && !panel.classList.contains('hidden')) showPanel(false, true);
        host.style.display = visible ? '' : 'none';
        timelineChoices.clear();
      },
      openLibrary() { showPanel(true); },
      selectProfile() {
        if (settingsState || detail || panel.classList.contains('hidden') || !matchedProfile) return;
        const ref = profileMatches(matchedProfile)[0];
        if (ref) openDetail({ type: 'author', key: ref.row.key, position: ref.index, author: ref.author }, button);
      },
      refreshIfOpen() {
        if (panel.classList.contains('hidden')) return;
        if (!records.length && trail.length) {
          restoreControls(trail[0]);
          trail.length = 0;
        }
        render();
      },
      showToast(message) {
        toast.textContent = message;
        toast.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.add('hidden'), 4200);
      },
    };
    if (libraryMode) setupLibrary();
    syncSettings();
    watchDav();
    return widget;
  }

  function findRecordForPaper(paper) {
    const key = makeKey(paper);
    return records.find((item) => item.key === key) || records.find((item) =>
      (!item.doi || !paper.doi) && (item.link === paper.link || item.sourceUrls?.includes(paper.link))
    );
  }

  function panelOwnerRefs(card) {
    const refs = [...card.querySelectorAll('[data-author-id], [data-author-ref], [name^="bau"]')];
    return unique([...ownerRefs(card), ...refs.flatMap(ownerRefs)]);
  }

  function conflictingMailOwner(panel, button) {
    const ids = ownerRefs(button).filter((id) => /^au\d+$/i.test(id));
    const declared = panelOwnerRefs(panel).filter((id) => /^au\d+$/i.test(id));
    return declared.length > 1 || (ids.length > 0 && declared.some((id) => !ids.includes(id)));
  }

  function paperNeedsRefresh(paper) {
    const record = findRecordForPaper(paper);
    if (!record || !trackedRecord) return false;
    if (record.key !== trackedRecord.key) return Boolean(paper.doi && !trackedRecord.doi && trackedRecord.key === `url:${paper.link}`);
    return (!record.doi && paper.doi) || Object.keys(metadataUpdates(record, paper)).length > 0 ||
      JSON.stringify(mergeByline(record, paper)) !== JSON.stringify(displayAuthors(record));
  }

  const disclosure = 'button, [role="button"]';
  const metadataArea = '.article-history, #article-history, .publication-history, .article-dates, .article-info, [data-testid="article-history"]';

  function revealMetadata(paper, token) {
    if (document.hidden || revealToken === token || token !== navigationToken) return;
    const missingDates = dateFields.some((field) => field !== 'publishedDate' && paper[field]?.length !== 10);
    const sd = isScienceDirectArticle();
    const needByline = sd && !paper.authors?.length;
    if (!missingDates && !needByline) return;
    const excluded = `${unrelated}, form, a, [href], [hidden], [inert], [aria-hidden="true"], [aria-disabled="true"], [role="dialog"], .abstract, #abstracts, .related, .recommendations, #${WIDGET_ID}`;
    const banner = `#banner, .Banner, .article-header, .chapter-header, .author-group-container, ${scienceDirectAuthorGroup}`;
    for (const button of document.querySelectorAll?.(disclosure) || []) {
      if (button.disabled || button.form || button.closest(excluded) || button.matches('[type="submit"], [type="reset"], [formaction], [aria-haspopup], [data-href], [data-url]')) continue;
      const caption = textOf(button.querySelector('.button-link-text')) || textOf(button) || cleanText(button.getAttribute('aria-label'));
      if (!/^(?:show more(?: (?:article (?:details|history)|details|authors|information))?|显示更多|展开(?:更多)?|查看更多)$/i.test(caption)) continue;
      const target = document.getElementById?.(button.getAttribute('aria-controls') || '');
      if (target?.closest(`${unrelated}, .abstract, form, [role="dialog"]`)) continue;
      const scoped = button.closest(metadataArea) || target?.matches(metadataArea);
      const byline = sd && (button.id === 'show-more-btn' || button.closest(banner) || target?.matches(scienceDirectAuthorGroup) ||
        button.parentElement?.previousElementSibling?.matches(scienceDirectAuthorGroup) || button.previousElementSibling?.matches(scienceDirectAuthorGroup));
      if (!scoped && !byline) continue;
      if (button.getAttribute('aria-expanded') === 'true') { revealToken = token; return; }
      const style = window.getComputedStyle?.(button);
      if (style?.display === 'none' || style?.visibility === 'hidden') continue;
      // Set this first: a React update can replace the button, or the reader can close it.
      revealToken = token;
      try { button.click(); } catch { return; }
      if (token === navigationToken) scheduleTrack(120);
      return true;
    }
  }

  const emailPanels = `${authorCards}, .popover-content, .email-address, [data-testid*="email" i], [role="alertdialog"]`;

  function isEmailDisclosure(button) {
    if (!button.matches?.('button') || button.disabled || button.form || button.closest(`${unrelated}, form, a, [hidden], [inert], [aria-disabled="true"], [aria-hidden="true"]`) ||
        button.matches('[type="submit"], [type="reset"], [formaction], [href], [data-url], [data-href], [onclick], [download], [target]')) return false;
    const icon = button.querySelector('svg, .icon-email, .icon-mail');
    const use = icon?.querySelector('use');
    const description = cleanText([textOf(button), ...['title','aria-label','name','class','data-testid','data-aa-name'].map((a) => button.getAttribute(a)),
      icon?.getAttribute('class'), use?.getAttribute('href'), use?.getAttribute('xlink:href')].join(' '));
    if (/mailto:|send|compose|write|message|share|subscribe|alert|request|发送|撰写|分享|订阅/i.test(description)) return false;
    if (!/(?:^|[^a-z])(?:e-?mail|mail|envelope)(?![a-z])|电子邮件|邮箱/i.test(description)) return false;
    return button.hasAttribute('aria-controls') || button.hasAttribute('aria-expanded') || button.hasAttribute('aria-haspopup') ||
      /(?:show|view|display|reveal) e-?mail|(?:查看|显示)邮箱/i.test(description) ||
      (isScienceDirectArticle() && button.matches('.react-xocs-icon-only-link, [name^="bau"], [aria-label*="email address" i]'));
  }

  function stopEmail() {
    if (!pendingEmail) return;
    clearTimeout(pendingEmail.timeout);
    document.removeEventListener('pointerdown', stopEmail, true);
    document.removeEventListener('keydown', stopEmail, true);
    pendingEmail = null;
  }

  function visibleEmailPanels() {
    return Array.from(document.querySelectorAll(emailPanels)).filter((p) => !p.closest(`${unrelated}, form, [hidden], [inert], [aria-hidden="true"]`) &&
      window.getComputedStyle(p).display !== 'none' && window.getComputedStyle(p).visibility !== 'hidden');
  }

  // A publisher may reuse one portal for all authors. Bind only a new, unambiguous
  // response to our single outstanding button, never an already-open card.
  function followAuthorControl(event) {
    if (!event.isTrusted || document.hidden || !currentPaper || !trackedRecord || !routeActive) return;
    const path = event.composedPath().filter((node) => disclosureOwners.has(node));
    const button = path.find((node) => node.matches('button, a, [role="button"]')) || path[0];
    const owner = disclosureOwners.get(button);
    if (!owner?.key || owner.token !== navigationToken || button.closest('form, a[href^="mailto:"]') ||
        path.some((node) => disclosureOwners.get(node).key !== owner.key)) return;
    stopEmail();
    pendingEmail = { button, owner: owner.key, before: new Set(visibleEmailPanels()), manual: true,
      token: navigationToken, paper: makeKey(currentPaper), timeout: setTimeout(stopEmail, 3500) };
    document.addEventListener('pointerdown', stopEmail, true);
    document.addEventListener('keydown', stopEmail, true);
    scheduleTrack(100);
  }

  function collectEmail(paper) {
    const request = pendingEmail;
    if (!request) return;
    if (document.hidden || request.token !== navigationToken || request.paper !== makeKey(paper)) return stopEmail();
    const matches = paper.authorDetails.filter((p) => bylineKey(p.name) === request.owner);
    if (matches.length !== 1) return stopEmail();
    const [author] = matches;
    const candidates = visibleEmailPanels().filter((panel) => !request.before.has(panel));
    if (disclosureOwners.get(request.button)?.key !== request.owner) return stopEmail();
    const target = document.getElementById(request.button.getAttribute('aria-controls') || '');
    if (target && !request.before.has(target) && !target.closest('form, [hidden], [aria-hidden="true"]')) candidates.unshift(target);
    const fresh = unique(candidates).filter((p) => !candidates.some((outer) => p !== outer && outer.contains(p)));
    for (const panel of fresh) {
      if (panel.closest(unrelated) || panel.querySelector('form, textarea') || panel.querySelectorAll('.author-name, .given-name').length > 1) continue;
      if (conflictingMailOwner(panel, request.button)) continue;
      const label = cardName(panel);
      if (label && bylineKey(label) !== request.owner && !/^(?:e-?mail(?: address)?|邮箱|corresponding author|author information)$/i.test(label)) continue;
      if (panel !== target && bylineKey(label) !== request.owner && (fresh.length !== 1 || !(isScienceDirectArticle() || request.manual && panel.matches(personCards)))) continue;
      const data = contactInfo(panel);
      data.emails = unique([...data.emails, ...inlineEmails(panel)].map(emailOf));
      data.isCorrespondingAuthor = correspondence.test(textOf(panel));
      const extra = authorCredit(person(author.name, data), data);
      if (data.emails.length > 1 || identityConflict([author, extra]) || !(extra.emails.length || extra.orcid || extra.links.length || extra.affiliations.length)) continue;
      Object.assign(author, sameByline([author, extra], paper.authorDetails.indexOf(author)));
      if (request.manual) return; // A later mutation may add more fields. Never dismiss a reader's card.
      stopEmail();
      const dismiss = panel.querySelector('button[aria-label="Close" i], button[aria-label="关闭"], button[data-testid="close-button"]');
      if (dismiss && !dismiss.form && !dismiss.closest('form, a') && !dismiss.matches('[href], [formaction], [type="submit"]')) dismiss.click();
      return;
    }
    if (author.emails.length && !request.manual) stopEmail();
  }

  function revealMissingMetadata(paper, buttons, token) {
    if (token !== navigationToken || document.hidden || pendingEmail || revealMetadata(paper, token)) return;
    for (const [button, owner] of buttons) {
      if (!owner || attemptedEmails.has(owner) || !button.isConnected || !isEmailDisclosure(button) || button.getAttribute('aria-expanded') === 'true') continue;
      const authors = paper.authorDetails.filter((p) => bylineKey(p.name) === owner);
      if (authors.length !== 1 || authors[0].emails.length || displayAuthors(trackedRecord).some((p) => bylineKey(p.name) === owner && p.emails?.length)) continue;
      const style = window.getComputedStyle(button);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      const before = new Set(visibleEmailPanels());
      if ([...before].some((p) => p.matches('[role="dialog"], [role="alertdialog"]'))) return;
      const target = document.getElementById(button.getAttribute('aria-controls') || '');
      if (target?.matches('a, form') || target?.querySelector('form, textarea') || before.has(target)) continue;
      attemptedEmails.add(owner);
      pendingEmail = { owner, button, before, token, paper: makeKey(paper), timeout: setTimeout(() => {
        stopEmail();
        if (token === navigationToken) scheduleTrack(0);
      }, 2500) };
      document.addEventListener('pointerdown', stopEmail, true);
      document.addEventListener('keydown', stopEmail, true);
      try { button.click(); } catch { stopEmail(); }
      if (token === navigationToken) scheduleTrack(100);
      return;
    }
  }

  async function trackCurrentPage(token = navigationToken) {
    if (libraryMode || !routeActive || token !== navigationToken) return;
    if (pageObserver?.takeRecords?.().length) pageDirty = true;
    if (pageObserver && !pageDirty && trackedRecord && trackedToken === token && !pendingEmail) return;
    pageDirty = Boolean(document.hidden);
    const site = profileSite();
    if (site) {
      const profile = personProfileFromPage(site);
      if (profile) {
        const changed = await syncAuthorProfile(profile, token);
        if (token !== navigationToken) return;
        if (changed) widget?.refreshIfOpen();
        if (matchedProfile) {
          const notice = `${token}:${changed ? 'updated' : 'matched'}`;
          if (!profileNotice || (changed && profileNotice !== notice)) {
            widget?.showToast((changed ? text.profileUpdated : text.profileMatched) + profile.name);
            if (!profileNotice) widget?.selectProfile?.();
            profileNotice = notice;
          }
        }
      }
      if (profile || site !== 'campus') return;
    }
    const buttons = new Map();
    const paper = extractPaper(buttons);
    if (!paper || removedInDocument.has(makeKey(paper)) || removedInDocument.has(paper.link)) return stopEmail();
    collectEmail(paper);

    // Enrich only the current paper. The existing visit marker prevents a recount.
    if (trackedToken === token && !paperNeedsRefresh(paper)) {
      if (trackedRecord) revealMissingMetadata(paper, buttons, token);
      return;
    }

    const enrich = trackedToken === token;
    trackedToken = token;
    const { record, counted } = await recordPaper(paper, { token, enrich });
    if (!record || token !== navigationToken) return;
    trackedRecord = record;
    currentPaper = { doi: record.doi, lookupDoi: paper.lookupDoi, link: paper.link, sourceUrl: paper.sourceUrl };
    const ui = createWidget();
    ui?.refreshIfOpen();
    ui?.autoOpen?.();
    refreshZotero();
    if (counted) ui?.showToast(text.saved + (record.title || paper.title));
    revealMissingMetadata(paper, buttons, token);
  }

  function scheduleTrack(delay = 120) {
    // Coalesce mutations instead of postponing extraction forever on busy pages.
    if (trackTimer !== null && delay > 0) return;
    clearTimeout(trackTimer);
    const token = navigationToken;
    trackTimer = setTimeout(() => {
      trackTimer = null;
      trackCurrentPage(token).catch(() => {});
    }, delay);
  }

  function navigationChanged() {
    pageObserver?.disconnect();
    pageObserver = null;
    pageDirty = true;
    matchedProfile = null;
    profileNotice = '';
    navigationToken += 1;
    stopEmail();
    attemptedEmails.clear();
    clearTimeout(trackTimer);
    trackTimer = null;
    trackedToken = -1;
    trackedRecord = null;
    currentPaper = null;
    resetZotero();
    widget?.refreshIfOpen();
    activateRoute(true);
  }

  function installNavigationHooks() {
    let address = normalizeUrl(location.href);
    const onChange = () => {
      const next = normalizeUrl(location.href);
      if (next === address) return;
      address = next;
      navigationChanged();
    };
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function (...args) {
        const result = original.apply(this, args);
        onChange();
        return result;
      };
    }
    window.addEventListener('popstate', onChange);
  }

  function installMutationObserver() {
    pageObserver?.disconnect();
    const selector = `meta, h1, time, #show-more-btn, script[type="application/ld+json"], ${stateScripts}, ${historyNodes}, ${publicationHeader}, ${scienceDirectAuthorGroup}, ${authorNodes}, ${authorCards}, ${noteNodes}, ${contactNodes}, ${affiliationNodes}, ${placeNodes}, ${venueNodes.journal}, ${venueNodes.publisher}, [data-orcid], [data-email]`;
    const relevantText = (node) => {
      if (!node || node.childElementCount > 12) return false;
      const value = node.textContent;
      return value?.length <= 700 && (historyHint.test(value) || /show more|显示更多|展开更多/i.test(value));
    };
    const observer = new MutationObserver((mutations) => {
      if (!routeActive || !document?.documentElement || (pageDirty && trackTimer !== null)) return;
      if (widget && mutations.every((mutation) => hostContainsWidget(mutation.target))) return;
      // Before verification completes, any DOM replacement may reveal the paper.
      // Afterwards ignore unrelated page activity, e.g. ads and navigation menus.
      if (trackedRecord && !pendingEmail) {
        if (!mutations.some(({ target, addedNodes, removedNodes }) =>
          document.head?.contains(target) || (target.nodeType === 3 ? target.parentElement : target)?.closest?.(selector) ||
          (target.nodeType === 3 && relevantText(target)) || relevantText(target.previousElementSibling || target.parentElement?.previousElementSibling) || [...addedNodes, ...removedNodes].some((node) =>
            node.matches?.(selector) || node.querySelector?.(selector) || relevantText(node))
        )) return;
      }
      pageDirty = true;
      scheduleTrack(document.hidden ? 650 : trackedRecord ? 90 : 220);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['content', 'href', 'property', 'datetime', 'title', 'aria-label', 'aria-expanded', 'aria-controls', 'hidden', 'disabled',
        'data-email', 'data-email-address', 'data-contact-email', 'data-orcid', 'data-affiliation', 'data-affiliation-ids', 'data-location',
        'data-author-id', 'data-author-name', 'data-author-ref', 'data-profile-url', 'data-author-url', 'data-author-link', 'data-href', 'data-url',
        'aria-describedby', 'aria-details', 'aria-labelledby', 'aria-hidden', 'data-target', 'data-bs-target', 'data-orcid-id',
        'data-corresponding', 'data-co-first', 'data-equal-contribution', 'data-equal-contrib', 'data-rid'],
    });
    pageObserver = observer;
  }

  function hostContainsWidget(node) {
    return Boolean(widget && node instanceof Node && node.closest?.(`#${WIDGET_ID}`));
  }

  const publisherHost = /(?:^|\.)(?:sciencedirect\.com|scopus\.com|springer\.com|wiley\.com|nature\.com|tandfonline\.com|sagepub\.com|ieee\.org|acm\.org|acs\.org|rsc\.org|iop\.org|aip\.org|aps\.org|ascelibrary\.org|onepetro\.org|geoscienceworld\.org|oup\.com|cambridge\.org|jstor\.org|science\.org|cell\.com|pnas\.org|mdpi\.com|frontiersin\.org|plos\.org|nih\.gov|arxiv\.org|biorxiv\.org|medrxiv\.org|ssrn\.com|openreview\.net|researchgate\.net|semanticscholar\.org|webofscience\.com|cnki\.net|wanfangdata\.com\.cn|cqvip\.com|chinaxiv\.org|sciengine\.com|sciopen\.com)$/i;

  function academicPage() {
    const { hostname, pathname, search, href } = location;
    if (NON_PAPER_HOST_PATTERN.test(hostname) || /\.(?:pdf|png|jpe?g|csv|zip)$/i.test(pathname)) return false;
    if (/(?:orcid\.org|scopus\.com|sciencedirect\.com|researchgate\.net|scholar\.google\.)/i.test(hostname) && profileId(href)) return true;
    if (/\/(?:search|results?|issue|issues|archives?|collections?|login|signin|account|cart)(?:\/|$)/i.test(pathname)) return false;
    if (DOI_PATTERN.test(pathname) || /[?&]doi=10\./i.test(search) || isScienceDirectArticle()) return true;
    if (publisherHost.test(hostname) && (/\/(?:articles?|chapters?|doi|abs|full|publication|document|content|abstract|record|papers?|full-record|forum|pdf|view|detail)(?:[/.]|$)/i.test(pathname) ||
        /\/\d{5,}\/?$|\/(?:kcms2?|kns8|detail|periodical|qikan)\//i.test(pathname) || /[?&](?:abstract_id|filename|articleid)=/i.test(search))) return true;
    if (isCampus(hostname) && /\/(?:~|(?:people|faculty|teachers?|researchers?|profiles?|staff|person|members?)\/)/i.test(pathname)) return true;
    // Iterate only the small head collection instead of invoking the page parser.
    for (const el of document.head?.children || []) {
      if (el.localName === 'meta') {
        const key = (el.name || el.getAttribute('property') || '').toLowerCase();
        if (/^(?:citation_(?:title|doi|journal_title|pmid)|prism.doi|article:doi)$/.test(key) && el.content) return true;
        if (/^(?:dc|dcterms)\.identifier$/.test(key) && DOI_PATTERN.test(el.content)) return true;
      }
      if (el.localName === 'link' && el.rel === 'canonical' && DOI_PATTERN.test(el.href)) return true;
    }
    // A generic news Article or Person alone is not academic evidence.
    for (const script of document.scripts || []) {
      if (script.type !== 'application/ld+json') continue;
      if (/"(?:MedicalScholarlyArticle|ScholarlyArticle|BookChapter|Chapter)"/i.test(script.textContent)) return true;
      if (/"ProfilePage"/i.test(script.textContent) && profileSite()) return true;
    }
    if (/(?:^|\.)(?:journals?|academic|repository|research)\./.test(hostname) && /\/(?:articles?|papers?|abstract|handle|fulltext)\//i.test(pathname)) return true;
    return false;
  }

  function activateRoute(navigating = false) {
    routeActive = academicPage();
    widget?.setAvailable?.(routeActive);
    if (!routeActive) return;
    listenForHistory();
    createWidget();
    installMutationObserver();
    scheduleTrack(navigating ? 350 : 0);
  }

  async function init() {
    if (libraryMode) {
      // Dedicated, script-free text document. Do not touch normal GitHub pages.
      if (document.contentType !== 'text/plain' || !document.body) return;
      document.body.replaceChildren();
      document.body.style.margin = '0';
      routeActive = false;
      listenForHistory();
      loadRecords();
      createWidget()?.openLibrary();
      if (location.href === DAV_SETUP_URL) widget?.openDavSettings();
      return;
    }
    activateRoute();
    if (routeActive || publisherHost.test(location.hostname)) installNavigationHooks();
  }

  init().catch(() => {});
})();
