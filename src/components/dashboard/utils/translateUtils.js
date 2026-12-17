import { useState, useRef } from 'react';
import { API_BASE_URL, USE_LOCAL_API } from './apiConfig';

export const stripHtmlText = (value) =>
  String(value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

const BLOCKED_HTML_TAGS = new Set([
  'script', 'iframe', 'object', 'embed', 'svg', 'math',
  'style', 'link', 'meta', 'base', 'form', 'input', 'textarea', 'button',
  'google-sheets-html-origin',
]);

const CLIPBOARD_DATA_ATTR = /^data-(?:buffer|metadata|sheets-[a-z0-9_-]*|pm-slice|ccp-[a-z0-9_-]*|contrast)$/i;

export const sanitizeEditorHtml = (html) => {
  if (!html || typeof html !== 'string') return html;
  let cleaned = html
    .replace(/<p>\s*<google-sheets-html-origin[^>]*>[\s\S]*?<\/google-sheets-html-origin>\s*<\/p>/gi, '')
    .replace(/<google-sheets-html-origin[^>]*>[\s\S]*?<\/google-sheets-html-origin>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sdata-(?:buffer|metadata|sheets-[a-z0-9_-]*|pm-slice|ccp-[a-z0-9_-]*|contrast)=(["'])[\s\S]*?\1/gi, '')
    .replace(/<span\s*><\/span>/gi, '');
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(cleaned, 'text/html');
    const walk = (root) => {
      for (const node of Array.from(root.childNodes)) {
        if (node.nodeType === 8) {
          node.remove();
          continue;
        }
        if (node.nodeType !== 1) continue;
        const tag = node.tagName.toLowerCase();
        if (BLOCKED_HTML_TAGS.has(tag)) {
          node.remove();
          continue;
        }
        for (const attr of Array.from(node.attributes)) {
          const name = attr.name.toLowerCase();
          const val = attr.value.trim();
          if (name.startsWith('on') || name === 'srcdoc' || CLIPBOARD_DATA_ATTR.test(name)) {
            node.removeAttribute(attr.name);
            continue;
          }
          if ((name === 'href' || name === 'src' || name === 'xlink:href' || name === 'action') &&
              /^(javascript|vbscript|data:text\/html)/i.test(val.replace(/[\s\u0000-\u001F]+/g, ''))) {
            node.removeAttribute(attr.name);
            continue;
          }
          if (name === 'style') {
            const safeStyle = val
              .split(';')
              .map((rule) => rule.trim())
              .filter((rule) => {
                if (!rule) return false;
                const prop = rule.split(':')[0]?.trim().toLowerCase();
                return !['color', 'background', 'background-color', 'caret-color'].includes(prop) &&
                  !/expression\s*\(|url\s*\(/i.test(rule);
              })
              .join('; ');
            if (safeStyle) node.setAttribute('style', safeStyle);
            else node.removeAttribute('style');
          }
        }
        walk(node);
        if ((tag === 'span' || tag === 'p') && node.attributes.length === 0 && node.childNodes.length === 0) {
          node.remove();
        }
      }
    };
    walk(doc.body);
    return doc.body.innerHTML;
  }
  return cleaned.replace(/\sstyle=(["'])(.*?)\1/gi, (match, quote, styleContent) => {
    const safeStyle = styleContent
      .split(';')
      .map((rule) => rule.trim())
      .filter((rule) => {
        if (!rule) return false;
        const prop = rule.split(':')[0]?.trim().toLowerCase();
        return !['color', 'background', 'background-color', 'caret-color'].includes(prop);
      })
      .join('; ');
    return safeStyle ? ` style=${quote}${safeStyle}${quote}` : '';
  });
};

export async function autoTranslate(text, source = 'en', targets = ['fr', 'id', 'ru', 'es']) {
  const cleanedText = sanitizeEditorHtml(text);
  if (!cleanedText || !stripHtmlText(cleanedText)) return {};
  const normalizedTargets = Array.isArray(targets) && targets.length ? targets : ['fr', 'id', 'ru', 'es'];
  const currentOrigin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const resolvedBase = String(API_BASE_URL || '').replace(/\/+$/, '');
  const endpoints = Array.from(
    new Set(
      USE_LOCAL_API
        ? [`${resolvedBase}/api/translate`, '/api/translate']
        : resolvedBase && resolvedBase !== currentOrigin
          ? ['/api/translate', `${resolvedBase}/api/translate`]
          : ['/api/translate']
    )
  );

  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: cleanedText, source, targets: normalizedTargets })
        });
        const result = await response.json();
        if (!response.ok || Object.keys(result.errors || {}).length) {
          const error = new Error(result.message || `HTTP error ${response.status}`);
          error.translations = result.translations || {};
          throw error;
        }
        return result.translations || {};
      } catch (error) {
        lastError = error;
      }
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 350));
    }
  }
  console.error("Auto-translate failed:", lastError);
  throw lastError;
}

export const LANG_CODES = {
  'English 🇬🇧': 'en',
  'France 🇫🇷': 'fr',
  'Indonesian 🇮🇩': 'id',
  'Russian 🇷🇺': 'ru',
  'Spanish 🇪🇸': 'es'
};

const TARGET_LANGS = ['fr', 'id', 'ru', 'es'];

