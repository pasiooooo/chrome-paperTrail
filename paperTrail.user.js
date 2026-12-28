// ==UserScript==
// @name         Paper Reading Tracker
// @namespace    local.paper-reading-tracker
// @version      0.5.0
// @description  Paper Trail records papers you open and groups visits by DOI.
// @description:zh-CN  Paper Trail 自动记录打开的论文，按 DOI 去重。
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5NiIgaGVpZ2h0PSI5NiIgdmlld0JveD0iMCAwIDk2IDk2Ij4KICA8dGl0bGU+UGFwZXIgVHJhaWw8L3RpdGxlPgogIDxkZWZzPgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJibHVlIiB4Mj0iMCIgeTI9IjEiPgogICAgICA8c3RvcCBzdG9wLWNvbG9yPSIjNTNhY2ZmIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzA3NjdkZiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiByeD0iMjguOCIgZmlsbD0idXJsKCNibHVlKSIvPgogIDxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik03NyAxNkMzMSAxNyAxMiAzMyA0MiA0OVM2MSA2NyAxNyA4MEM2NiA3OSA4NiA2MiA1NiA0NlMzNSAyOSA3NyAxNloiLz4KICA8Y2lyY2xlIGZpbGw9IiNmZmYiIGN4PSIyNiIgY3k9IjU3IiByPSI1LjUiLz4KPC9zdmc+Cg==
// @homepageURL  https://github.com/pasiooooo/chrome-paperTrail
// @supportURL   https://github.com/pasiooooo/chrome-paperTrail/issues
// @updateURL    https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js
// @downloadURL  https://github.com/pasiooooo/chrome-paperTrail/releases/latest/download/paperTrail.user.js
// @match        *://*/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_getTab
// @grant        GM_saveTab
// ==/UserScript==

