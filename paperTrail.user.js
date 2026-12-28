// ==UserScript==
// @name         Paper Reading Tracker
// @namespace    local.paper-reading-tracker
// @version      0.3.0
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
  let trackTimer = null;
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
    const preferred = items.find((item) => {
      const types = jsonLdTypes(item);
      return types.includes('scholarlyarticle') || types.includes('medicalscholarlyarticle');
    });
    if (preferred) return preferred;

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

  function publicationInfo(article, items) {
    // A journal may be nested under issue and volume in a JSON-LD graph.
    let container = article?.isPartOf;
    let journal = '';
    let publisher = labelOf(resolveNode(values(article?.publisher)[0], items));
    for (let depth = 0; container && depth < 5; depth++) {
      const part = resolveNode(values(container)[0], items);
      if (!jsonLdTypes(part).some((type) => /publication(issue|volume)/.test(type))) {
        journal = labelOf(part) || journal;
      }
      publisher ||= labelOf(resolveNode(values(part?.publisher)[0], items));
      if (jsonLdTypes(part).some((type) => /periodical|journal/.test(type))) break;
      container = part?.isPartOf;
    }
    return {
      journal: getFirstMeta('citation_journal_title', 'prism.publicationName', 'citation_journal') ||
        journal || getFirstMeta('citation_conference_title', 'citation_book_title', 'dc.source'),
      publisher: getFirstMeta('citation_publisher', 'prism.publisher', 'dc.publisher', 'dcterms.publisher') || publisher,
    };
  }

  function firstNonEmpty(...values) {
    return values.find((value) => cleanText(value)) || '';
  }

  function parseDate(value) {
    const raw = cleanText(value);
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

  function findLabeledDate(labels) {
    const labelPattern = new RegExp(`\\b(?:${labels.join('|')})\\b`, 'i');
    const elements = document.querySelectorAll('dt, dd, th, td, p, li, div, span');
    let checked = 0;

    for (const element of elements) {
      if (checked++ > 5000) break;
      const text = cleanText(element.textContent);
      if (!text || text.length > 260 || !labelPattern.test(text)) continue;
      const date = text.match(DATE_PATTERN);
      if (date) return parseDate(date[0]);
    }
    return '';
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
    return /(^|\.)sciencedirect\.com$/i.test(location.hostname) && /^\/science\/article\//i.test(location.pathname);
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
    const email = cleanText(value).replace(/^mailto:/i, '').split('?')[0].toLowerCase();
    return /^[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}$/i.test(email) ? email : '';
  }

  function nameKey(name) {
    return cleanText(name).normalize('NFKC').toLowerCase().replace(/^([^,]+),\s*([^,]+)$/, '$2 $1');
  }

  const personFields = ['aliases', 'emails', 'affiliations', 'links', 'roles', 'subjects', 'sources'];

  function person(name, data = {}) {
    const out = { name: cleanText(name) };
    for (const field of personFields) {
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
    const links = [...values(node?.url), ...values(node?.sameAs), node?.['@id']]
      .map((x) => x?.['@id'] || x).filter((s) => typeof s === 'string' && /^https?:/i.test(s));
    const ids = values(node?.identifier).map((id) => typeof id === 'string' ? id :
      /orcid/i.test(id?.propertyID || id?.name) ? id.value : id?.['@id']);
    return person(name, {
      aliases: node?.alternateName, emails: node?.email, links, roles: node?.jobTitle,
      subjects: node?.knowsAbout, orcid: [node?.orcid, ...ids],
      affiliations: [...values(node?.affiliation), ...values(node?.worksFor)].map((x) => resolveNode(x, items)),
    });
  }

  function metaByline() {
    const fields = { email: 'emails', institution: 'affiliations', affiliation: 'affiliations', orcid: 'orcid', url: 'links' };
    const names = [];
    const fieldsByType = new Map();
    for (const node of document.querySelectorAll('meta')) {
      const key = cleanText(node.getAttribute('name') || node.getAttribute('property')).toLowerCase();
      const val = cleanText(node.getAttribute('content'));
      if (!val) continue;
      if (key === 'citation_author') names.push(val);
      const field = fields[key.match(/^citation_author_(email|institution|affiliation|orcid|url)$/)?.[1]];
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
    return names.map((name, i) => person(name, details[i]));
  }

  const authorNodes = '[itemprop="author"], .author-name, .authorName, .author-info, .author-card, .authors .author, .author-list .author, .loa__author, [rel~="author"], [data-author-name], .authors a[href*="/author/"], .author-group a[href*="/author/"], .byline a[rel="author"], .authors > a[href]:not([href^="mailto:"]):not([href*="orcid.org"])';
  const unrelated = 'nav, footer, .coauthors, .co-author, .coauthor, .collaborators, .publications, .references, #references, .related-articles, #gsc_rsb_co, [role="doc-bibliography"]';
  const affiliationNodes = '[itemprop="affiliation"], [itemprop="worksFor"], .affiliation, .author-affiliation, .institution, .organization, [data-affiliation]';
  const textOf = (node) => cleanText(node?.getAttribute?.('content') || node?.textContent);

  function contactInfo(root) {
    const data = { emails: [], affiliations: [], links: [], orcid: [], roles: [], subjects: [] };
    if (!root?.querySelectorAll) return data;
    const own = (selector) => Array.from(root.querySelectorAll(selector)).filter((node) => !node.closest(unrelated));
    const links = [root, ...own('a[href], [itemprop="url"]')];
    for (const a of links) {
      const href = a.getAttribute?.('href') || a.getAttribute?.('content');
      if (!href) continue;
      if (/^mailto:/i.test(href)) data.emails.push(href);
      else if (href.startsWith('#')) {
        const target = document.getElementById?.(href.slice(1));
        if (target && (/^#(?:b?aff|af\d|institution)/i.test(href) || target.matches(affiliationNodes))) {
          data.affiliations.push(textOf(target));
        }
      } else if (href !== location.href && !a.closest?.(affiliationNodes)) {
        data.links.push(href);
      }
    }
    for (const node of [root, ...own('[data-orcid], [data-email], [itemprop="email"], .email, .orcid, [itemprop="identifier"]')]) {
      data.orcid.push(node.getAttribute?.('data-orcid') || textOf(node));
      data.emails.push(node.getAttribute?.('data-email') || textOf(node));
    }
    if (root.getAttribute?.('data-affiliation')) data.affiliations.push(root.getAttribute('data-affiliation'));
    for (const node of own(affiliationNodes)) data.affiliations.push(node.getAttribute('data-affiliation') || textOf(node));
    for (const node of own('[itemprop="jobTitle"], .job-title, .position')) data.roles.push(textOf(node));
    for (const node of own('[itemprop="knowsAbout"], .research-interests')) data.subjects.push(textOf(node));
    return data;
  }

  function domByline() {
    const group = isScienceDirectArticle() && (document.querySelector('#author-group') || document.querySelector('.author-group'));
    const nodes = group ? group.querySelectorAll('a, button') : document.querySelectorAll(authorNodes);
    const visited = new Set();
    const people = [];
    for (const node of nodes) {
      if (node.closest?.(unrelated)) continue;
      const given = textOf(node.querySelector('.given-name'));
      const family = textOf(node.querySelector('.surname'));
      let name = cleanText([given, family].join(' '));
      if (!group && !name) {
        const label = node.querySelector('[itemprop="name"], [data-author-name], .author-name, .authorName, [rel~="author"], .name') ||
          node.querySelector('a[href]:not([href^="mailto:"]):not([href*="orcid.org"])') || node;
        const copy = label.cloneNode(true);
        for (const marker of copy.querySelectorAll('sup, .author-ref, .orcid, .email, a[href^="mailto:"], .affiliation, [aria-hidden="true"]')) marker.remove();
        name = cleanText(node.getAttribute('data-author-name') || textOf(copy));
      }
      if (!name || name.length > 160 || emailOf(name)) continue;
      const card = group ? node : node.closest('.author, .author-card, .author-info, [itemprop="author"], .loa__author, li') || node;
      const scope = card.querySelectorAll?.('[rel~="author"], .author-name, [itemprop="author"]')?.length > 1 ? node : card;
      if (visited.has(scope)) continue;
      visited.add(scope);
      const info = contactInfo(scope);
      const parentLink = node.closest?.('a[href]');
      if (parentLink) info.links.push(parentLink.href);
      if (node.getAttribute?.('data-orcid')) info.orcid.push(node.getAttribute('data-orcid'));
      people.push(person(name, info));
    }
    return people;
  }

  function extractByline(jsonLd, items) {
    const meta = metaByline();
    const structured = values(jsonLd?.author).map((a) => fromJsonAuthor(a, items)).filter((p) => p.name);
    const dom = domByline();
    const fallback = getMetaValues('dc.creator', 'dcterms.creator', 'author').map((name) => person(name));
    const primary = [meta, structured, fallback, dom].find((list) => list.length) || [];
    // Exact name alignment is permitted only within one unambiguous byline.
    const counts = new Map();
    const extras = new Map();
    for (const p of primary) counts.set(nameKey(p.name), (counts.get(nameKey(p.name)) || 0) + 1);
    for (const p of [...structured, ...dom]) {
      const key = nameKey(p.name);
      if (!extras.has(key)) extras.set(key, []);
      extras.get(key).push(p);
    }
    return primary.map((p) => {
      const key = nameKey(p.name);
      const sources = [p, ...(extras.get(key) || []).filter((q) => q !== p)];
      return counts.get(key) !== 1 || identityConflict(sources) ? p : combinePeople(sources);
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

  function extractDates(jsonLd) {
    const received = parseDate(firstNonEmpty(
      getFirstMeta('citation_received', 'article:received', 'prism.received', 'dateReceived', 'date_received', 'received', 'submitted'),
      jsonLd?.dateReceived,
      jsonLd?.dateSubmitted
    )) || findLabeledDate(['received', 'submitted']);

    const accepted = parseDate(firstNonEmpty(
      getFirstMeta('citation_accepted', 'article:accepted', 'prism.accepted', 'dateAccepted', 'date_accepted', 'accepted'),
      jsonLd?.dateAccepted
    )) || findLabeledDate(['accepted']);

    const published = parseDate(firstNonEmpty(
      getFirstMeta(
        'citation_publication_date',
        'citation_date',
        'article:published_time',
        'prism.publicationDate',
        'dc.date',
        'dc.date.issued',
        'dcterms.issued',
        'datePublished',
        'publication_date'
      ),
      jsonLd?.datePublished
    )) || findLabeledDate(['published', 'publication', 'online']);

    return { received, accepted, published };
  }

  function displayAuthors(row) {
    return row.authorDetails?.length ? row.authorDetails : values(row.authors).map((name) => person(name));
  }

  function mergeByline(row, paper) {
    const existing = displayAuthors(row).slice();
    const incoming = displayAuthors(paper);
    if (!existing.length) return incoming;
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
        if (!names.has(key) || (p.orcid && !existing.some((q) => q.orcid === p.orcid))) existing.push(p);
      } else if (!identityConflict([existing[index], p])) {
        existing[index] = combinePeople([existing[index], p]);
      }
    }
    return existing;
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
    await loadRecords();
    if (token !== navigationToken) return false;
    const { buckets } = authorIndex(records);
    const matches = new Set(keys.flatMap((key) => buckets.get(key) || []).map((ref) => ref.group));
    if (matches.size !== 1) return false;
    const [{ refs }] = matches;
    if (identityConflict([profile, ...refs.map((r) => r.author)])) return false;
    let changed = false;
    for (const { row, index, author } of refs) {
      const updated = combinePeople([author, profile]);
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
    const authorDetails = extractByline(jsonLd, jsonLdItems);
    const authors = authorDetails.map((a) => a.name);
    const doi = extractDoi(jsonLd, canonicalUrl);
    const dates = extractDates(jsonLd);
    const abstract = cleanText(
      getFirstMeta('citation_abstract', 'description', 'og:description') ||
      document.querySelector('[class*="abstract"], [id*="abstract"]')?.textContent
    );
    const hasArticleElement = Boolean(document.querySelector('article, main'));
    const hasCitationTitle = getMetaValues('citation_title').some((value) => !isPlaceholderTitle(value));
    const hasAcademicDate = Boolean(dates.received || dates.accepted || dates.published);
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
    const isScholarlyJsonLd = articleType.includes('scholarlyarticle') || articleType.includes('medicalscholarlyarticle');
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
      (supportedDoi || hasCitationTitle || isScholarlyJsonLd || hasFallbackArticleShape) &&
      (!pathLooksLikeList || doi || isScholarlyJsonLd || hasCitationTitle)
    );

    if (!likelyPaper) return null;

    return {
      title,
      authors,
      authorDetails,
      ...publicationInfo(jsonLd, jsonLdItems),
      receivedDate: dates.received,
      acceptedDate: dates.accepted,
      publishedDate: dates.published,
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

  async function loadRecords() {
    let saved = [];
    try {
      if (typeof GM_getValue === 'function') {
        saved = await GM_getValue(STORAGE_KEY, []);
      } else {
        saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      }
    } catch {
      saved = [];
    }
    records = Array.isArray(saved) ? saved : [];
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

  async function recordPaper(paper) {
    const visits = await getTabVisits();
    // Another tab may have updated the shared list since this page loaded.
    await loadRecords();
    const instant = new Date();
    const now = instant.toISOString();
    const today = getLocalDay(instant);
    const key = makeKey(paper);
    let record = findRecordForPaper(paper);
    if (removedInDocument.has(key) || removedInDocument.has(paper.link)) return { record: null, counted: false };
    const previousDay = [visits.days[key], record?.key && visits.days[record.key]]
      .filter(Boolean)
      .sort()
      .pop() || '';
    const counted = shouldCountVisit(record, previousDay, today);

    if (!record) {
      record = {
        key,
        title: paper.title,
        authors: paper.authors,
        authorDetails: paper.authorDetails || paper.authors?.map((name) => person(name)) || [],
        journal: paper.journal || '',
        publisher: paper.publisher || '',
        receivedDate: paper.receivedDate,
        acceptedDate: paper.acceptedDate,
        publishedDate: paper.publishedDate,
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
      record.journal = record.journal || paper.journal || '';
      record.publisher = record.publisher || paper.publisher || '';
      record.receivedDate = record.receivedDate || paper.receivedDate;
      record.acceptedDate = record.acceptedDate || paper.acceptedDate;
      record.publishedDate = record.publishedDate || paper.publishedDate;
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

    await saveRecords();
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
      asc: 'Ascending', desc: 'Descending', unknown: 'Unspecified', more: 'Show more',
      confirmClear: 'Delete all papers and their author details? This cannot be undone.', confirmDelete: 'Delete this paper from your history?',
      empty: 'No papers yet. Open an article page to save it here.', untitled: 'Untitled paper', noAuthors: 'Authors unavailable',
      received: 'Received: ', accepted: 'Accepted: ', published: 'Published: ', firstOpened: 'First opened: ', lastOpened: 'Last opened: ',
      visits: (n) => n === 1 ? 'Opened once' : `Opened ${n} times`, paperCount: (n) => n === 1 ? '1 paper' : `${n} papers`,
      saved: 'Saved: ', languageError: 'Could not save your language preference.', storageError: 'Could not update history. Check storage and retry.',
      aliases: 'Also listed as', affiliations: 'Affiliations', roles: 'Position', subjects: 'Research topics',
      emails: 'Email', links: 'Links', sources: 'Profile sources',
      noProfile: 'No unique identifier. Only this byline is shown; names alone are not matched.',
      columns: ['Title', 'Authors', 'Received', 'Accepted', 'Published', 'DOI or URL', 'First opened', 'Last opened', 'Opens', 'Journal', 'Publisher', 'Open times'],
    },
    zh: {
      open: '查看已记录论文', heading: '已记录论文', close: '关闭', language: '语言', auto: '跟随浏览器',
      csv: '导出 CSV', json: '导出 JSON', clear: '清空记录', delete: '删除论文', back: '全部论文',
      sort: '排序', group: '分组', none: '不分组', recent: '打开时间', count: '打开次数',
      journal: '期刊', year: '发布年份', publisher: '出版社', author: '作者',
      asc: '升序', desc: '降序', unknown: '未提供', more: '显示更多',
      confirmClear: '确定清空全部论文和关联作者资料吗？此操作无法撤销。', confirmDelete: '确定从历史中删除这篇论文吗？',
      empty: '还没有记录。打开论文页面后，论文会自动出现在这里。', untitled: '无标题论文', noAuthors: '作者未识别',
      received: '收稿：', accepted: '接受：', published: '发布：', firstOpened: '首次打开：', lastOpened: '最近打开：',
      visits: (n) => `打开 ${n} 次`, paperCount: (n) => `${n} 篇论文`,
      saved: '已记录：', languageError: '无法保存语言偏好。', storageError: '无法更新历史记录，请检查存储后重试。',
      aliases: '其他署名', affiliations: '单位', roles: '职务', subjects: '研究方向',
      emails: '邮箱', links: '相关链接', sources: '资料来源',
      noProfile: '暂无唯一标识，仅显示本次署名，不按姓名合并。',
      columns: ['标题', '作者', '收到稿件日期', '接受日期', '发布日期', 'DOI或网页链接', '首次打开', '最近打开', '打开次数', '期刊', '出版社', '打开时间记录'],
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

  function groupedPapers(ordered, mode = 'none') {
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
        if (!slots.length) add('', '', row);
        for (const slot of slots) add(slot.group, slot.group.refs[0].author.name, row);
      } else {
        const label = mode === 'year' ? String(row.publishedDate || '').match(/^\d{4}/)?.[0] : cleanText(row[mode]);
        add(label?.toLowerCase() || '', label || '', row);
      }
    }
    const collator = new Intl.Collator(text === messages.zh ? 'zh-CN' : 'en', { numeric: true });
    return [...groups.values()].sort((a, b) => {
      if (!a.label || !b.label) return Number(!a.label) - Number(!b.label);
      return (mode === 'year' ? -1 : 1) * collator.compare(a.label, b.label);
    });
  }

  async function removePapers(key) {
    await loadRecords();
    const removed = records.filter((row) => key == null || row.key === key);
    if (!removed.length) return;
    const before = records;
    records = key == null ? [] : records.filter((row) => row.key !== key);
    try { await saveRecords(); } catch (error) { records = before; throw error; }
    for (const row of removed) {
      removedInDocument.add(row.key);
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
        .list { overflow: auto; padding: 0 18px; scrollbar-color: #bcccdc transparent; }
        .record { padding: 15px 0; border-bottom: 1px solid #e2e9f1; overflow-wrap: anywhere; }
        .record:last-child { border-bottom: 0; }
        .title { font-weight: 650; line-height: 1.4; }
        .meta { margin-top: 4px; color: #46576f; font-size: 13px; line-height: 1.65; font-variant-numeric: tabular-nums; white-space: pre-line; }
        .empty { padding: 30px 8px; color: #53667f; text-align: center; }
        .toast { right: 72px; max-width: min(420px, 100vw - 90px); padding: 10px 14px; border-radius: 10px; background: #14233b; color: #fff; box-shadow: 0 4px 16px #10264230; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
        .browse-controls { display: flex; gap: 8px; flex-wrap: wrap; padding: 0 18px 12px; border-bottom: 1px solid #dce5ee; }
        .browse-controls label:last-child { margin-left: auto; }
        .group-heading { padding: 14px 0 6px; color: #405a7c; font-size: 13px; font-weight: 650; overflow-wrap: anywhere; }
        .title-line { display: flex; align-items: flex-start; gap: 8px; }
        .title { flex: 1; color: #14233b; font-size: 15px; text-decoration: none; text-underline-offset: 3px; }
        a:hover, .author-button:hover { color: #0755aa; text-decoration: underline; }
        .author-row { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; font-size: 13px; }
        .author-button { min-height: 26px; max-width: 100%; padding: 0; border: 0; background: transparent; color: #095ebb; text-align: left; overflow-wrap: anywhere; text-underline-offset: 3px; }
        .author-button:hover { background: transparent; }
        .delete-button { flex: none; display: grid; place-items: center; width: 32px; padding: 0; border-color: transparent; color: #53667f; }
        .delete-button:hover { color: #ab2938; background: #fff1f2; }
        .venue { color: #233f60; font-weight: 550; font-size: 13px; }
        .author-summary { padding: 16px 0; border-bottom: 1px solid #e2e9f1; overflow-wrap: anywhere; }
        h2 { margin: 0 0 8px; font-size: 19px; }
        .author-summary a { color: #095ebb; text-underline-offset: 3px; }
        .author-summary b { font-weight: 600; margin-right: 8px; }
        summary { cursor: pointer; color: #095ebb; }
        .more { margin: 12px auto; display: block; }
        .header strong { overflow-wrap: anywhere; }
        @media (max-width: 560px) {
          .header, .actions, .browse-controls { padding-inline: 12px; gap: 6px; }
          .header label { order: 1; flex-basis: 100%; justify-content: space-between; }
          .browse-controls label:last-child { width: 100%; justify-content: space-between; }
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
    let activeAuthor = null;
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
    const renderRecord = (row) => {
      const item = el('article', 'record');
      item.dataset.key = row.key;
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
        const button = el('button', 'author-button', author.name);
        button.dataset.authorIndex = String(i);
        byline.append(button);
      });
      if (!byline.childElementCount) byline.textContent = text.noAuthors;
      const venue = [row.journal, row.publisher].filter(Boolean).join(' · ');
      const dates = [row.receivedDate && text.received + row.receivedDate,
        row.acceptedDate && text.accepted + row.acceptedDate,
        row.publishedDate && text.published + row.publishedDate].filter(Boolean).join(' · ');
      item.append(line, byline);
      if (venue) item.append(el('div', 'venue', venue));
      if (dates) item.append(el('div', 'meta', dates));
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
      for (const key of ['aliases', 'affiliations', 'roles', 'subjects']) field(text[key], info[key]);
      if (info.orcid) field('ORCID', [external(`https://orcid.org/${info.orcid}`, info.orcid)]);
      field(text.emails, info.emails.map((email) => external(`mailto:${email}`, email)));
      const urls = (links) => links.map((href) => external(href, new URL(href).hostname.replace(/^www\./, '')));
      field(text.links, urls(info.links.filter((href) => !info.sources.includes(href) && !validOrcid(href))));
      field(text.sources, urls(info.sources));
      if (!identityKeys(info).length) summary.append(el('div', 'meta', text.noProfile));
      list.append(summary);
    };

    const render = () => {
      list.replaceChildren();
      let rows = records;
      if (activeAuthor) {
        const index = authorIndex(rows);
        const slot = index.byPaper.get(activeAuthor.key)?.[activeAuthor.index];
        if (slot) {
          const refs = slot.group.refs;
          renderProfile(refs);
          rows = refs.map((ref) => ref.row);
        } else activeAuthor = null;
      }
      authorBack.classList.toggle('hidden', !activeAuthor);
      shadow.querySelector('.actions').classList.toggle('hidden', Boolean(activeAuthor));
      shadow.querySelector('.browse-controls').classList.toggle('hidden', Boolean(activeAuthor));
      shadow.querySelector('#heading').textContent = activeAuthor ? text.paperCount(rows.length) : `${text.heading} (${rows.length})`;
      if (!rows.length) { list.append(el('div', 'empty', text.empty)); return; }
      const sorted = orderedPapers(rows, sort.value, direction.value);
      const mode = activeAuthor ? 'none' : group.value;
      let rendered = 0;
      for (const section of groupedPapers(sorted, mode)) {
        if (mode !== 'none' && rendered < limit) {
          list.append(el('div', 'group-heading', `${section.label || text.unknown} · ${section.rows.length}`));
        }
        for (const record of section.rows) {
          if (rendered++ === limit) {
            const more = el('button', 'more', text.more);
            more.onclick = () => { limit += 80; render(); };
            list.append(more);
            return;
          }
          list.append(renderRecord(record));
        }
      }
    };
    const resetList = () => { limit = 80; render(); list.scrollTop = 0; };

    const showPanel = (open) => {
      panel.classList.toggle('hidden', !open);
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        resetList();
        loadRecords().then(() => widget.refreshIfOpen());
        close.focus({ preventScroll: true });
      } else {
        activeAuthor = null;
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
    window.addEventListener('focus', () => {
      syncLanguage();
      if (!panel.classList.contains('hidden')) loadRecords().then(() => widget.refreshIfOpen());
    });
    sort.addEventListener('change', () => {
      direction.value = sort.value === 'journal' ? 'asc' : 'desc';
      resetList();
    });
    direction.addEventListener('change', resetList);
    group.addEventListener('change', resetList);
    authorBack.addEventListener('click', () => { activeAuthor = null; resetList(); sort.focus(); });
    list.addEventListener('click', async (event) => {
      const item = event.target.closest('.record');
      if (!item) return;
      const key = item.dataset.key;
      if (event.target.closest('[data-delete-key]')) {
        if (!confirm(`${text.confirmDelete}\n\n${item.querySelector('.title').textContent}`)) return;
        try {
          if (activeAuthor?.key === key) {
            const other = authorIndex(records).byPaper.get(key)?.[activeAuthor.index]?.group.refs.find((ref) => ref.row.key !== key);
            activeAuthor = other ? { key: other.row.key, index: other.index } : null;
          }
          await removePapers(key);
          render();
        } catch { widget.showToast(text.storageError); }
        return;
      }
      const author = event.target.closest('[data-author-index]');
      if (author) {
        activeAuthor = { key, index: Number(author.dataset.authorIndex) };
        resetList();
        authorBack.focus({ preventScroll: true });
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
        if (!panel.classList.contains('hidden')) render();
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
      (!record.journal && paper.journal) || (!record.publisher && paper.publisher) ||
      JSON.stringify(mergeByline(record, paper)) !== JSON.stringify(displayAuthors(record)) ||
      (!record.receivedDate && paper.receivedDate) ||
      (!record.acceptedDate && paper.acceptedDate) ||
      (!record.publishedDate && paper.publishedDate);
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
    if (trackedToken === token && !paperNeedsRefresh(paper)) return;

    trackedToken = token;
    const { record, counted } = await recordPaper(paper);
    if (!record || token !== navigationToken) return;
    trackedRecord = record;
    const ui = createWidget();
    ui?.refreshIfOpen();
    if (counted) ui?.showToast(text.saved + (record.title || paper.title));
  }

  function scheduleTrack(delay = 900) {
    clearTimeout(trackTimer);
    const token = navigationToken;
    trackTimer = setTimeout(() => {
      trackCurrentPage(token).catch(() => {});
    }, delay);
  }

  function navigationChanged() {
    navigationToken += 1;
    trackedToken = -1;
    trackedRecord = null;
    scheduleTrack(1000);
  }

  function installNavigationHooks() {
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function (...args) {
        const result = original.apply(this, args);
        navigationChanged();
        return result;
      };
    }
    window.addEventListener('popstate', navigationChanged);
  }

  function installMutationObserver() {
    let observerTimer = null;
    const observer = new MutationObserver((mutations) => {
      if (widget && mutations.every((mutation) => hostContainsWidget(mutation.target))) return;
      // Before verification completes, any DOM replacement may reveal the paper.
      // Afterwards ignore unrelated page activity, e.g. ads and navigation menus.
      if (trackedRecord && !(isScienceDirectArticle() && !trackedRecord.authors?.length)) {
        const selector = `meta, h1, time, .author-group, #author-group, script[type="application/ld+json"], [class*="history" i], ${authorNodes}, ${affiliationNodes}, [data-orcid], [data-email]`;
        if (!mutations.some(({ target, addedNodes }) =>
          document.head?.contains(target) || (target.parentElement || target).closest?.(selector) ||
          target.matches?.(selector) || Array.from(addedNodes).some((node) => node.matches?.(selector) || node.querySelector?.(selector))
        )) return;
      }
      clearTimeout(observerTimer);
      observerTimer = setTimeout(() => scheduleTrack(1000), 350);
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['content', 'href', 'data-email', 'data-orcid', 'data-affiliation'],
    });
  }

  function hostContainsWidget(node) {
    return Boolean(widget && node instanceof Node && node.closest?.('#paper-reading-tracker-widget'));
  }

  async function init() {
    await loadRecords();
    createWidget();
    installNavigationHooks();
    installMutationObserver();
    await wait(700);
    scheduleTrack(0);
  }

  init().catch(() => {});
})();