export function useTranslations(initial = {}) {
  const [translations, updateTranslations] = useState(initial);
  const translationsRef = useRef(initial);
  const requests = useRef({});
  const manualEdits = useRef({});
  const lastTranslatedSource = useRef({});
  const inFlightSource = useRef({});
  const inFlightPromises = useRef({});
  const [translationErrors, setTranslationErrors] = useState({});
  const [isTranslating, setIsTranslating] = useState({});

  const setTranslations = (value, initialSources = {}) => {
    requests.current = {};
    manualEdits.current = {};
    lastTranslatedSource.current = {};
    Object.entries(initialSources || {}).forEach(([field, src]) => {
      const cleanSrc = sanitizeEditorHtml(String(src || '')).trim();
      if (cleanSrc && stripHtmlText(cleanSrc)) {
        lastTranslatedSource.current[field] = cleanSrc;
      }
    });
    inFlightSource.current = {};
    inFlightPromises.current = {};
    setTranslationErrors({});
    setIsTranslating({});
    const nextVal = typeof value === 'function' ? value(translationsRef.current) : value;
    translationsRef.current = nextVal || {};
    updateTranslations(translationsRef.current);
  };

  const getVal = (baseValue, field, activeTab) => {
    if (activeTab === 'English 🇬🇧') return baseValue || "";
    const lang = LANG_CODES[activeTab];
    return translations[field]?.[lang] || "";
  };

  const handleTranslate = async (text, field) => {
    const cleanText = sanitizeEditorHtml(String(text || '')).trim();
    if (!cleanText || !stripHtmlText(cleanText)) {
      delete lastTranslatedSource.current[field];
      delete inFlightSource.current[field];
      delete inFlightPromises.current[field];
      TARGET_LANGS.forEach((lang) => {
        delete manualEdits.current[`${field}:${lang}`];
      });
      updateTranslations(t => {
        if (!t[field]) return t;
        const next = {
          ...t,
          [field]: { fr: '', id: '', ru: '', es: '' }
        };
        translationsRef.current = next;
        return next;
      });
      return;
    }

    const existingFieldTrans = translationsRef.current[field] || {};
    const missingTargets = TARGET_LANGS.filter(
      (lang) => !existingFieldTrans[lang] || !stripHtmlText(existingFieldTrans[lang])
    );
    const hasAllTargets = missingTargets.length === 0;

    if (inFlightSource.current[field] === cleanText && inFlightPromises.current[field]) {
      return inFlightPromises.current[field];
    }
    if (lastTranslatedSource.current[field] === cleanText && hasAllTargets && !translationErrors[field]) {
      return;
    }

    const targetsToFetch =
      lastTranslatedSource.current[field] === cleanText && !hasAllTargets
        ? missingTargets
        : TARGET_LANGS;

    if (!lastTranslatedSource.current[field] || lastTranslatedSource.current[field] !== cleanText) {
      const langsToReset = lastTranslatedSource.current[field] ? TARGET_LANGS : missingTargets;
      langsToReset.forEach((lang) => {
        delete manualEdits.current[`${field}:${lang}`];
      });
    } else {
      missingTargets.forEach((lang) => {
        delete manualEdits.current[`${field}:${lang}`];
      });
    }

    const request = Symbol(field);
    requests.current[field] = request;
    inFlightSource.current[field] = cleanText;
    setIsTranslating(prev => ({ ...prev, [field]: true }));
    setTranslationErrors(prev => ({ ...prev, [field]: '' }));
    const apply = (result) => {
      if (requests.current[field] !== request) return;
      updateTranslations(t => {
        const currentField = t[field] || {};
        const next = {
          ...t,
          [field]: {
            ...currentField,
            ...Object.fromEntries(
              Object.entries(result).filter(
                ([lang]) => !manualEdits.current[`${field}:${lang}`] || !stripHtmlText(currentField[lang])
              )
            )
          }
        };
        translationsRef.current = next;
        return next;
      });
    };
    const promise = (async () => {
      try {
        const translated = await autoTranslate(cleanText, 'en', targetsToFetch);
        apply(translated);
        if (requests.current[field] === request) {
          lastTranslatedSource.current[field] = cleanText;
        }
      } catch (error) {
        apply(error.translations || {});
        if (requests.current[field] === request) {
          if (Object.keys(error.translations || {}).length > 0) {
            lastTranslatedSource.current[field] = cleanText;
          }
          setTranslationErrors(prev => ({ ...prev, [field]: 'Translation failed for one or more languages. Please retry.' }));
        }
      } finally {
        if (requests.current[field] === request) {
          delete inFlightSource.current[field];
          delete inFlightPromises.current[field];
          setIsTranslating(prev => ({ ...prev, [field]: false }));
        }
      }
    })();
    inFlightPromises.current[field] = promise;
    return promise;
  };

  const setVal = (field, activeTab, val) => {
    const lang = LANG_CODES[activeTab];
    if (!lang || lang === 'en') return;
    const prevVal = translationsRef.current[field]?.[lang] || "";
    if (stripHtmlText(val) === "" && stripHtmlText(prevVal) === "") {
      delete manualEdits.current[`${field}:${lang}`];
      return;
    }
    if (
      val === prevVal ||
      sanitizeEditorHtml(String(val || '')).trim() === sanitizeEditorHtml(String(prevVal || '')).trim()
    ) {
      return;
    }
    if (stripHtmlText(val) === "") {
      delete manualEdits.current[`${field}:${lang}`];
    } else {
      manualEdits.current[`${field}:${lang}`] = true;
    }
    setTranslationErrors(prev => (prev[field] ? { ...prev, [field]: '' } : prev));
    updateTranslations(t => {
      const next = {
        ...t,
        [field]: { ...(t[field] || {}), [lang]: val }
      };
      translationsRef.current = next;
      return next;
    });
  };

  const merge = (baseValue, field) => {
    return { ...(translationsRef.current[field] || translations[field] || {}), en: baseValue || "" };
  };

  return { translations, translationsRef, setTranslations, getVal, setVal, handleTranslate, merge, isTranslating, translationErrors };
}
