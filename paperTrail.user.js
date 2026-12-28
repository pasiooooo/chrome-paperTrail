// ==UserScript==
// @name         Paper Reading Tracker
// @namespace    local.paper-reading-tracker
// @version      0.2.0
// @description  Paper Trail records papers you open and groups visits by DOI.
// @description:zh-CN  Paper Trail 自动记录打开的论文，按 DOI 去重。
// @icon         data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5NiIgaGVpZ2h0PSI5NiIgdmlld0JveD0iMCAwIDk2IDk2Ij4KICA8dGl0bGU+UGFwZXIgVHJhaWw8L3RpdGxlPgogIDxkZWZzPgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJibHVlIiB4Mj0iMCIgeTI9IjEiPgogICAgICA8c3RvcCBzdG9wLWNvbG9yPSIjNTNhY2ZmIi8+CiAgICAgIDxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzA3NjdkZiIvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPHJlY3Qgd2lkdGg9Ijk2IiBoZWlnaHQ9Ijk2IiByeD0iMjguOCIgZmlsbD0idXJsKCNibHVlKSIvPgogIDxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZiIgc3Ryb2tlLXdpZHRoPSI1LjYiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+CiAgICA8cGF0aCBkPSJNMzkgNzdIMjlhNyA3IDAgMCAxLTctN1YyNGE3IDcgMCAwIDEgNy03aDIzbDE3IDE3djZNNTIgMTd2MTJhNSA1IDAgMCAwIDUgNWgxMk0zNCAzNmg5bS05IDEzaDYiLz4KICAgIDxjaXJjbGUgY3g9IjYzIiBjeT0iNjQiIHI9IjE1LjUiLz4KICAgIDxwYXRoIGQ9Ik02MyA1NnY4bDYgNCIgc3Ryb2tlLXdpZHRoPSI0LjYiLz4KICA8L2c+Cjwvc3ZnPgo=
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

  function jsonLdAuthorNames(author) {
    const authors = Array.isArray(author) ? author : [author];
    return authors.map((item) => {
      if (typeof item === 'string') return cleanText(item);
      if (item && typeof item === 'object') return cleanText(item.name || item.alternateName);
      return '';
    }).filter(Boolean);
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

  function extractAuthors(jsonLd) {
    const metaAuthors = [
      ...getMetaValues('citation_author'),
      ...getMetaValues('dc.creator', 'dcterms.creator'),
    ];
    const jsonAuthors = jsonLdAuthorNames(jsonLd?.author);
    const fallbackAuthor = getFirstMeta('author');
    const authors = unique([...metaAuthors, ...jsonAuthors, fallbackAuthor].map(cleanText));
    if (authors.length || !isScienceDirectArticle()) return authors;

    // ScienceDirect mixes profile links with author buttons and icon-only controls.
    const group = document.querySelector('#author-group') || document.querySelector('.author-group');
    if (!group) return [];
    return unique(Array.from(group.querySelectorAll('a, button'), (node) => {
      const given = node.querySelector('.given-name')?.textContent;
      const family = node.querySelector('.surname')?.textContent;
      return cleanText([given, family].join(' '));
    }));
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
    const authors = extractAuthors(jsonLd);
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    }
  }

  function mergeAuthors(oldAuthors, newAuthors) {
    return unique([...(Array.isArray(oldAuthors) ? oldAuthors : []), ...(newAuthors || [])]);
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
        receivedDate: paper.receivedDate,
        acceptedDate: paper.acceptedDate,
        publishedDate: paper.publishedDate,
        doi: paper.doi,
        link: paper.doi || paper.link,
        sourceUrls: unique([paper.sourceUrl, paper.link]),
        firstSeenAt: now,
        lastSeenAt: now,
        visitCount: 1,
        evidence: paper.evidence,
      };
      records.unshift(record);
    } else {
      record.key = paper.doi ? `doi:${paper.doi}` : record.key;
      if (isPlaceholderTitle(record.title)) record.title = paper.title;
      record.authors = mergeAuthors(record.authors, paper.authors);
      record.receivedDate = record.receivedDate || paper.receivedDate;
      record.acceptedDate = record.acceptedDate || paper.acceptedDate;
      record.publishedDate = record.publishedDate || paper.publishedDate;
      record.doi = record.doi || paper.doi;
      record.link = record.doi || record.link || paper.link;
      record.sourceUrls = unique([...(record.sourceUrls || []), paper.sourceUrl, paper.link]);
      record.evidence = unique([...(record.evidence || []), ...(paper.evidence || [])]);
      if (counted) {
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
      csv: 'Export CSV', json: 'Export JSON', clear: 'Clear history',
      confirmClear: 'Delete all saved papers? This cannot be undone.',
      empty: 'No papers yet. Open an article page to save it here.',
      untitled: 'Untitled paper', noAuthors: 'Authors unavailable',
      received: 'Received: ', accepted: 'Accepted: ', published: 'Published: ',
      visits: (n) => n === 1 ? 'Opened once' : `Opened ${n} times`,
      saved: 'Saved: ', languageError: 'Could not save your language preference.',
      columns: ['Title', 'Authors', 'Received', 'Accepted', 'Published', 'DOI or URL', 'First opened', 'Last opened', 'Opens'],
    },
    zh: {
      open: '查看已记录论文', heading: '已记录论文', close: '关闭', language: '语言', auto: '跟随浏览器',
      csv: '导出 CSV', json: '导出 JSON', clear: '清空记录',
      confirmClear: '确定清空全部论文记录吗？此操作无法撤销。',
      empty: '还没有记录。打开论文页面后，论文会自动出现在这里。',
      untitled: '无标题论文', noAuthors: '作者未识别',
      received: '收稿：', accepted: '接受：', published: '发布：',
      visits: (n) => `打开 ${n} 次`,
      saved: '已记录：', languageError: '无法保存语言偏好。',
      columns: ['标题', '作者', '收到稿件日期', '接受日期', '发布日期', 'DOI或网页链接', '首次打开', '最近打开', '打开次数'],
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
    return `"${String(value ?? '').replace(/"/g, '""')}"`;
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
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\r\n');
    downloadFile('paper-reading-records.csv', csv, 'text/csv;charset=utf-8');
  }

  function exportJson() {
    downloadFile('paper-reading-records.json', JSON.stringify(records, null, 2), 'application/json;charset=utf-8');
  }

  function createWidget() {
    if (widget || !document.body) return widget;

    const host = document.createElement('div');
    host.id = 'paper-reading-tracker-widget';
    const shadow = host.attachShadow({ mode: 'open' });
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
        .panel { bottom: 72px; width: min(600px, calc(100vw - 36px)); max-height: min(100vh - 92px, 680px); overflow: auto; display: flex; flex-direction: column; border: 1px solid #d5dfe9; border-radius: 16px; background: #fff; color: #14233b; box-shadow: 0 12px 40px #112c5130; font-size: 14px; line-height: 1.5; }
        .hidden { display: none; }
        .header, .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; flex: none; padding: 12px 18px; }
        .header strong { margin-right: auto; font-size: 17px; }
        label { font-size: 13px; color: #44546a; display: flex; align-items: center; gap: 7px; }
        select { padding: 4px 7px; }
        .close { display: grid; place-items: center; width: 32px; border-color: transparent; padding: 0; }
        .actions { padding-top: 0; border-bottom: 1px solid #e2e9f1; }
        [data-action="clear"] { margin-left: auto; border-color: transparent; color: #ab2938; }
        [data-action="clear"]:hover { background: #fff1f2; }
        .list { overflow: auto; padding: 0 18px; scrollbar-color: #bcccdc transparent; }
        .record { padding: 15px 0; border-bottom: 1px solid #e2e9f1; overflow-wrap: anywhere; }
        .record:last-child { border-bottom: 0; }
        .title { font-weight: 650; line-height: 1.4; }
        .meta { margin-top: 4px; color: #46576f; font-size: 13px; line-height: 1.65; font-variant-numeric: tabular-nums; white-space: pre-line; }
        .meta a { color: #095ebb; text-decoration: none; text-underline-offset: 3px; }
        .meta a:hover { text-decoration: underline; }
        .empty { padding: 30px 8px; color: #53667f; text-align: center; }
        .toast { right: 72px; max-width: min(420px, 100vw - 90px); padding: 10px 14px; border-radius: 10px; background: #14233b; color: #fff; box-shadow: 0 4px 16px #10264230; font-size: 13px; line-height: 1.45; overflow-wrap: anywhere; }
        @media (max-width: 460px) {
          .header, .actions { padding-inline: 12px; gap: 5px; }
          label { order: 1; flex-basis: 100%; justify-content: space-between; }
          .actions button { padding-inline: 6px; }
          .list { padding-inline: 12px; min-height: 90px; }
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
          <g fill="none" stroke="#fff" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M39 77H29a7 7 0 0 1-7-7V24a7 7 0 0 1 7-7h23l17 17v6M52 17v12a5 5 0 0 0 5 5h12M34 36h9m-9 13h6"/>
            <circle cx="63" cy="64" r="15.5"/>
            <path d="M63 56v8l6 4" stroke-width="4.6"/>
          </g>
        </svg>
      </button>
      <section class="panel hidden" id="history" role="dialog" aria-labelledby="heading">
        <div class="header">
          <strong id="heading" data-label="heading"></strong>
          <label><span data-label="language"></span>
            <select><option value="auto" data-label="auto"></option><option value="zh" lang="zh-CN">简体中文</option><option value="en" lang="en">English</option></select>
          </label>
          <button type="button" class="close"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M4 4l10 10M14 4 4 14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>
        </div>
        <div class="actions">
          <button data-action="csv" data-label="csv"></button>
          <button data-action="json" data-label="json"></button>
          <button data-action="clear" data-label="clear"></button>
        </div>
        <div class="list"></div>
      </section>
      <div class="toast hidden" role="status"></div>
    `;
    document.body.appendChild(host);

    const button = shadow.querySelector('.button');
    const panel = shadow.querySelector('.panel');
    const list = shadow.querySelector('.list');
    const toast = shadow.querySelector('.toast');
    let toastTimer = null;
    const language = shadow.querySelector('select');
    const close = shadow.querySelector('.close');
    let menuId;

    const render = () => {
      list.textContent = '';
      if (!records.length) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = text.empty;
        list.appendChild(empty);
        return;
      }

      for (const record of records) {
        const item = document.createElement('article');
        item.className = 'record';
        const title = document.createElement('div');
        title.className = 'title';
        title.textContent = record.title || text.untitled;
        const meta = document.createElement('div');
        meta.className = 'meta';
        const authorText = (record.authors || []).join(', ') || text.noAuthors;
        const dateText = [
          record.receivedDate && text.received + record.receivedDate,
          record.acceptedDate && text.accepted + record.acceptedDate,
          record.publishedDate && text.published + record.publishedDate,
        ].filter(Boolean).join(' · ');
        meta.textContent = [authorText, dateText, text.visits(record.visitCount || 1)].filter(Boolean).join('\n');
        if (record.doi || record.link) {
          const link = document.createElement('a');
          link.href = record.doi ? `https://doi.org/${record.doi}` : record.link;
          link.target = '_blank';
          link.rel = 'noreferrer';
          link.textContent = record.doi || record.link;
          meta.appendChild(document.createElement('br'));
          meta.appendChild(link);
        }
        item.append(title, meta);
        list.appendChild(item);
      }
    };

    const showPanel = (open) => {
      panel.classList.toggle('hidden', !open);
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        render();
        close.focus({ preventScroll: true });
      } else {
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
    button.addEventListener('click', () => showPanel(panel.classList.contains('hidden')));
    close.addEventListener('click', () => showPanel(false));
    panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') showPanel(false);
    });
    shadow.querySelector('[data-action="csv"]').addEventListener('click', exportCsv);
    shadow.querySelector('[data-action="json"]').addEventListener('click', exportJson);
    shadow.querySelector('[data-action="clear"]').addEventListener('click', async () => {
      if (!confirm(text.confirmClear)) return;
      records = [];
      await saveRecords();
      render();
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
    const knownAuthors = new Set(record.authors);
    return isPlaceholderTitle(record.title) || (!record.doi && paper.doi) ||
      paper.authors.some((name) => !knownAuthors.has(name)) ||
      (!record.receivedDate && paper.receivedDate) ||
      (!record.acceptedDate && paper.acceptedDate) ||
      (!record.publishedDate && paper.publishedDate);
  }

  async function trackCurrentPage(token = navigationToken) {
    if (token !== navigationToken) return;
    const paper = extractPaper();
    if (!paper) return;

    // Enrich only the current paper. The existing visit marker prevents a recount.
    if (trackedToken === token && !paperNeedsRefresh(paper)) return;

    trackedToken = token;
    const { record, counted } = await recordPaper(paper);
    if (token !== navigationToken) return;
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
        const selector = 'meta, h1, time, .author-group, #author-group, script[type="application/ld+json"], [class*="history" i]';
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
      attributeFilter: ['content', 'href'],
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