(() => {
  'use strict';

  const STORAGE_KEY = 'paper-reading-tracker.records.v1';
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
  const removedInDocument = new Set();
  let navigationToken = 0;
  let trackedToken = -1;
  let trackedRecord = null;
  let currentPaper = null;
  let trackTimer = null;
  let revealToken = -1;
  let widget = null;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function cleanText(value) {
    return String(value ?? '').replace(/\s+/g, ' ').trim();
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function getMetaValues(...names) {
    const wanted = new Set(names.map((name) => name.toLowerCase()));
    const values = [];
    for (const element of document.querySelectorAll('meta')) {
      const key = cleanText(element.getAttribute('name') || element.getAttribute('property') || '').toLowerCase();
      if (wanted.has(key)) {
        const value = cleanText(element.getAttribute('content'));
        if (value) values.push(value);
      }
    }
    return values;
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
    const chapter = items.find((item) => jsonLdTypes(item).some((type) => /^(?:chapter|bookchapter)$/.test(type)));
    if (chapter && isScienceDirectChapter()) return chapter;
    const preferred = items.find((item) => {
      const types = jsonLdTypes(item);
      return types.includes('scholarlyarticle') || types.includes('medicalscholarlyarticle');
    });
    if (preferred || chapter) return preferred || chapter;

    return items.find((item) => {
      const types = jsonLdTypes(item);
      return types.includes('article') && !types.some((type) => /newsarticle|blogposting|socialmediapost/.test(type));
    }) || null;
  }

  function values(value) {
    return Array.isArray(value) ? value : value == null ? [] : [value];
  }

  function labelOf(value) {
    return cleanText(typeof value === 'string' ? value : value?.name || value?.['@value']);
  }

  function resolveNode(node, items) {
    if (!node?.['@id']) return node;
    return items.find((item) => item['@id'] === node['@id'] && item['@type']) || node;
  }

  const venueNodes = {
    journal: '.publication-title a[href], a.publication-title, .journal-title a[href], a.journal-title, .journal-name a[href], a.journal-name, [itemprop="isPartOf"] a[href], a[itemprop="isPartOf"], .publication-brand a[href*="/journal/"]',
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
      if (!record[field] && paper[field]) patch[field] = paper[field];
      if (!record[url] && paper[url] && paper[field] && (!record[field] || venueKey(record[field]) === venueKey(paper[field]))) patch[url] = paper[url];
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
    acceptedDate: /accepted|接收(?:日期)?|接受(?:日期)?|录用(?:日期)?/i,
    availableOnlineDate: /available online|(?:first )?published online|online publication|online first|网络首发|在线发表|在线出版/i,
    versionOfRecordDate: /version of record(?: online)?|正式版本|正式出版/i,
    publishedDate: /first published|published|publication date|出版日期|发表日期/i,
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

  const historyNodes = '[class*="history" i], [id*="history" i], .Dates, .dates, .article-dates, .article-info, [data-testid*="date" i]';

  const historyHint = /received|revised|accepted|submitted|published|publication date|available online|version of record|收稿|修回|修订|投稿|录用|接收|接受|出版|发表|网络首发|正式版本/i;

  function collectHistory(result, dates) {
    for (const [key, date] of Object.entries(dates)) {
      if (!result[key] || (key === 'revisedDate' && date > result[key])) result[key] = date;
    }
  }

  function pageHistory() {
    const result = {};
    for (const node of document.querySelectorAll(historyNodes)) {
      if (!node.closest?.(unrelated) && node.textContent.length <= 3000) collectHistory(result, historyDates(node.textContent));
    }
    for (const node of document.querySelectorAll('dt, dd, th, td, p, li, div, span, strong, b, time')) {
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
      if (doi) return doi;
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
        if (doi) return doi;
      } catch {
        // Ignore malformed canonical URLs.
      }
    }

    return '';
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
    const digits = cleanText(value).replace(/^(?:https?:\/\/(?:www\.)?orcid\.org\/|orcid:?\s*)/i, '')
      .replace(/\/$/, '').replace(/-/g, '').toUpperCase();
    if (!/^\d{15}[\dX]$/.test(digits)) return '';
    let total = 0;
    for (const digit of digits.slice(0, 15)) total = (total + Number(digit)) * 2;
    const check = (12 - total % 11) % 11;
    return digits[15] === (check === 10 ? 'X' : String(check)) ? digits.match(/.{4}/g).join('-') : '';
  }

  function emailOf(value) {
    let email = cleanText(value).replace(/^mailto:/i, '').split('?')[0];
    try { email = decodeURIComponent(email); } catch { /* keep the original */ }
    email = email.toLowerCase();
    return /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email) ? email : '';
  }

  function nameKey(name) {
    return cleanText(name).normalize('NFKC').toLowerCase().replace(/^([^,]+),\s*([^,]+)$/, '$2 $1');
  }

  const personFields = ['aliases', 'emails', 'affiliations', 'affiliationDetails', 'links', 'roles', 'subjects', 'sources'];

  // Keep the original affiliation string for exports and old histories. Only
  // separate address components when the source marks them or supplies a clear suffix.
  const unitPattern = /\b(?:university|universit[éeä]t?|institute|college|hospital|school|academy|department|faculty|division|labs?|laborator(?:y|ies)|centre|center|research|foundation|company|inc|ltd)\b|大学|学院|研究[所院]|实验室|医院|中心|公司/i;
  const placeNodes = '[itemprop="addressLocality"], [itemprop="addressRegion"], [itemprop="addressCountry"], .city, .country, .region, .state, [data-location]';

  function affiliationParts(text) {
    const pieces = text.split(/\s*[,，]\s*/).filter(Boolean);
    let end = pieces.length;
    for (let i = pieces.length - 1; i >= 0; i--) {
      if (unitPattern.test(pieces[i]) && !/^(?:university|college) (?:park|station|city|place)$/i.test(pieces[i])) {
        end = i + 1;
        break;
      }
    }
    if (end === pieces.length && pieces.length >= 3 && !unitPattern.test(pieces.at(-1)) &&
        /^(?:USA|U\.S\.A\.|UK|United States|United Kingdom|China|Canada|Australia|Germany|France|Italy|Japan|India|中国|美国|英国)$/i.test(pieces.at(-1))) end = pieces.length - 2;
    return { name: pieces.slice(0, end).join(', '), locations: pieces.slice(end) };
  }

  function normalizeAffiliation(input, items = []) {
    const source = resolveNode(input, items);
    const raw = cleanText(source?.raw || labelOf(source) || source?.text);
    if (!raw || raw.length > 500) return null;
    const parts = affiliationParts(raw);
    const address = resolveNode(values(source?.address)[0], items);
    const locations = new Map();
    const addLocation = (place) => {
      const node = resolveNode(place, items);
      const name = labelOf(node).replace(/^\d{4,6}\s+|\s+\d{4,6}(?:-\d{4})?$/g, '').trim();
      if (!name || name.length > 100 || !/\p{L}/u.test(name) || /@|\b(?:road|street|avenue|P\.?O\.? Box)\b|号|邮编/i.test(name)) return;
      const key = venueKey(name);
      const url = venueLink(node?.url || node?.['@id']);
      if (!locations.has(key) || url) locations.set(key, { name, url });
    };
    const explicit = [...values(source?.locations), ...values(source?.location), address?.addressLocality, address?.addressRegion,
      address?.addressCountry, ...(typeof address === 'string' ? address.split(/\s*[,，]\s*/) : [])].filter(Boolean);
    for (const place of explicit.length ? explicit : parts.locations) addLocation(place);
    const name = cleanText(source?.raw && source.name || parts.name);
    if (!name || name.length > 500) return null;
    const url = [source?.url, ...values(source?.sameAs), source?.['@id']].map(venueLink).find(Boolean) || '';
    return { raw, name, url, locations: [...locations.values()] };
  }

  function uniqueAffiliations(input, items = []) {
    const entries = new Map();
    for (const value of values(input)) {
      const unit = normalizeAffiliation(value, items);
      if (!unit) continue;
      const key = venueKey(unit.name);
      const old = entries.get(key);
      if (old) {
        old.url ||= unit.url;
        for (const loc of unit.locations) {
          const prior = old.locations.find((p) => venueKey(p.name) === venueKey(loc.name));
          if (prior) prior.url ||= loc.url;
          else old.locations.push(loc);
        }
      } else entries.set(key, unit);
    }
    return [...entries.values()];
  }

  function authorUnits(author) {
    const details = values(author.affiliationDetails);
    const originals = new Set(details.map((unit) => venueKey(unit.raw)));
    return uniqueAffiliations([...details, ...values(author.affiliations).filter((raw) => !originals.has(venueKey(raw)))]);
  }

  function affiliationView(rows, type, label, role = 'all') {
    const wanted = venueKey(label);
    const related = new Map();
    const sites = new Set();
    const matches = [];
    const other = type === 'institution' ? 'location' : 'institution';
    for (const row of rows) {
      let included = false;
      displayAuthors(row).forEach((author, i) => {
        if (!hasRole(author, i, role)) return;
        for (const unit of authorUnits(author)) {
          const entity = type === 'institution' ? unit : unit.locations.find((place) => venueKey(place.name) === wanted);
          if (!entity || venueKey(entity.name) !== wanted) continue;
          included = true;
          if (entity.url) sites.add(entity.url);
          for (const peer of other === 'location' ? unit.locations : [unit]) related.set(venueKey(peer.name), peer.name);
        }
      });
      if (included) matches.push(row);
    }
    return { rows: matches, sites: [...sites], related: [...related.values()], other };
  }

  function affiliationFromDom(node) {
    const raw = node.getAttribute('data-affiliation') || affiliationText(node);
    const address = node.querySelector('[itemprop="address"], [itemprop="location"], address, .address, .location');
    const unit = node.querySelector('.institution-name, .organization-name, .university-name, [itemprop="name"]');
    const anchor = (el) => el?.closest?.('a[href]') || el?.querySelector?.('a[href]');
    const unitLink = anchor(unit) || Array.from(node.querySelectorAll('a[href]')).find((a) =>
      !address?.contains(a) && !a.closest(`${placeNodes}, sup`) && !a.querySelector(placeNodes) && !a.getAttribute('href').startsWith('#'));
    const locations = Array.from(node.querySelectorAll(placeNodes), (n) => ({ name: n.getAttribute('data-location') || textOf(n), url: anchor(n)?.href }));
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
    return normalizeAffiliation({ name, raw, url: unitLink?.href, locations });
  }

  function person(name, data = {}) {
    const out = { name: cleanText(name) };
    for (const field of personFields) {
      if (field === 'affiliationDetails') {
        out[field] = uniqueAffiliations(data[field]);
        continue;
      }
      const normalize = field === 'emails' ? emailOf : ['links', 'sources'].includes(field) ? authorLink : labelOf;
      out[field] = unique(values(data[field]).map(normalize).filter((s) => s && s.length <= 500));
    }
    const ids = unique([...values(data.orcid), ...out.links].map(validOrcid));
    out.orcid = ids.length === 1 ? ids[0] : '';
    if (ids.length > 1 || data.conflict) out.conflict = true;
    return out;
  }

  function combinePeople(people) {
    const [first] = people;
    const data = { orcid: people.map((p) => p.orcid), conflict: people.some((p) => p.conflict) };
    for (const field of personFields) data[field] = people.flatMap((p) => p[field] || []);
    data.aliases = unique([...data.aliases, ...people.map((p) => p.name)]).filter((name) => name !== first.name);
    return person(first.name, data);
  }

  // Roles belong to one byline, never to the shared profile returned by combinePeople.
  function signedAuthor(author, index, corresponding = author.isCorrespondingAuthor) {
    return { ...author, isFirstAuthor: index === 0, isCorrespondingAuthor: Boolean(corresponding) };
  }

  function sameByline(parts, index) {
    return signedAuthor(combinePeople(parts), index, parts.some((part) => part.isCorrespondingAuthor));
  }

  function isExplicit(value) {
    return /^(?:true|1|yes|y|corresponding(?: author)?|通讯作者|通信作者)$/i.test(cleanText(value));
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
    const sd = host === 'sciencedirect.com' && path.match(/^\/author\/(\d+)(?:\/|$)/);
    if (sd) return `sd:${sd[1]}`;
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
    const name = labelOf(node) || cleanText([node?.givenName, node?.familyName].join(' '));
    const links = [...values(node?.url), ...values(node?.sameAs), node?.['@id'], node?.profileUrl, node?.profile?.url, node?.authorUrl]
      .map((x) => profileLink(x?.['@id'] || x));
    const ids = values(node?.identifier).map((id) => typeof id === 'string' ? id :
      /orcid/i.test(id?.propertyID || id?.name) ? id.value : id?.['@id']);
    const author = person(name, {
      aliases: node?.alternateName, emails: [...values(node?.email), ...values(node?.emailAddress)], links, roles: node?.jobTitle,
      subjects: node?.knowsAbout, orcid: [node?.orcid, ...ids],
      affiliations: [...values(node?.affiliation), ...values(node?.worksFor)].map((x) => resolveNode(x, items)),
      affiliationDetails: uniqueAffiliations([...values(node?.affiliation), ...values(node?.worksFor)], items),
    });
    if (isExplicit(node?.isCorrespondingAuthor ?? node?.correspondingAuthor ?? node?.corresponding)) author.isCorrespondingAuthor = true;
    return author;
  }

  function metaByline() {
    const fields = { email: 'emails', institution: 'affiliations', affiliation: 'affiliations', orcid: 'orcid', url: 'links', corresponding: 'corresponding' };
    const names = [];
    const fieldsByType = new Map();
    for (const node of document.querySelectorAll('meta')) {
      const key = cleanText(node.getAttribute('name') || node.getAttribute('property')).toLowerCase();
      const val = cleanText(node.getAttribute('content'));
      if (!val) continue;
      if (key === 'citation_author') names.push(val);
      const field = fields[key.match(/^citation_author_(email|institution|affiliation|orcid|url|corresponding)$/)?.[1]];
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
      const author = person(name, { ...data, links: values(data.links).map(profileLink) });
      if (data.corresponding?.some(isExplicit)) author.isCorrespondingAuthor = true;
      return author;
    });
  }

  const authorNodes = '[itemprop="author"], .author-name, .authorName, .author-info, .chapter-author, .chapter-authors .author, .authors .author, .author-list .author, .loa__author, [rel~="author"], [data-author-name], [data-author-id], .authors a[href*="/author/"], .author-group a[href*="/author/"], .byline a[rel="author"], .authors > a[href]:not([href^="#"]):not([href^="mailto:"]):not([href*="orcid.org"])';
  const authorCards = '.author-card, .author-popover, .author-details, .author-modal, .author-overlay, .author-panel, .author-workspace, [data-testid="author-details"], [data-testid="author-card"], [role="dialog"], [role="tooltip"]';
  const scienceDirectAuthorGroup = '#author-group, .author-group, .chapter-authors, .chapter-author-group, .chapter-author-list, [data-testid*="author-group" i], .chapter-header .authors, .chapter-byline, .author-group__authors, .chapter-header [data-testid="authors"]';
  const correspondence = /correspond(?:ing|ence|ent)|corresp\b|通讯作者|通信作者|联系作者/i;
  const institutionNotes = '.affiliations li, .affiliations > div, .affiliations > p, .affiliation, .author-affiliation, .institution, [id^="aff" i], [id^="af0" i], [data-affiliation-id]';
  const noteNodes = `${institutionNotes}, [id^="cor" i], .correspondence, .corresponding-author, .corresp, .author-notes li`;
  const unrelated = 'nav, footer, .coauthors, .co-author, .coauthor, .collaborators, .publications, .references, #references, .related-articles, #gsc_rsb_co, [role="doc-bibliography"], .editors, .editor-group, [itemprop="editor"], .recommendations, .related-chapters, .chapter-navigation, .table-of-contents, [data-testid*="recommend" i]';
  const affiliationNodes = '[itemprop="affiliation"], [itemprop="worksFor"], .affiliation, .author-affiliation, .institution, .organization, [data-affiliation]';
  const textOf = (node) => cleanText(node?.getAttribute?.('content') || node?.textContent);

  function mailAddresses(text) {
    return cleanText(text).replace(/%40/gi, '@').match(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi) || [];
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
      const key = cleanText(ref).replace(/^#/, '').toLowerCase();
      const keys = notes.has(key) ? [key] : key.split(/[\s,;]+/).flatMap((part) =>
        /^(?:[a-z]{1,3}|\d+|[*†‡✉])[*†‡✉]*$/.test(part) ? part.match(/\d+|[a-z]|[*†‡✉]/g) : [part]);
      for (const id of keys) {
        const note = notes.get(id) ?? (/^b(?:aff|cor)\d+$/.test(id) && notes.get(id.slice(1)));
        if (!note) continue;
        if (note.affiliation) data.affiliations.push(note.affiliation);
        if (note.unit) (data.affiliationDetails ??= []).push(note.unit);
        if (note.corresponding) {
          data.isCorrespondingAuthor = true;
          data.emails.push(...note.emails);
        }
      }
    }
  }

  function affiliationText(node) {
    const copy = node.cloneNode(true);
    for (const mark of copy.querySelectorAll('sup, .label, .affiliation-label, .affiliation-number, [role="doc-backlink"]')) mark.remove();
    return textOf(copy).replace(/^[,.:;\s]+/, '');
  }

  function bylineNotes() {
    const notes = new Map();
    for (const node of document.querySelectorAll(noteNodes)) {
      if (node.closest(unrelated) || node.matches('a, button, sup, .author-ref') || node.querySelector('li, .affiliation, .author-name')) continue;
      const label = textOf(node.querySelector('sup, .label, .affiliation-label, .affiliation-number'));
      const keys = [node.id, node.getAttribute('data-affiliation-id'), label];
      const content = textOf(node);
      if (content.length > 800) continue;
      if (correspondence.test(`${node.className} ${content}`) || /^cor(?:r|resp)?[-_]?\d+$/i.test(node.id)) {
        const emails = unique([...mailAddresses(content), ...contactInfo(node).emails.map(emailOf)]);
        addNote(notes, keys, { corresponding: true, emails: emails.length === 1 ? emails : [] });
      } else if (node.matches(institutionNotes)) {
        const affiliation = affiliationText(node);
        if (affiliation.length > 2) addNote(notes, keys, { affiliation, unit: affiliationFromDom(node) });
      }
    }
    return notes;
  }

  function contactInfo(root) {
    const data = { emails: [], affiliations: [], affiliationDetails: [], links: [], orcid: [], roles: [], subjects: [] };
    if (!root?.querySelectorAll) return data;
    const own = (selector) => Array.from(root.querySelectorAll(selector)).filter((node) => !node.closest(unrelated));
    const links = [root, ...own('a[href], [itemprop="url"], [data-profile-url], [data-author-url], [data-href], [data-url], [data-profile], [data-author-link]')];
    for (const a of links) {
      const href = a.getAttribute?.('data-profile-url') || a.getAttribute?.('data-author-url') || a.getAttribute?.('data-author-link') ||
        a.getAttribute?.('data-href') || a.getAttribute?.('data-url') || a.getAttribute?.('data-profile') || a.getAttribute?.('href') || a.getAttribute?.('content');
      if (!href) continue;
      if (/^mailto:/i.test(href)) data.emails.push(href);
      else if (!href.startsWith('#') && !a.closest?.(affiliationNodes)) {
        const url = profileLink(href);
        if (url && (a === root || profileId(url) || a.matches('[itemprop="url"], [rel~="author"], [data-profile-url], [data-author-url], [data-author-link], [data-href], [data-url], [data-profile], .author-name, .profile-link') ||
            /\/(?:authors?|profiles?|people|researchers?)\//i.test(url) || /profile|homepage|个人主页/i.test(textOf(a)))) data.links.push(url);
      }
    }
    for (const node of [root, ...own('[data-orcid], [data-email], [data-email-address], [data-contact-email], [itemprop="email"], .email, .orcid, [itemprop="identifier"]')]) {
      data.orcid.push(node.getAttribute?.('data-orcid') || textOf(node));
      const attributes = ['data-email', 'data-email-address', 'data-contact-email', 'aria-label', 'title', 'data-tooltip', 'data-value']
        .map((key) => node.getAttribute?.(key)).filter(Boolean).join(' ');
      data.emails.push(...mailAddresses(attributes));
      if (node !== root || node.matches?.('.email, [itemprop="email"]')) data.emails.push(...mailAddresses(textOf(node)));
    }
    if (root.getAttribute?.('data-affiliation')) data.affiliations.push(root.getAttribute('data-affiliation'));
    for (const node of own(affiliationNodes)) {
      data.affiliations.push(node.getAttribute('data-affiliation') || affiliationText(node));
      const detail = affiliationFromDom(node);
      if (detail) data.affiliationDetails.push(detail);
    }
    for (const node of own('[itemprop="jobTitle"], .job-title, .position')) data.roles.push(textOf(node));
    for (const node of own('[itemprop="knowsAbout"], .research-interests')) data.subjects.push(textOf(node));
    return data;
  }

  function authorLabel(node) {
    if (!node) return '';
    const copy = node.cloneNode(true);
    for (const mark of copy.querySelectorAll('sup, svg, .author-ref, .orcid, .email, a[href^="mailto:"], a[href^="#aff"], .affiliation, [aria-hidden="true"], .visually-hidden, .sr-only, .u-visually-hidden, .react-xocs-icon-only-link')) mark.remove();
    return cleanText(node.getAttribute('data-author-name') || textOf(copy));
  }

  function bylineName(node) {
    const given = textOf(node.querySelector('.given-name')) || textOf(node.querySelector('[itemprop="givenName"], .givenName, .first-name'));
    const family = textOf(node.querySelector('.surname')) || textOf(node.querySelector('[itemprop="familyName"], .family-name, .last-name'));
    return cleanText([given, family].join(' '));
  }

  function cardName(card) {
    return cleanText(card.getAttribute('data-author-name')) || bylineName(card) ||
      authorLabel(card.querySelector('.author-name, [itemprop="name"], .name, .author-card-title, .author-panel__name') || card.querySelector('h2, h3, h4'));
  }

  function authorEvidence(scope, notes) {
    const data = contactInfo(scope);
    const refs = [];
    const markers = 'sup, .author-ref, [href^="#"], [data-affiliation-ids], [data-rid], [data-corresponding], [title], [aria-label], [alt], [aria-controls], [aria-describedby], [data-target], [class*="corresp" i], svg title, svg use';
    for (const node of [scope, ...Array.from(scope.querySelectorAll?.(markers) || [])]) {
      if (!node.getAttribute) continue;
      const attr = (key) => node.getAttribute(key) || '';
      const label = ['aria-label', 'title', 'alt', 'class', 'xlink:href'].map(attr).join(' ') + (node.matches('svg title, svg use') ? textOf(node) + attr('href') : '');
      if (isExplicit(attr('data-corresponding')) || correspondence.test(label)) data.isCorrespondingAuthor = true;
      data.emails.push(...mailAddresses(label));
      if (node.matches('sup, .author-ref')) {
        const mark = textOf(node);
        refs.push(mark);
        if (!notes.has(mark.toLowerCase()) && /^b?(?:aff|cor|af)\d+$/i.test(node.id)) refs.push(node.id);
      }
      const target = attr('href').startsWith('#') ? attr('href') : '';
      const ids = [target, attr('data-affiliation-ids'), attr('data-rid'), attr('aria-controls'), attr('aria-describedby'), attr('data-target')].join(' ').split(/[\s,;]+/).filter(Boolean);
      for (const id of ids) {
        const key = id.replace(/^#/, '');
        if (notes.has(key.toLowerCase()) || /^b?(?:aff|cor|af)\d+$/i.test(key)) refs.push(key);
        const card = document.getElementById?.(key);
        if (!card || !card.matches(authorCards) || card.closest(unrelated) || card.querySelectorAll('.author-name, [itemprop="author"]').length > 1) continue;
        // A single popover can serve every author. Named cards are matched separately below.
        if (cardName(card)) continue;
        const owners = Array.from(document.querySelectorAll('[aria-controls], [aria-describedby], [data-target], a[href^="#"]')).filter((owner) =>
          ['aria-controls', 'aria-describedby', 'data-target', 'href'].some((attribute) => cleanText(owner.getAttribute(attribute)).split(/\s+/).some((id) => id.replace(/^#/, '') === key)));
        if (owners.length !== 1 || owners[0] !== node) continue;
        const extra = contactInfo(card);
        for (const field of Object.keys(extra)) data[field].push(...extra[field]);
        if (correspondence.test(textOf(card))) data.isCorrespondingAuthor = true;
      }
    }
    applyNotes(data, notes, refs);
    return data;
  }

  // These are document-local references (e.g. bau2-profile → au2), not identity keys.
  function authorRef(value) {
    const id = cleanText(value).replace(/^#/, '').replace(/-(?:profile|email|correspondence|details)$/i, '').replace(/^b(?=au\d)/i, '');
    return /^(?:au(?:thor)?[-_]?\d+|[\w-]{1,70})$/i.test(id) ? id : '';
  }

  function rememberOwner(owners, id, name) {
    const key = authorRef(id);
    if (!key) return;
    if (!owners.has(key)) owners.set(key, name);
    else if (nameKey(owners.get(key)) !== nameKey(name)) owners.set(key, null);
  }

  function ownerRefs(node) {
    return unique(['id', 'name', 'data-author-id', 'data-author-ref', 'data-rid', 'aria-labelledby']
      .map((field) => authorRef(node.getAttribute?.(field))));
  }

  function domByline(notes, owners) {
    const sd = isScienceDirectArticle();
    const group = sd && (document.querySelector('#author-group') || Array.from(document.querySelectorAll(scienceDirectAuthorGroup)).find((el) => !el.closest(unrelated)));
    const people = [];
    const visited = new Set();
    const candidates = group ? group.querySelectorAll('a, button, [itemprop="author"], .author, .chapter-author, .author-name, .author-info, [data-author-name], [data-author-id], .react-xocs-alternative-link, .given-name') : document.querySelectorAll(authorNodes);
    for (let node of candidates) {
      let pairedName = '';
      if (node.matches?.('.given-name')) {
        if (node.nextElementSibling?.matches('.surname') && (node.parentElement === group || node.parentElement.querySelectorAll('.given-name').length > 1)) {
          pairedName = cleanText(`${textOf(node)} ${textOf(node.nextElementSibling)}`);
          node = node.nextElementSibling;
        } else node = node.parentElement;
      }
      if (!node || node === group || node.closest?.(unrelated) || node.closest?.(authorCards) ||
          node.closest?.('sup, .author-ref, .react-xocs-icon-only-link, a[href^="mailto:"], a[href*="orcid.org"], .affiliations, .correspondence')) continue;
      if (node.querySelectorAll?.('.given-name')?.length > 1) continue;
      let name = pairedName || bylineName(node);
      if (!name && node.cloneNode) {
        const label = node.querySelector('[itemprop="name"], [data-author-name], .author-name, .authorName, [rel~="author"], .name') || node;
        name = cleanText(node.getAttribute('data-author-name')) || authorLabel(label);
      }
      if (!name || name.length > 160 || !/\p{L}/u.test(name) || name.includes('@') || /^(?:(?:show (?:more|less)|view (?:more|profile|affiliations)|author links?|authors?|e-?mail|corresponding author|orcid|expand|collapse)\b|显示更多|收起|展开|邮箱)/i.test(name)) continue;
      const card = node.closest?.('.author, .author-info, .chapter-author, [itemprop="author"], .loa__author, li') || node;
      const scope = card === group || card.querySelectorAll?.('.given-name, .author-name')?.length > 1 ? node : card;
      if (visited.has(scope) || Array.from(visited).some((parent) => parent.contains?.(node))) continue;
      visited.add(scope);
      const controls = [scope, node, ...Array.from(scope.querySelectorAll?.('[name^="bau"], [data-author-id], [aria-controls]') || [])];
      for (const control of controls) {
        for (const id of [...ownerRefs(control), control.getAttribute?.('aria-controls')]) rememberOwner(owners, id, name);
      }
      const parts = [scope];
      // On some publishers the correspondence and email controls are siblings of the name.
      for (let next = scope.nextElementSibling; next && parts.length < 8; next = next.nextElementSibling) {
        if (next.querySelector('.given-name, .surname, .author-name, [itemprop="author"]') || next.matches('.author, .author-name, .chapter-author, [itemprop="author"]')) break;
        if (!next.matches('sup, .author-ref, .react-xocs-icon-only-link, a[href^="mailto:"], a[href^="#"], [data-email], [data-email-address], [aria-label*="correspond" i], .corresponding-author')) break;
        if (ownerRefs(next).some((id) => /^au\d+$/i.test(id) && !ownerRefs(node).includes(id))) break;
        parts.push(next);
      }
      const authors = parts.map((part) => {
        const info = authorEvidence(part, notes);
        if (part === scope) info.links.push(profileLink(node.closest?.('a[href]')?.href));
        if (!info.emails.length && part.matches?.('.author, [itemprop="author"], .author-info')) info.emails.push(...inlineEmails(part));
        return { ...person(name, info), isCorrespondingAuthor: info.isCorrespondingAuthor };
      });
      people.push(sameByline(authors, people.length));
    }
    if (!people.length && group && isScienceDirectChapter() && !group.querySelector?.('button, a, .affiliation, .editors')) {
      const byline = textOf(group).replace(/^(?:authors?|by)\s*:?\s*/i, '');
      const names = byline.split(/\s*(?:;|；|、|\s+and\s+|\s+&\s+)\s*/i).flatMap((part) => {
        const split = part.split(/,\s*/);
        return split.every((label) => /\S\s+\S/.test(label)) ? split : [part];
      });
      if (names.every((s) => s && s.length < 100 && !/[@:]/.test(s))) people.push(...names.map((s) => person(s)));
    }
    return people;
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

  function stateAuthor(node, notes) {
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
      isCorrespondingAuthor: isExplicit(node.isCorrespondingAuthor ?? node.corresponding ?? node.$?.corresponding),
    };
    const refs = [...values(node.affiliationIds), ...values(node.correspondenceIds)];
    for (const child of fields) {
      if (tagOf(child) === 'cross-ref') refs.push(...cleanText(child.$?.refid || stateText(child)).split(/[\s,]+/));
      if (tagOf(child) === 'correspondence') data.isCorrespondingAuthor = true;
      if (/^(?:e-address|email|email-address|encoded-e-address)$/.test(tagOf(child))) data.emails.push(stateText(child), child.$?.href, child.$?.['xlink:href']);
    }
    applyNotes(data, notes, refs);
    return { ...person(name, data), isCorrespondingAuthor: data.isCorrespondingAuthor };
  }

  function articleState(doi) {
    const result = { dates: {}, notes: new Map(), authors: [], owners: new Map() };
    if (!isScienceDirectArticle()) return result;
    const pii = location.pathname.match(/\/pii\/([^/]+)/i)?.[1];
    const matches = (obj) => (!doi || !obj?.doi || normalizeDoi(obj.doi) === doi) &&
      (!pii || !obj?.pii || cleanText(obj.pii).toLowerCase() === pii.toLowerCase());
    for (const script of document.querySelectorAll(`${stateScripts}, script:not([src]):not([type])`)) {
      const source = script.textContent.trim();
      if (source.length > 10000000 || !/author|history|received|revised|accepted|availableOnline|versionOfRecord/i.test(source)) continue;
      let state;
      try { state = JSON.parse(source.replace(/^(?:window\.)?__(?:PRELOADED_STATE|INITIAL_STATE)__\s*=\s*/, '').replace(/;$/, '')); }
      catch { continue; }
      const root = state?.props?.pageProps || state?.initialState || state;
      if (!root || !matches(root) || !matches(root.article) || !matches(root.article?.metadata) || !matches(root.chapter)) continue;
      const people = [];
      const visit = (node, key, depth = 0) => {
        if (!node || depth > 10) return;
        if (Array.isArray(node)) {
          for (const child of node) visit(child, key, depth + 1);
          return;
        }
        const tag = tagOf(node) || key;
        if (/^(?:article[-_]?history|history|dates|publicationDates|date[-_]?(?:received|revised|accepted|available|published)|(?:received|revised|accepted|availableOnline|versionOfRecord)(?:Date)?)$/i.test(tag)) {
          stateDates(result.dates, node, tag);
        } else if (tag === 'author' || (tag === 'authors' && (node.name || node.fullName || node.givenName || node.firstName || node.surname))) {
          people.push(node);
        } else if (/^(affiliation|correspondence|affiliations)$/.test(tag) && (node.$?.id || node.id || node.label)) {
          const keys = [node.$?.id, node.id, node.label, stateText(partsOf(node).find((n) => tagOf(n) === 'label'))];
          const content = node.text || node.name || stateText(node);
          if (tag === 'correspondence') {
            const emails = unique([...values(node.email), ...mailAddresses(content)].map(emailOf));
            addNote(result.notes, keys, { corresponding: true, emails: emails.length === 1 ? emails : [] });
          } else if (content) addNote(result.notes, keys, { affiliation: cleanText(content), unit: normalizeAffiliation({ ...node, name: content }) });
        } else if (typeof node === 'object' && /^(?:root|article|chapter|articleInfo|chapterInfo|articleDetails|metadata|front|head|authors|author[-_]?group|affiliations|content|data|\$\$)$/i.test(tag) && matches(node)) {
          for (const [field, child] of Object.entries(node)) {
            if (/^(?:article|chapter|articleInfo|chapterInfo|articleDetails|metadata|front|head|authors?|author[-_]?group|affiliations?|correspondence|article[-_]?history|history|dates|publicationDates|(?:date)?(?:received|revised|accepted|availableOnline|versionOfRecord)(?:Date)?|\$\$)$/i.test(field) ||
                (field === 'content' && /author|history|affiliation|articleInfo/i.test(tag)) || (field === 'data' && tag === 'root')) visit(child, field, depth + 1);
          }
        }
      };
      visit(root, 'root');
      const authors = [];
      for (const node of people) {
        const author = stateAuthor(node, result.notes);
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

  const contactNodes = '.correspondence, .corresponding-author, .corresp, [id^="corresp" i], [id^="cor0" i], .author-emails, .email-address, .e-address, a[name$="-profile"], a[data-author-id], a[data-author-ref], [data-author-ref], [data-author-id][data-email]';

  function bylineExtras(primary, owners, notes) {
    const extras = new Map();
    const names = primary.map((p) => nameKey(p.name));
    for (const card of document.querySelectorAll(`${authorCards}, ${contactNodes}`)) {
      if (card.closest(unrelated) || card.querySelectorAll('.given-name, .author-name').length > 1) continue;
      const panel = card.matches(authorCards);
      const label = cardName(card) || (card.matches('a') ? authorLabel(card) : '');
      const known = unique(ownerRefs(card).map((id) => owners.get(id)));
      if (known.length > 1) continue;
      let name = known[0] || '';
      if (names.includes(nameKey(label))) {
        if (name && nameKey(name) !== nameKey(label)) continue;
        name = label;
      }
      const content = textOf(card);
      if (!name && !panel && content.length <= 800) {
        const matches = primary.filter((p) => {
          const full = cleanText(p.name);
          if (!full || (!/\s/.test(full) && !/^\p{Script=Han}{2,}$/u.test(full))) return false;
          const literal = full.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          return new RegExp(`(?:^|[^\\p{L}])${literal}(?:$|[^\\p{L}])`, 'iu').test(content);
        });
        if (matches.length === 1) name = matches[0].name;
      }
      if (!primary.length && card.matches('.author-card')) name = label;
      if (!name || name.length > 160 || (primary.length && !names.includes(nameKey(name)))) continue;
      const info = authorEvidence(card, notes);
      if (!info.emails.length) info.emails.push(...inlineEmails(card));
      if (!panel && unique(info.emails.map(emailOf)).length > 1) info.emails = [];
      const entry = { ...person(name, info), isCorrespondingAuthor: info.isCorrespondingAuthor || correspondence.test(content) };
      const key = nameKey(name);
      if (!extras.has(key)) extras.set(key, []);
      extras.get(key).push(entry);
    }
    return [...extras.values()].filter((parts) => !identityConflict(parts)).map((parts) => sameByline(parts, 0));
  }

  function extractByline(jsonLd, items, embedded) {
    const meta = metaByline();
    const structured = values(jsonLd?.author || jsonLd?.creator).map((a) => fromJsonAuthor(a, items)).filter((p) => p.name);
    const notes = bylineNotes();
    for (const [key, note] of embedded.notes) if (!notes.has(key)) notes.set(key, note);
    const dom = domByline(notes, embedded.owners);
    const fallback = getMetaValues('dc.creator', 'dcterms.creator', 'author').map((name) => person(name));
    const lists = [meta, structured, embedded.authors, dom, fallback];
    let primary = lists.find((list) => list.length) || [];
    for (const list of [embedded.authors, dom]) {
      if (list.length > primary.length && primary.every((p) => list.some((q) => nameKey(p.name) === nameKey(q.name)))) primary = list;
    }
    const cards = bylineExtras(primary, embedded.owners, notes);
    // Exact name alignment is permitted only within one unambiguous byline.
    if (!primary.length) primary = cards;
    const counts = new Map();
    const extras = new Map();
    for (const p of primary) counts.set(nameKey(p.name), (counts.get(nameKey(p.name)) || 0) + 1);
    for (const list of [meta, structured, embedded.authors, dom, cards]) {
      if (list === primary) continue;
      const keys = list.map((p) => nameKey(p.name));
      for (const p of list) {
        const key = nameKey(p.name);
        if (keys.indexOf(key) !== keys.lastIndexOf(key)) continue;
        if (!extras.has(key)) extras.set(key, []);
        extras.get(key).push(p);
      }
    }
    return primary.map((p, i) => {
      const key = nameKey(p.name);
      const sources = [p, ...(extras.get(key) || []).filter((q) => q !== p)];
      return counts.get(key) !== 1 || identityConflict(sources) ? signedAuthor(p, i) : sameByline(sources, i);
    });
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
      document.title,
    ];
    for (const value of candidates) {
      if (typeof value !== 'string') continue;
      const title = cleanText(value).replace(/^(?:article|paper)\s*[:|-]\s*/i, '');
      if (!isPlaceholderTitle(title)) return title;
    }
    return '';
  }

  function extractDates(jsonLd, embedded = {}) {
    const history = pageHistory();
    const meta = {
      receivedDate: getFirstMeta('citation_received', 'citation_received_date', 'article:received', 'prism.received', 'dateReceived', 'date_received', 'received', 'submitted') || jsonLd?.dateReceived || jsonLd?.dateSubmitted,
      revisedDate: getFirstMeta('citation_revised', 'citation_revision_date', 'citation_revised_date', 'article:revised', 'dateRevised', 'date_revised', 'revised') || jsonLd?.dateRevised,
      acceptedDate: getFirstMeta('citation_accepted', 'citation_accepted_date', 'article:accepted', 'prism.accepted', 'dateAccepted', 'date_accepted', 'accepted') || jsonLd?.dateAccepted,
      availableOnlineDate: getFirstMeta('citation_online_date', 'citation_available_online_date', 'prism.onlineDate', 'dateAvailable') || jsonLd?.dateAvailable,
      versionOfRecordDate: getFirstMeta('citation_version_of_record_date', 'version_of_record_date', 'dateVersionOfRecord') || jsonLd?.dateVersionOfRecord,
      publishedDate: getFirstMeta('citation_publication_date', 'citation_date', 'article:published_time', 'prism.publicationDate', 'dc.date', 'dc.date.issued', 'dcterms.issued', 'datePublished', 'publication_date') || jsonLd?.datePublished,
    };
    const dates = {};
    for (const key of dateFields) {
      const value = parseDate(meta[key]);
      const candidates = key === 'publishedDate' ? [value, history[key]] : [history[key], embedded[key], value];
      dates[key] = candidates.find((s) => /^\d{4}-\d{2}-\d{2}$/.test(s)) || candidates.find((s) => /^\d{4}$/.test(s)) || '';
    }
    return dates;
  }

  function dateUpdates(record, paper) {
    const patch = {};
    for (const key of dateFields) {
      const next = paper[key];
      if (!next || next === record[key]) continue;
      // Before 0.4 a shared paragraph could make every field equal to Received.
      const repeated = key !== 'receivedDate' && record[key] === record.receivedDate;
      const outdated = key === 'revisedDate' && next > record[key];
      if (!record[key] || next.length > record[key].length || ((repeated || outdated) && next.length >= record[key].length)) patch[key] = next;
    }
    return patch;
  }

  function displayAuthors(row) {
    return row.authorDetails?.length ? row.authorDetails : values(row.authors).map((name) => person(name));
  }

  function mergeByline(row, paper) {
    const existing = displayAuthors(row).slice();
    const incoming = displayAuthors(paper);
    if (!existing.length) return incoming.map((p, i) => signedAuthor(p, i));
    const originalCount = existing.length;
    const order = [];
    const byKey = new Map();
    const names = new Map();
    const repeated = new Set();
    for (const p of incoming) {
      const key = nameKey(p.name);
      if (names.has(key)) repeated.add(key);
      names.set(key, true);
    }
    names.clear();
    existing.forEach((p, i) => {
      const key = nameKey(p.name);
      if (names.has(key)) repeated.add(key);
      names.set(key, i);
      for (const token of identityKeys(p)) byKey.set(token, byKey.has(token) ? -1 : i);
    });
    for (const p of incoming) {
      const key = nameKey(p.name);
      const matches = [...new Set(identityKeys(p).filter((id) => byKey.has(id)).map((id) => byKey.get(id)))];
      if (matches.length > 1 || matches.includes(-1)) continue;
      const index = matches[0] ?? (repeated.has(key) ? undefined : names.get(key));
      if (index === undefined) {
        if (!names.has(key) || (p.orcid && !existing.some((q) => q.orcid === p.orcid))) order.push(existing.push(p) - 1);
      } else if (!identityConflict([existing[index], p])) {
        existing[index] = sameByline([existing[index], p], index);
        order.push(index);
      }
    }
    // A complete later byline can restore authors omitted by a collapsed preview.
    const complete = incoming.length > originalCount && order.length === incoming.length && new Set(order).size === existing.length;
    return (complete ? order.map((i) => existing[i]) : existing).map((p, i) => signedAuthor(p, i));
  }

  // Each occurrence starts separate, including identical bare names. Join on
  // stable evidence, rejecting ambiguous bridges and conflicting platform IDs.
  function authorIndex(rows) {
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
    for (const key of [...buckets.keys()].sort((a, b) => rank(a) - rank(b))) {
      const groups = [...new Set(buckets.get(key).map((ref) => ref.group))];
      if (groups.length < 2) continue;
      const all = groups.flatMap((g) => g.refs);
      if (new Set(all.map((r) => r.row.key)).size !== all.length || identityConflict(all.map((r) => r.author))) continue;
      const merged = { refs: all };
      for (const ref of all) ref.group = merged;
    }
    return { byPaper, buckets, groups: [...new Set(refs.map((r) => r.group))] };
  }

  function profileSite() {
    const host = location.hostname.replace(/^www\./, '');
    if (/^scholar\.google\./.test(host)) return 'scholar';
    if (host === 'orcid.org') return 'orcid';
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
    if (isVerificationPage(document.body?.innerText || '')) return null;
    const items = readJsonLd();
    const page = items.find((n) => jsonLdTypes(n).includes('profilepage'));
    const people = items.filter((n) => jsonLdTypes(n).includes('person'));
    if (!page?.mainEntity && people.length > 1) return null;
    const owner = resolveNode(page?.mainEntity, items) || (people.length === 1 ? people[0] : null);
    if (site === 'campus' && !page && (getFirstMeta('citation_title', 'citation_doi') || findArticleJsonLd(items))) return null;
    const selectors = {
      scholar: '#gsc_prf_i',
      orcid: 'app-record-header, app-record-personal, .record-header, .personal-info, [itemtype$="/Person"]',
      rg: '[data-testid="profile-header"], .profile-header, .researcher-info, [itemtype$="/Person"], [class*="profile-header__info"]',
      campus: '[itemtype$="/Person"], .faculty-profile, .person-profile, .profile-header, .faculty-info, .profile-info, .person-info, .teacher-info, .staff-profile',
    };
    const panels = document.querySelectorAll(selectors[site]);
    if (site !== 'orcid' && panels.length > 1 && !Array.from(panels).every((el) => panels[0].contains(el))) return null;
    const root = panels[0] || (site === 'campus' && id ? document.querySelector('main header, main .contact-info, main .profile') : null);
    if (site === 'campus' && !root && !id && !page && !owner) return null;
    const structured = owner && jsonLdTypes(owner).includes('person') ? fromJsonAuthor(owner, items) : null;
    const label = textOf(root?.querySelector('#gsc_prf_in, [itemprop="name"], h1, .profile-name, .name, .record-name')) ||
      textOf(document.querySelector('h1, #gsc_prf_in, app-record-name .name'));
    const name = structured?.name || label;
    if (!name || name.length > 160 || isPlaceholderTitle(name)) return null;
    // Never scan a whole page of coauthors, publications or directory listings.
    const data = contactInfo(root);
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

  async function syncAuthorProfile(profile, token) {
    const keys = identityKeys(profile);
    if (!keys.length || identityConflict([profile])) return false;
    loadRecords();
    if (token !== navigationToken) return false;
    const { buckets } = authorIndex(records);
    const matches = new Set(keys.flatMap((key) => buckets.get(key) || []).map((ref) => ref.group));
    if (matches.size !== 1) return false;
    const [{ refs }] = matches;
    if (identityConflict([profile, ...refs.map((r) => r.author)])) return false;
    let changed = false;
    for (const { row, index, author } of refs) {
      const updated = signedAuthor(combinePeople([author, profile]), index, author.isCorrespondingAuthor);
      if (JSON.stringify(author) === JSON.stringify(updated)) continue;
      row.authorDetails = displayAuthors(row).slice();
      row.authorDetails[index] = updated;
      changed = true;
    }
    if (changed) await saveRecords();
    return changed;
  }

  function extractPaper() {
    // Leave this navigation untracked until the publisher replaces the interstitial.
    const bodyText = document.body?.innerText || '';
    if (NON_PAPER_HOST_PATTERN.test(location.hostname) || isVerificationPage(bodyText)) return null;
    const jsonLdItems = readJsonLd();
    const jsonLd = findArticleJsonLd(jsonLdItems);
    const canonicalUrl = normalizeUrl(
      document.querySelector('link[rel~="canonical"]')?.href ||
      getFirstMeta('og:url') ||
      location.href
    );
    const title = extractTitle(jsonLd);
    if (!title) return null;
    const doi = extractDoi(jsonLd, canonicalUrl);
    const embedded = articleState(doi);
    const authorDetails = extractByline(jsonLd, jsonLdItems, embedded);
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
    const paperMarkerCount = paperMarkerPatterns.filter((pattern) => pattern.test(bodyText)).length;
    const hasPaperWords = paperMarkerCount >= 2;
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
      authors,
      authorDetails,
      ...publicationInfo(jsonLd, jsonLdItems),
      ...dates,
      doi,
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

  function loadRecords() {
    syncRecords(readRecords());
  }

  // A notification is not a page visit. Never write a snapshot back here.
  function syncRecords(next) {
    if (!Array.isArray(next) || JSON.stringify(records) === JSON.stringify(next)) return;
    records = next;
    if (currentPaper) {
      const latest = findRecordForPaper(currentPaper);
      if (!latest && trackedRecord) {
        removedInDocument.add(trackedRecord.key);
        for (const link of values(trackedRecord.sourceUrls)) removedInDocument.add(link);
      }
      trackedRecord = latest || null;
    }
    widget?.refreshIfOpen();
  }

  function catchUp() {
    try { syncRecords(readRecords()); }
    catch { widget?.showToast(text.storageError); }
  }

  function refreshVisiblePage() {
    if (document.hidden || document.prerendering) return;
    // Storage events and publisher DOM updates are independent. Read both on return.
    catchUp();
    scheduleTrack(0);
  }

  function listenForHistory() {
    if (typeof GM_addValueChangeListener === 'function') {
      try {
        GM_addValueChangeListener(STORAGE_KEY, (_key, _old, next, remote) => {
          if (remote === false) return;
          if (Array.isArray(next)) syncRecords(next);
          else catchUp();
        });
      } catch { /* Activation still re-reads the shared history. */ }
    } else if (typeof GM_getValue !== 'function') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY || event.key === null) catchUp();
      });
    }
    let settled;
    const activate = () => {
      clearTimeout(settled);
      if (document.hidden) return;
      refreshVisiblePage();
      const token = navigationToken;
      // A restored page can become visible before its storage or article is ready.
      settled = setTimeout(() => { if (token === navigationToken) refreshVisiblePage(); }, 550);
    };
    document.addEventListener('visibilitychange', activate);
    document.addEventListener('resume', activate);
    window.addEventListener('pageshow', activate);
    window.addEventListener('focus', activate);
  }

  async function saveRecords() {
    records.sort((a, b) => String(b.lastSeenAt).localeCompare(String(a.lastSeenAt)));
    if (records.length > MAX_RECORDS) records = records.slice(0, MAX_RECORDS);
    if (typeof GM_setValue === 'function') {
      await GM_setValue(STORAGE_KEY, records);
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
    const previousDay = [visits.days[key], record?.key && visits.days[record.key]]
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
      if (isPlaceholderTitle(record.title)) record.title = paper.title;
      record.authorDetails = mergeByline(record, paper);
      record.authors = record.authorDetails.map((p) => p.name);
      Object.assign(record, venueUpdates(record, paper));
      Object.assign(record, dateUpdates(record, paper));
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

    if (original !== JSON.stringify(record)) await saveRecords();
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
  const messages = {
    en: {
      open: 'View saved papers', heading: 'Saved papers', close: 'Close', language: 'Language', auto: 'Follow browser',
      csv: 'Export CSV', json: 'Export JSON', clear: 'Clear history', delete: 'Delete paper', back: 'All papers',
      sort: 'Sort by', group: 'Group by', none: 'None', recent: 'Last opened', count: 'Open count',
      journal: 'Journal', year: 'Publication year', publisher: 'Publisher', author: 'Author',
      current: 'Current paper', role: 'Role', allRoles: 'All roles', first: 'First', corresponding: 'Corresponding',
      previous: 'Back', website: 'Website', noSaved: 'No papers left in this view.',
      both: 'First & corresponding', noResults: 'No papers match this role.',
      asc: 'Ascending', desc: 'Descending', unknown: 'Unspecified', more: 'Show more',
      confirmClear: 'Delete all papers and their author details? This cannot be undone.', confirmDelete: 'Delete this paper from your history?',
      empty: 'No papers yet. Open an article page to save it here.', untitled: 'Untitled paper', noAuthors: 'Authors unavailable',
      received: 'Received: ', accepted: 'Accepted: ', published: 'Published: ', firstOpened: 'First opened: ', lastOpened: 'Last opened: ',
      visits: (n) => n === 1 ? 'Opened once' : `Opened ${n} times`, paperCount: (n) => n === 1 ? '1 paper' : `${n} papers`,
      saved: 'Saved: ', languageError: 'Could not save your language preference.', storageError: 'Could not update history. Check storage and retry.',
      aliases: 'Also listed as', affiliations: 'Affiliations', roles: 'Position', subjects: 'Research topics',
      institution: 'Institution', location: 'Location', institutions: 'Institutions', locations: 'Locations',
      emails: 'Email', links: 'Links', sources: 'Profile sources',
      noProfile: 'No unique identifier. Only this byline is shown; names alone are not matched.',
      revised: 'Revised: ', availableOnline: 'Available online: ', versionOfRecord: 'Version of record: ',
      columns: ['Title', 'Authors', 'Received', 'Accepted', 'Published', 'DOI or URL', 'First opened', 'Last opened', 'Opens', 'Journal', 'Publisher', 'Open times', 'Revised', 'Available online', 'Version of record', 'First authors', 'Corresponding authors'],
    },
    zh: {
      open: '查看已记录论文', heading: '已记录论文', close: '关闭', language: '语言', auto: '跟随浏览器',
      csv: '导出 CSV', json: '导出 JSON', clear: '清空记录', delete: '删除论文', back: '全部论文',
      sort: '排序', group: '分组', none: '不分组', recent: '打开时间', count: '打开次数',
      journal: '期刊', year: '发布年份', publisher: '出版社', author: '作者',
      current: '当前论文', role: '署名', allRoles: '全部角色', first: '第一作者', corresponding: '通讯作者',
      previous: '返回', website: '网站', noSaved: '此页已没有记录。',
      both: '一作兼通讯', noResults: '没有符合该署名角色的论文。',
      asc: '升序', desc: '降序', unknown: '未提供', more: '显示更多',
      confirmClear: '确定清空全部论文和关联作者资料吗？此操作无法撤销。', confirmDelete: '确定从历史中删除这篇论文吗？',
      empty: '还没有记录。打开论文页面后，论文会自动出现在这里。', untitled: '无标题论文', noAuthors: '作者未识别',
      received: '收稿：', accepted: '接受：', published: '发布：', firstOpened: '首次打开：', lastOpened: '最近打开：',
      visits: (n) => `打开 ${n} 次`, paperCount: (n) => `${n} 篇论文`,
      saved: '已记录：', languageError: '无法保存语言偏好。', storageError: '无法更新历史记录，请检查存储后重试。',
      aliases: '其他署名', affiliations: '单位', roles: '职务', subjects: '研究方向',
      institution: '单位', location: '地点', institutions: '相关单位', locations: '相关地点',
      emails: '邮箱', links: '相关链接', sources: '资料来源',
      noProfile: '暂无唯一标识，仅显示本次署名，不按姓名合并。',
      revised: '修回：', availableOnline: '在线发表：', versionOfRecord: '正式版本：',
      columns: ['标题', '作者', '收到稿件日期', '接受日期', '发布日期', 'DOI或网页链接', '首次打开', '最近打开', '打开次数', '期刊', '出版社', '打开时间记录', '修回日期', '在线发表日期', '正式版本日期', '第一作者', '通讯作者'],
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

  function exportCsv() {
    const header = text.columns;
    const rows = records.map((record) => [
      record.title,
      (record.authors || []).join('; '),
      record.receivedDate,
      record.acceptedDate,
      record.publishedDate,
      record.doi || record.link,
      record.firstSeenAt,
      record.lastSeenAt,
      record.visitCount,
      record.journal,
      record.publisher,
      visitTimes(record).join('; '),
      record.revisedDate,
      record.availableOnlineDate,
      record.versionOfRecordDate,
      ...['first', 'corresponding'].map((role) => displayAuthors(record)
        .filter((author, i) => hasRole(author, i, role)).map((author) => author.name).join('; ')),
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    downloadFile('paper-reading-records.csv', csv, 'text/csv;charset=utf-8');
  }

  function exportJson() {
    downloadFile('paper-reading-records.json', JSON.stringify(records, null, 2), 'application/json;charset=utf-8');
  }

  function visitTimes(row) {
    return row.openTimes || unique([row.firstSeenAt, row.lastSeenAt]);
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
    return rows.slice().sort((a, b) => {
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
          if (hasRole(slot.author, slot.index, role)) add(slot.group, slot.group.refs[0].author.name, row);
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

  async function removePapers(key) {
    loadRecords();
    const removed = records.filter((row) => key == null || row.key === key);
    if (!removed.length) return;
    const before = records;
    records = key == null ? [] : records.filter((row) => row.key !== key);
    try { await saveRecords(); } catch (error) { records = before; throw error; }
    for (const row of removed) {
      removedInDocument.add(row.key);
      if (row.key === trackedRecord?.key) trackedRecord = null;
      for (const url of values(row.sourceUrls)) removedInDocument.add(url);
    }
  }

  function createWidget() {
    if (widget || !document.body) return widget;

    const host = document.createElement('div');
    host.id = 'paper-reading-tracker-widget';
    const shadow = host.attachShadow({ mode: 'closed' });
    shadow.innerHTML = `
      <style>
        :host { all: initial; color-scheme: light; direction: ltr; }
        * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
        button, select { cursor: pointer; color: #273954; background: white; border: 1px solid #d5dfe9; border-radius: 7px; font-size: 13px; min-height: 32px; padding: 5px 10px; }
        button:hover, select:hover { background: #edf5ff; border-color: #abc6e8; }
        button:active { background: #dcecff; }
        :focus-visible { outline: 2px solid #0865cc; outline-offset: 2px; }
        .button, .panel, .toast { position: fixed; z-index: 2147483647; right: 18px; bottom: 18px; }
        .button { width: 42px; height: 42px; padding: 0; border: 0; border-radius: 30%; background: transparent; box-shadow: 0 3px 12px #0b44833d; }
        .button svg { display: block; width: 100%; height: 100%; }
        .button:hover { filter: brightness(1.06); }
        .button:active { filter: brightness(.93); }
        .panel { bottom: 72px; width: min(660px, calc(100vw - 36px)); max-height: min(100vh - 92px, 740px); overflow: auto; display: flex; flex-direction: column; border: 1px solid #d5dfe9; border-radius: 16px; background: #fff; color: #14233b; box-shadow: 0 12px 40px #112c5130; font-size: 14px; line-height: 1.5; }
        .hidden { display: none !important; }
        .header, .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; flex: none; padding: 12px 18px; }
        .header strong { margin-right: auto; font-size: 17px; }
        label { font-size: 13px; color: #44546a; display: flex; align-items: center; gap: 7px; }
        select { padding: 4px 7px; }
        .close { display: grid; place-items: center; width: 32px; border-color: transparent; padding: 0; }
        .actions { border-top: 1px solid #e2e9f1; }
        [data-action="clear"] { margin-left: auto; border-color: transparent; color: #ab2938; }
        [data-action="clear"]:hover { background: #fff1f2; }
        .list { overflow: auto; overflow-anchor: none; padding: 0 18px; scrollbar-color: #bcccdc transparent; }
        .record { padding: 15px 0; border-bottom: 1px solid #e2e9f1; overflow-wrap: anywhere; }
        .record:last-child { border-bottom: 0; }
        .title { font-weight: 650; line-height: 1.4; }
        .meta { margin-top: 4px; color: #46576f; font-size: 13px; line-height: 1.65; font-variant-numeric: tabular-nums; white-space: pre-line; }
        .empty { padding: 30px 8px; color: #53667f; text-align: center; }
        .toast { right: 72px; max-width: min(420px, 100vw - 90px); padding: 10px 14px; border-radius: 10px; background: #14233b; color: #fff; box-shadow: 0 4px 16px #10264230; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
        .browse-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 0 18px 12px; border-bottom: 1px solid #dce5ee; }
        .browse-controls .role-control { margin-left: auto; }
        .browse-controls label { gap: 4px; }
        .browse-controls select { font-size: 12px; padding-inline: 5px; }
        .role { margin-left: 5px; font-size: 11px; font-weight: 600; color: #20558c; background: #e9f3ff; padding: 2px 5px; border-radius: 4px; }
        .role.corresponding { color: #126052; background: #e3f5ef; }
        .pinned { color: #095ebb; font-weight: 650; font-size: 12px; margin-bottom: 5px; }
        .group-heading { padding: 14px 0 6px; color: #405a7c; font-size: 13px; font-weight: 650; overflow-wrap: anywhere; }
        .title-line { display: flex; align-items: flex-start; gap: 8px; }
        .title { flex: 1; color: #14233b; font-size: 15px; text-decoration: none; text-underline-offset: 3px; }
        a:hover, .author-button:hover, .venue-button:hover { color: #0755aa; text-decoration: underline; }
        .author-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; font-size: 13px; }
        .author-button, .venue-button { min-height: 26px; max-width: 100%; padding: 0; border: 0; background: transparent; color: #095ebb; text-align: left; overflow-wrap: anywhere; text-underline-offset: 3px; }
        .author-button:hover, .venue-button:hover { background: transparent; }
        .venue-button { font-weight: 550; color: #21598c; vertical-align: baseline; }
        .delete-button { flex: none; display: grid; place-items: center; width: 32px; padding: 0; border-color: transparent; color: #53667f; }
        .delete-button:hover { color: #ab2938; background: #fff1f2; }
        .venue { color: #233f60; font-weight: 550; font-size: 13px; }
        .author-summary, .venue-summary { padding: 16px 0; border-bottom: 1px solid #e2e9f1; overflow-wrap: anywhere; }
        .venue-summary h2 { margin: 2px 0; }
        .unit-line { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 6px; }
        .unit-line [data-venue="location"] { font-weight: 400; }
        h2 { margin: 0 0 8px; font-size: 19px; }
        .author-summary a, .venue-summary a { color: #095ebb; text-underline-offset: 3px; }
        .author-summary b { font-weight: 600; margin-right: 8px; }
        summary { cursor: pointer; color: #095ebb; }
        .more { margin: 12px auto; display: block; }
        .header strong { overflow-wrap: anywhere; }
        @media (max-width: 560px) {
          .header, .actions, .browse-controls { padding-inline: 12px; gap: 6px; }
          .header label { order: 1; flex-basis: 100%; justify-content: space-between; }
          .browse-controls .role-control { margin-left: 0; }
          .browse-controls label { flex: auto; justify-content: space-between; }
          .actions button, select { padding-inline: 5px; }
          .list { padding-inline: 12px; min-height: 100px; }
        }
      </style>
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
      <section class="panel hidden" id="history" role="dialog" aria-labelledby="heading">
        <div class="header">
          <strong id="heading" data-label="heading"></strong>
          <button type="button" class="author-back hidden" data-label="back"></button>
          <label><span data-label="language"></span>
            <select class="language"><option value="auto" data-label="auto"></option><option value="zh" lang="zh-CN">简体中文</option><option value="en" lang="en">English</option></select>
          </label>
          <button type="button" class="close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M4 4l10 10M14 4 4 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>
        </div>
        <div class="browse-controls">
          <label><span data-label="sort"></span><select class="sort"><option value="recent" data-label="recent"></option><option value="count" data-label="count"></option><option value="journal" data-label="journal"></option></select></label>
          <select class="direction"><option value="desc" data-label="desc"></option><option value="asc" data-label="asc"></option></select>
          <label><span data-label="group"></span><select class="group"><option value="none" data-label="none"></option><option value="year" data-label="year"></option><option value="journal" data-label="journal"></option><option value="publisher" data-label="publisher"></option><option value="author" data-label="author"></option></select></label>
          <label class="role-control"><span data-label="role"></span><select class="role-filter"><option value="all" data-label="allRoles"></option><option value="first" data-label="first"></option><option value="corresponding" data-label="corresponding"></option><option value="both" data-label="both"></option></select></label>
        </div>
        <div class="list"></div>
        <div class="actions">
          <button data-action="csv" data-label="csv"></button>
          <button data-action="json" data-label="json"></button>
          <button data-action="clear" data-label="clear"></button>
        </div>
      </section>
      <div class="toast hidden" role="status"></div>
    `;
    document.body.appendChild(host);

    const button = shadow.querySelector('.button');
    const panel = shadow.querySelector('.panel');
    const list = shadow.querySelector('.list');
    const toast = shadow.querySelector('.toast');
    let toastTimer = null;
    const language = shadow.querySelector('.language');
    const sort = shadow.querySelector('.sort');
    const group = shadow.querySelector('.group');
    const close = shadow.querySelector('.close');
    const authorBack = shadow.querySelector('.author-back');
    let menuId;
    const direction = shadow.querySelector('.direction');
    const roleFilter = shadow.querySelector('.role-filter');
    const trail = [];
    let detail = null;
    let limit = 80;
    let formatter;
    const formatTime = (value) => {
      const date = new Date(value);
      return Number.isFinite(date.getTime()) ? formatter.format(date) : text.unknown;
    };
    const el = (tag, cls, content) => {
      const node = document.createElement(tag);
      if (cls) node.className = cls;
      if (content) node.textContent = content;
      return node;
    };
    const external = (href, label) => {
      if (!href) return el('span', '', label);
      const link = el('a', '', label);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      return link;
    };
    const venueButton = (type, label) => {
      const button = el('button', 'venue-button', label);
      button.dataset.venue = type;
      button.setAttribute('aria-label', `${text[type]}: ${label}`);
      return button;
    };
    function summaryButton(selector, label) {
      return Array.from(list.querySelectorAll(selector)).find((button) => !button.closest('.record') && button.textContent === label);
    }
    const renderVenue = (rows, affiliation) => {
      const { type, label } = detail;
      const section = el('section', 'venue-summary');
      section.append(el('div', 'meta', text[type]), el('h2', '', label));
      if (affiliation?.related.length) {
        const line = el('div', 'meta unit-line');
        line.append(el('b', '', text[`${affiliation.other}s`]));
        for (const name of affiliation.related) line.append(venueButton(affiliation.other, name));
        section.append(line);
      }
      const urls = affiliation?.sites || rows.map((row) => row[`${type}Url`]);
      const links = unique(urls.filter((href) => /^https?:\/\//i.test(href)).map(webLink));
      for (const href of links) {
        const line = el('div', 'meta');
        line.append(external(href, `${text.website}: ${new URL(href).hostname}`));
        section.append(line);
      }
      return section;
    };
    const renderRecord = (row) => {
      const item = el('article', 'record');
      item.dataset.key = row.key;
      if (trackedRecord?.key === row.key) item.append(el('div', 'pinned', text.current));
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
      displayAuthors(row).forEach((author, i) => {
        if (detail?.type !== 'author' && !hasRole(author, i, roleFilter.value)) return;
        const button = el('button', 'author-button', author.name);
        button.dataset.authorIndex = String(i);
        if (hasRole(author, i, 'first')) button.append(el('span', 'role', text.first));
        if (hasRole(author, i, 'corresponding')) button.append(el('span', 'role corresponding', text.corresponding));
        byline.append(button);
      });
      if (!byline.childElementCount) byline.textContent = text.noAuthors;
      const venue = el('div', 'venue');
      for (const type of Object.keys(venueNodes)) {
        if (!row[type]) continue;
        if (venue.childElementCount) venue.append(' · ');
        venue.append(venueButton(type, row[type]));
      }
      const dates = [row.receivedDate && text.received + row.receivedDate,
        row.revisedDate && text.revised + row.revisedDate,
        row.acceptedDate && text.accepted + row.acceptedDate].filter(Boolean).join(' · ');
      const published = [row.availableOnlineDate && text.availableOnline + row.availableOnlineDate,
        row.versionOfRecordDate && text.versionOfRecord + row.versionOfRecordDate,
        row.publishedDate && text.published + row.publishedDate].filter(Boolean).join(' · ');
      item.append(line, byline);
      if (venue.childElementCount) item.append(venue);
      if (dates) item.append(el('div', 'meta', dates));
      if (published) item.append(el('div', 'meta', published));
      const last = text.lastOpened + formatTime(row.lastSeenAt || row.firstSeenAt);
      const caption = `${last} · ${text.visits(row.visitCount || 1)}`;
      const times = visitTimes(row);
      if (times.length > 1) {
        const log = el('details', 'meta');
        log.append(el('summary', '', caption), el('div', '', text.firstOpened + formatTime(times[0])));
        if (times.length > 2) log.append(el('div', '', times.slice(1, -1).map(formatTime).join(' · ')));
        item.append(log);
      } else item.append(el('div', 'meta', caption));
      return item;
    };

    const renderProfile = (refs) => {
      const info = combinePeople(refs.map((ref) => ref.author));
      const summary = el('section', 'author-summary');
      summary.append(el('h2', '', info.name));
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
      authorUnits(info).forEach((unit, i) => {
        const line = el('div', 'meta unit-line');
        if (!i) line.append(el('b', '', text.affiliations));
        line.append(venueButton('institution', unit.name));
        unit.locations.forEach((place, j) => line.append(j ? ',' : '·', venueButton('location', place.name)));
        summary.append(line);
      });
      for (const key of ['roles', 'subjects']) field(text[key], info[key]);
      if (info.orcid) field('ORCID', [external(`https://orcid.org/${info.orcid}`, info.orcid)]);
      field(text.emails, info.emails.map((email) => external(`mailto:${email}`, email)));
      const urls = (links) => links.map((href) => external(href, new URL(href).hostname.replace(/^www\./, '')));
      field(text.links, urls(info.links.filter((href) => !info.sources.includes(href) && !validOrcid(href))));
      field(text.sources, urls(info.sources));
      if (!identityKeys(info).length) summary.append(el('div', 'meta', text.noProfile));
      return summary;
    };

    const controlSelector = (target) => {
      if (target.dataset.venue) return `[data-venue="${target.dataset.venue}"]`;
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
          const log = node.querySelector('details');
          if (log && prior?.querySelector('details[open]')) log.open = true;
          if (prior?.isEqualNode(node)) node = prior;
          next.set(id, node);
        }
        if (cursor === node || (!key && cursor?.isEqualNode(node))) cursor = cursor.nextSibling;
        else list.insertBefore(node, cursor);
      }
      while (cursor) { const rest = cursor.nextSibling; cursor.remove(); cursor = rest; }
      if (preserve && focused && shadow.activeElement !== focus) {
        next.get(focused.dataset.viewId)?.querySelector(controlSelector(focus))?.focus({ preventScroll: true });
      } else if (preserve && focus?.matches('a') && !focus.isConnected) {
        Array.from(list.querySelectorAll('a')).find((a) => a.href === focus.href)?.focus({ preventScroll: true });
      } else if (preserve && focus?.dataset.venue && !focus.isConnected) {
        summaryButton(controlSelector(focus), focus.textContent)?.focus({ preventScroll: true });
      }
      panel.scrollTop = preserve ? panelScroll : 0;
      const anchor = anchors.find(([id]) => next.has(id));
      if (scroll && anchor) {
        list.scrollTop += next.get(anchor[0]).getBoundingClientRect().top - list.getBoundingClientRect().top - anchor[1];
      } else list.scrollTop = preserve ? scroll : 0;
    };

    const render = (preserve = true) => {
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
        detail = { type: 'author', key: slot.row.key, position: slot.index, author: slot.author };
        nodes.push(renderProfile(refs));
        rows = refs.filter((ref) => hasRole(ref.author, ref.index, roleFilter.value)).map((ref) => ref.row);
      } else if (detail) {
        const affiliation = ['institution', 'location'].includes(detail.type)
          ? affiliationView(rows, detail.type, detail.label, roleFilter.value) : null;
        rows = affiliation?.rows || venuePapers(rows, detail.type, detail.label);
        empty = !rows.length && (!affiliation || roleFilter.value === 'all');
        nodes.push(renderVenue(rows, affiliation));
      }
      authorBack.classList.toggle('hidden', !detail);
      authorBack.textContent = trail.length > 1 ? text.previous : text.back;
      shadow.querySelector('.actions').classList.toggle('hidden', Boolean(detail));
      group.parentElement.classList.toggle('hidden', Boolean(detail));
      const mode = detail ? 'none' : group.value;
      const sections = historySections(rows, trackedRecord?.key, sort.value, direction.value, mode, authorView ? 'all' : roleFilter.value);
      const count = new Set(sections.flatMap((section) => section.rows)).size;
      shadow.querySelector('#heading').textContent = detail ? text.paperCount(count) : `${text.heading} (${count})`;
      if (!count) nodes.push(el('div', 'empty', empty ? text.noSaved : records.length ? text.noResults : text.empty));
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
    };
    const resetList = () => { limit = 80; render(false); };

    // Save controls and positions, not the old DOM or a stale copy of the papers.
    const openDetail = (next, target) => {
      if (detail?.type === next.type && (next.type === 'author' ? detail.key === next.key && detail.position === next.position :
          venueKey(detail.label) === venueKey(next.label))) {
        list.scrollTop = 0;
        authorBack.focus({ preventScroll: true });
        return;
      }
      const item = target.closest('.record');
      trail.push({ detail, limit, sort: sort.value, direction: direction.value, role: roleFilter.value, group: group.value,
        scroll: list.scrollTop, panelScroll: panel.scrollTop, id: item?.dataset.viewId, selector: controlSelector(target),
        label: target.textContent, offset: target.getBoundingClientRect().top - list.getBoundingClientRect().top,
        expanded: new Set(Array.from(list.querySelectorAll('details[open]'), (log) => log.closest('.record').dataset.viewId)) });
      detail = next;
      roleFilter.value = 'all';
      resetList();
      authorBack.focus({ preventScroll: true });
    };
    function restoreControls(state) {
      detail = state.detail;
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
        const log = item.querySelector('details');
        if (log && state.expanded.has(item.dataset.viewId)) log.open = true;
        if (state.id === item.dataset.viewId) target = item.querySelector(state.selector);
      }
      if (!state.id) target = summaryButton(state.selector, state.label);
      panel.scrollTop = state.panelScroll;
      list.scrollTop = state.scroll;
      if (target && state.scroll) list.scrollTop += target.getBoundingClientRect().top - list.getBoundingClientRect().top - state.offset;
      (target || sort).focus({ preventScroll: true });
    }

    const showPanel = (open) => {
      panel.classList.toggle('hidden', !open);
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        refreshVisiblePage();
        resetList();
        close.focus({ preventScroll: true });
      } else {
        if (trail.length) restoreControls(trail[0]);
        trail.length = 0;
        list.replaceChildren();
        button.focus({ preventScroll: true });
      }
    };

    const syncLanguage = () => {
      const choice = readLanguage();
      const locale = resolveLanguage(choice);
      language.value = choice;
      const lang = locale === 'zh' ? 'zh-CN' : 'en';
      if (host.lang === lang) return;
      host.lang = lang;
      text = messages[locale];
      formatter = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' });
      direction.setAttribute('aria-label', `${text.sort}: ${text.asc} / ${text.desc}`);
      for (const node of shadow.querySelectorAll('[data-label]')) node.textContent = text[node.dataset.label];
      button.title = text.open;
      button.setAttribute('aria-label', text.open);
      close.title = text.close;
      close.setAttribute('aria-label', text.close);
      toast.classList.add('hidden');
      if (!panel.classList.contains('hidden')) render();
      if (typeof GM_registerMenuCommand === 'function') {
        menuId = GM_registerMenuCommand(text.open, () => showPanel(true), { id: menuId });
      }
    };

    language.addEventListener('change', () => {
      try {
        saveLanguage(language.value);
        syncLanguage();
      } catch {
        language.value = readLanguage();
        widget.showToast(text.languageError);
      }
    });
    window.addEventListener('languagechange', syncLanguage);
    window.addEventListener('focus', syncLanguage);
    sort.addEventListener('change', () => {
      direction.value = sort.value === 'journal' ? 'asc' : 'desc';
      resetList();
    });
    direction.addEventListener('change', resetList);
    group.addEventListener('change', resetList);
    roleFilter.addEventListener('change', resetList);
    authorBack.addEventListener('click', goBack);
    list.addEventListener('click', async (event) => {
      const venue = event.target.closest('[data-venue]');
      if (venue) return openDetail({ type: venue.dataset.venue, label: venue.textContent }, venue);
      const item = event.target.closest('.record');
      if (!item) return;
      const key = item.dataset.key;
      if (event.target.closest('[data-delete-key]')) {
        if (!confirm(`${text.confirmDelete}\n\n${item.querySelector('.title').textContent}`)) return;
        try {
          await removePapers(key);
          render();
        } catch { widget.showToast(text.storageError); }
        return;
      }
      const author = event.target.closest('[data-author-index]');
      if (author) {
        const position = Number(author.dataset.authorIndex);
        const row = records.find((r) => r.key === key);
        if (row) openDetail({ type: 'author', key, position, author: displayAuthors(row)[position] }, author);
      }
    });
    button.addEventListener('click', () => showPanel(panel.classList.contains('hidden')));
    close.addEventListener('click', () => showPanel(false));
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') showPanel(false);
    });
    shadow.querySelector('[data-action="csv"]').addEventListener('click', exportCsv);
    shadow.querySelector('[data-action="json"]').addEventListener('click', exportJson);
    shadow.querySelector('[data-action="clear"]').addEventListener('click', async () => {
      if (!confirm(text.confirmClear)) return;
      try { await removePapers(null); resetList(); }
      catch { widget.showToast(text.storageError); }
    });

    widget = {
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
    syncLanguage();
    return widget;
  }

  function findRecordForPaper(paper) {
    const key = makeKey(paper);
    return records.find((item) => item.key === key) || records.find((item) =>
      (!item.doi || !paper.doi) && (item.link === paper.link || item.sourceUrls?.includes(paper.link))
    );
  }

  function paperNeedsRefresh(paper) {
    const record = findRecordForPaper(paper);
    if (!record || record.key !== trackedRecord?.key) return false;
    return isPlaceholderTitle(record.title) || (!record.doi && paper.doi) ||
      Object.keys(venueUpdates(record, paper)).length > 0 ||
      JSON.stringify(mergeByline(record, paper)) !== JSON.stringify(displayAuthors(record)) ||
      Object.keys(dateUpdates(record, paper)).length > 0;
  }

  const disclosure = 'button, [role="button"]';
  const metadataArea = '.article-history, #article-history, .publication-history, .article-dates, .article-info, [data-testid="article-history"]';

  function revealMetadata(paper, token) {
    if (document.hidden || revealToken === token || token !== navigationToken) return;
    const missingDates = dateFields.some((field) => field !== 'publishedDate' && paper[field]?.length !== 10);
    const sd = isScienceDirectArticle();
    const needByline = sd && !paper.authors?.length;
    if (!missingDates && !needByline) return;
    const excluded = `${unrelated}, form, a, [href], [hidden], [inert], [aria-hidden="true"], [aria-disabled="true"], [role="dialog"], .abstract, #abstracts, .related, .recommendations, #paper-reading-tracker-widget`;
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
      return;
    }
  }

  async function trackCurrentPage(token = navigationToken) {
    if (token !== navigationToken) return;
    const site = profileSite();
    if (site) {
      const profile = personProfileFromPage(site);
      if (profile && await syncAuthorProfile(profile, token)) widget?.refreshIfOpen();
      if (profile || site !== 'campus') return;
    }
    const paper = extractPaper();
    if (!paper || removedInDocument.has(makeKey(paper)) || removedInDocument.has(paper.link)) return;

    // Enrich only the current paper. The existing visit marker prevents a recount.
    if (trackedToken === token && !paperNeedsRefresh(paper)) {
      if (trackedRecord) revealMetadata(paper, token);
      return;
    }

    const enrich = trackedToken === token;
    trackedToken = token;
    const { record, counted } = await recordPaper(paper, { token, enrich });
    if (!record || token !== navigationToken) return;
    trackedRecord = record;
    currentPaper = { doi: record.doi, link: paper.link };
    const ui = createWidget();
    ui?.refreshIfOpen();
    if (counted) ui?.showToast(text.saved + (record.title || paper.title));
    revealMetadata(paper, token);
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
    navigationToken += 1;
    clearTimeout(trackTimer);
    trackTimer = null;
    trackedToken = -1;
    trackedRecord = null;
    currentPaper = null;
    widget?.refreshIfOpen();
    scheduleTrack(1000);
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
    const selector = `meta, h1, time, #show-more-btn, script[type="application/ld+json"], ${stateScripts}, ${historyNodes}, ${scienceDirectAuthorGroup}, ${authorNodes}, ${authorCards}, ${noteNodes}, ${contactNodes}, ${affiliationNodes}, ${placeNodes}, ${venueNodes.journal}, ${venueNodes.publisher}, [data-orcid], [data-email]`;
    const relevantText = (node) => {
      if (node.childElementCount > 12) return false;
      const value = node.textContent;
      return value?.length <= 700 && (historyHint.test(value) || /show more|显示更多|展开更多/i.test(value));
    };
    const observer = new MutationObserver((mutations) => {
      if (widget && mutations.every((mutation) => hostContainsWidget(mutation.target))) return;
      // Before verification completes, any DOM replacement may reveal the paper.
      // Afterwards ignore unrelated page activity, e.g. ads and navigation menus.
      if (trackedRecord) {
        if (!mutations.some(({ target, addedNodes }) =>
          document.head?.contains(target) || (target.parentElement || target).closest?.(selector) || target.matches?.(selector) ||
          (target.nodeType === 3 && relevantText(target)) || Array.from(addedNodes).some((node) =>
            node.matches?.(selector) || node.querySelector?.(selector) || relevantText(node))
        )) return;
      }
      scheduleTrack(trackedRecord ? 120 : 650);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['content', 'href', 'datetime', 'title', 'aria-label', 'aria-expanded', 'aria-controls', 'hidden', 'disabled',
        'data-email', 'data-email-address', 'data-contact-email', 'data-orcid', 'data-affiliation', 'data-affiliation-ids', 'data-location',
        'data-author-id', 'data-author-name', 'data-author-ref', 'data-profile-url', 'data-author-url', 'data-author-link', 'data-href', 'data-url', 'data-corresponding'],
    });
  }

  function hostContainsWidget(node) {
    return Boolean(widget && node instanceof Node && node.closest?.('#paper-reading-tracker-widget'));
  }

  async function init() {
    listenForHistory();
    loadRecords();
    createWidget();
    installNavigationHooks();
    installMutationObserver();
    await wait(700);
    scheduleTrack(0);
  }

  init().catch(() => {});
})();
