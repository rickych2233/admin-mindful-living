import { useState, useRef } from 'react';
import { API_BASE_URL, USE_LOCAL_API } from './apiConfig.js';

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

export const HIGHLIGHT_SWATCHES = [
  { id: 'yellow', label: 'Yellow', hex: '#FEF08A', rgb: 'rgb(254, 240, 138)' },
  { id: 'green', label: 'Green', hex: '#BBF7D0', rgb: 'rgb(187, 247, 208)' },
  { id: 'blue', label: 'Blue', hex: '#BAE6FD', rgb: 'rgb(186, 230, 253)' },
  { id: 'pink', label: 'Pink', hex: '#FBCFE8', rgb: 'rgb(251, 207, 232)' },
  { id: 'purple', label: 'Purple', hex: '#E9D5FF', rgb: 'rgb(233, 213, 255)' },
  { id: 'orange', label: 'Orange', hex: '#FED7AA', rgb: 'rgb(254, 215, 170)' },
];

export const TEXT_COLOR_SWATCHES = [
  { id: 'terracotta', label: 'Terracotta (Heading)', hex: '#B84A27', rgb: 'rgb(184, 74, 39)' },
  { id: 'royalblue', label: 'Royal Blue (Accent)', hex: '#1D5BA6', rgb: 'rgb(29, 91, 166)' },
  { id: 'crimson', label: 'Crimson Red', hex: '#DC2626', rgb: 'rgb(220, 38, 38)' },
  { id: 'gold', label: 'Satya Gold', hex: '#B7791F', rgb: 'rgb(183, 121, 31)' },
  { id: 'emerald', label: 'Emerald Green', hex: '#15803D', rgb: 'rgb(21, 128, 61)' },
  { id: 'purple', label: 'Deep Purple', hex: '#6B21A8', rgb: 'rgb(107, 33, 168)' },
  { id: 'slate', label: 'Muted Slate', hex: '#475569', rgb: 'rgb(71, 85, 105)' },
];

export const EDITOR_FONT_OPTIONS = [
  { id: 'inter', label: 'Inter (Default Sans)', value: "'Inter', sans-serif" },
  { id: 'jakarta', label: 'Plus Jakarta Sans', value: "'Plus Jakarta Sans', sans-serif" },
  { id: 'opensans', label: 'Open Sans', value: "'Open Sans', sans-serif" },
  { id: 'lato', label: 'Lato', value: "'Lato', sans-serif" },
  { id: 'montserrat', label: 'Montserrat', value: "'Montserrat', sans-serif" },
  { id: 'lora', label: 'Lora (Book Serif)', value: "'Lora', serif" },
  { id: 'merriweather', label: 'Merriweather', value: "'Merriweather', serif" },
  { id: 'cormorant', label: 'Cormorant Garamond', value: "'Cormorant Garamond', serif" },
  { id: 'ebgaramond', label: 'EB Garamond', value: "'EB Garamond', serif" },
  { id: 'jetbrains', label: 'JetBrains Mono', value: "'JetBrains Mono', monospace" },
];

export const normalizeOpenSourceFontFamily = (rawFont) => {
  if (!rawFont) return '';
  const cleaned = String(rawFont).trim();
  if (!cleaned) return '';
  const lower = cleaned.toLowerCase();
  if (lower.includes('plus jakarta')) return "'Plus Jakarta Sans', sans-serif";
  if (lower.includes('open sans') || lower.includes('calibri') || lower.includes('carlito') || lower.includes('aptos') || lower.includes('segoe')) {
    return "'Open Sans', sans-serif";
  }
  if (lower.includes('lato')) return "'Lato', sans-serif";
  if (lower.includes('montserrat')) return "'Montserrat', sans-serif";
  if (lower.includes('helvetica') || lower.includes('arial') || lower.includes('arimo')) {
    return "'Plus Jakarta Sans', 'Inter', sans-serif";
  }
  if (lower.includes('cormorant')) return "'Cormorant Garamond', serif";
  if (lower.includes('eb garamond') || lower.includes('garamond') || lower.includes('palatino') || lower.includes('book antiqua') || lower.includes('baskerville')) {
    return "'EB Garamond', serif";
  }
  if (lower.includes('merriweather') || lower.includes('times') || lower.includes('tinos')) {
    return "'Merriweather', serif";
  }
  if (lower.includes('lora') || lower.includes('georgia') || lower.includes('cambria')) {
    return "'Lora', serif";
  }
  if (lower.includes('jetbrains') || lower.includes('courier') || lower.includes('consolas') || lower.includes('menlo') || lower.includes('mono')) {
    return "'JetBrains Mono', monospace";
  }
  if (lower.includes('inter') || lower.includes('sans')) {
    return "'Inter', sans-serif";
  }
  if (lower.includes('serif')) {
    return "'Lora', serif";
  }
  return "'Inter', sans-serif";
};

