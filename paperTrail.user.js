// ==UserScript==
// @name         Paper Reading Tracker
// @namespace    local.paper-reading-tracker
// @version      0.1.5
// @description  Automatically record opened paper pages and deduplicate them by DOI.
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
    const header = ['标题', '作者', '收到稿件日期', '接受日期', '发布日期', 'DOI或网页链接', '首次打开', '最近打开', '打开次数'];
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
        :host { all: initial; }
        * { box-sizing: border-box; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        .button { position: fixed; z-index: 2147483647; right: 18px; bottom: 18px; width: 40px; height: 40px; border: 0; border-radius: 50%; background: #1f2937; color: white; cursor: pointer; box-shadow: 0 4px 16px #0004; font-size: 19px; }
        .button:hover { background: #111827; }
        .panel { position: fixed; z-index: 2147483647; right: 18px; bottom: 68px; width: min(620px, calc(100vw - 36px)); max-height: min(76vh, 680px); overflow: hidden; display: flex; flex-direction: column; border: 1px solid #d1d5db; border-radius: 12px; background: #fff; color: #111827; box-shadow: 0 12px 40px #0003; font-size: 13px; }
        .hidden { display: none; }
        .header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-bottom: 1px solid #e5e7eb; }
        .header strong { font-size: 15px; }
        .actions { display: flex; gap: 6px; flex-wrap: wrap; padding: 9px 14px; border-bottom: 1px solid #e5e7eb; }
        .actions button, .close { border: 1px solid #d1d5db; border-radius: 6px; background: #f9fafb; color: #374151; cursor: pointer; padding: 5px 8px; font-size: 12px; }
        .actions button:hover, .close:hover { background: #f3f4f6; }
        .list { overflow: auto; padding: 8px; }
        .record { padding: 10px; border-bottom: 1px solid #e5e7eb; }
        .record:last-child { border-bottom: 0; }
        .title { color: #111827; font-weight: 650; line-height: 1.35; }
        .meta { margin-top: 4px; color: #4b5563; line-height: 1.45; word-break: break-word; }
        .meta a { color: #2563eb; text-decoration: none; }
        .empty { padding: 24px 12px; color: #6b7280; text-align: center; }
        .toast { position: fixed; z-index: 2147483647; right: 68px; bottom: 18px; max-width: min(420px, calc(100vw - 88px)); padding: 9px 12px; border-radius: 8px; background: #111827; color: #fff; box-shadow: 0 4px 16px #0004; line-height: 1.35; }
      </style>
      <button class="button" title="查看已记录论文" aria-label="查看已记录论文">📚</button>
      <section class="panel hidden" role="dialog" aria-label="已记录论文">
        <div class="header"><strong>已记录论文</strong><button class="close">关闭</button></div>
        <div class="actions"><button data-action="csv">导出 CSV</button><button data-action="json">导出 JSON</button><button data-action="clear">清空记录</button></div>
        <div class="list"></div>
      </section>
      <div class="toast hidden"></div>
    `;
    document.body.appendChild(host);

    const button = shadow.querySelector('.button');
    const panel = shadow.querySelector('.panel');
    const list = shadow.querySelector('.list');
    const toast = shadow.querySelector('.toast');
    let toastTimer = null;

    const render = () => {
      list.textContent = '';
      if (!records.length) {
        const empty = document.createElement('div');
        empty.className = 'empty';
        empty.textContent = '还没有记录。打开一篇论文页面后会自动出现在这里。';
        list.appendChild(empty);
        return;
      }

      for (const record of records) {
        const item = document.createElement('article');
        item.className = 'record';
        const title = document.createElement('div');
        title.className = 'title';
        title.textContent = record.title || '(无标题)';
        const meta = document.createElement('div');
        meta.className = 'meta';
        const authorText = (record.authors || []).join(', ') || '作者未识别';
        const dateText = [
          record.receivedDate && `收到：${record.receivedDate}`,
          record.acceptedDate && `接受：${record.acceptedDate}`,
          record.publishedDate && `发布：${record.publishedDate}`,
        ].filter(Boolean).join(' · ');
        meta.textContent = `${authorText}${dateText ? `\n${dateText}` : ''}\n打开 ${record.visitCount || 1} 次`;
        meta.style.whiteSpace = 'pre-line';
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

    const showPanel = () => {
      panel.classList.toggle('hidden');
      if (!panel.classList.contains('hidden')) render();
    };

    button.addEventListener('click', showPanel);
    shadow.querySelector('.close').addEventListener('click', showPanel);
    shadow.querySelector('[data-action="csv"]').addEventListener('click', exportCsv);
    shadow.querySelector('[data-action="json"]').addEventListener('click', exportJson);
    shadow.querySelector('[data-action="clear"]').addEventListener('click', async () => {
      if (!confirm('确定清空全部论文记录吗？')) return;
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
    if (counted) ui?.showToast(`已记录：${record.title || paper.title}`);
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
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('查看已记录论文', () => {
        createWidget()?.showToast('点击右下角 📚 打开记录列表');
      });
    }
    installNavigationHooks();
    installMutationObserver();
    await wait(700);
    scheduleTrack(0);
  }

  init().catch(() => {});
})();