const ALLOWED_HIGHLIGHT_VALUES = new Set(
  HIGHLIGHT_SWATCHES.flatMap((s) => [
    s.hex.toLowerCase(),
    s.rgb.toLowerCase().replace(/\s+/g, ''),
  ])
);

const DEFAULT_BLACK_COLOR_VALUES = new Set([
  '#000',
  '#000000',
  '#111111',
  '#222222',
  'rgb(0,0,0)',
  'rgba(0,0,0,1)',
  'black',
  'windowtext',
  'inherit',
  'initial',
  'unset',
  'currentcolor',
]);

export const isAllowedHighlightColor = (rawVal) => {
  if (!rawVal) return false;
  const norm = String(rawVal).trim().toLowerCase().replace(/\s+/g, '');
  return ALLOWED_HIGHLIGHT_VALUES.has(norm);
};

export const isAllowedTextColor = (rawVal) => {
  if (!rawVal) return false;
  const norm = String(rawVal).trim().toLowerCase().replace(/\s+/g, '');
  if (!norm || DEFAULT_BLACK_COLOR_VALUES.has(norm)) return false;
  return /^(#[0-9a-f]{3,8}|rgba?\(\d{1,3},\d{1,3},\d{1,3}(?:,[\d.]+)?\)|hsla?\(\d{1,3},[\d.]+%,[\d.]+%(?:,[\d.]+)?\)|[a-z]{3,20})$/i.test(norm);
};

const filterSafeEditorStyle = (styleStr) =>
  String(styleStr || '')
    .split(';')
    .map((rule) => rule.trim())
    .map((rule) => {
      if (!rule) return '';
      const colonIdx = rule.indexOf(':');
      if (colonIdx === -1) return '';
      const prop = rule.slice(0, colonIdx).trim().toLowerCase();
      const val = rule.slice(colonIdx + 1).trim();
      if (/expression\s*\(|url\s*\(/i.test(rule)) return '';
      if (prop === 'caret-color' || prop === 'background') return '';
      if (prop === 'color') {
        return isAllowedTextColor(val) ? `color: ${val}` : '';
      }
      if (prop === 'background-color') {
        return isAllowedHighlightColor(val) ? `background-color: ${val}` : '';
      }
      if (prop === 'font-family') {
        const normalizedFont = normalizeOpenSourceFontFamily(val);
        return normalizedFont ? `font-family: ${normalizedFont}` : '';
      }
      return rule;
    })
    .filter(Boolean)
    .join('; ');

export const sanitizeEditorHtml = (html) => {
  if (!html || typeof html !== 'string') return html;
  let cleaned = html
    .replace(/<p>\s*<google-sheets-html-origin[^>]*>[\s\S]*?<\/google-sheets-html-origin>\s*<\/p>/gi, '')
    .replace(/<google-sheets-html-origin[^>]*>[\s\S]*?<\/google-sheets-html-origin>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sdata-(?:buffer|metadata|sheets-[a-z0-9_-]*|pm-slice|ccp-[a-z0-9_-]*|contrast)=(["'])[\s\S]*?\1/gi, '')
    .replace(/<font\b([^>]*)>([\s\S]*?)<\/font>/gi, (_, attrs, inner) => {
      const faceMatch = attrs.match(/\bface=(["'])(.*?)\1/i);
      const colorMatch = attrs.match(/\bcolor=(["'])(.*?)\1/i);
      const styleMatch = attrs.match(/\bstyle=(["'])(.*?)\1/i);
      const face = faceMatch ? normalizeOpenSourceFontFamily(faceMatch[2]) : '';
      const color = colorMatch ? colorMatch[2].trim() : '';
      const existingStyle = styleMatch ? styleMatch[2].trim() : '';
      const mergedStyles = [
        existingStyle,
        face ? `font-family: ${face}` : '',
        color && isAllowedTextColor(color) ? `color: ${color}` : '',
      ].filter(Boolean).join('; ');
      return mergedStyles ? `<span style="${mergedStyles}">${inner}</span>` : `<span>${inner}</span>`;
    })
    .replace(/<span\s*><\/span>/gi, '');
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(cleaned, 'text/html');
    doc.body.querySelectorAll('font').forEach((fontEl) => {
      const span = doc.createElement('span');
      const existingStyle = fontEl.getAttribute('style') || '';
      const face = normalizeOpenSourceFontFamily(fontEl.getAttribute('face'));
      const color = fontEl.getAttribute('color');
      const mergedStyles = [
        existingStyle,
        face ? `font-family: ${face}` : '',
        color && isAllowedTextColor(color) ? `color: ${color}` : '',
      ].filter(Boolean).join('; ');
      if (mergedStyles) {
        span.setAttribute('style', mergedStyles);
      }
      while (fontEl.firstChild) {
        span.appendChild(fontEl.firstChild);
      }
      fontEl.replaceWith(span);
    });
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
            const safeStyle = filterSafeEditorStyle(val);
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
    const safeStyle = filterSafeEditorStyle(styleContent);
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
