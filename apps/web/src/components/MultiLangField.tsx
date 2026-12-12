import { useState } from 'react';
import { Sparkles, Check, Globe } from 'lucide-react';
import { LANGUAGES, LANGUAGE_META, type Language, type LocalizedFields } from '@clubify/shared';
import { apiFetch } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticNotification } from '../lib/native';

interface MultiLangFieldProps {
  label: string;
  fieldKey: string;
  baseValue: string;
  onBaseChange: (val: string) => void;
  translations: LocalizedFields;
  onTranslationsChange: (next: LocalizedFields) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  required?: boolean;
}

export function MultiLangField({
  label,
  fieldKey,
  baseValue,
  onBaseChange,
  translations,
  onTranslationsChange,
  multiline = false,
  rows = 3,
  placeholder,
  required = false,
}: MultiLangFieldProps) {
  const { t, toast } = useApp();
  const [activeLang, setActiveLang] = useState<Language>('de');
  const [translating, setTranslating] = useState(false);

  const currentValue = activeLang === 'de' ? baseValue : translations?.[activeLang]?.[fieldKey] || '';

  const setLangValue = (lang: Language, val: string) => {
    if (lang === 'de') {
      onBaseChange(val);
    }
    onTranslationsChange({
      ...translations,
      [lang]: {
        ...(translations?.[lang] || {}),
        [fieldKey]: val,
      },
    });
  };

  const filledCount = LANGUAGES.filter((l) => {
    const v = l === 'de' ? baseValue : translations?.[l]?.[fieldKey];
    return Boolean(v && v.trim().length > 0);
  }).length;

  async function handleAutoTranslate() {
    const sourceText = currentValue.trim() || baseValue.trim();
    const sourceLang: Language = currentValue.trim() ? activeLang : 'de';
    if (!sourceText) {
      toast('Bitte zuerst Text in einer Sprache eingeben.', 'error');
      return;
    }
    setTranslating(true);
    try {
      const res = await apiFetch<{ translations: LocalizedFields }>('/api/v1/translate', {
        method: 'POST',
        body: JSON.stringify({
          sourceLang,
          fields: { [fieldKey]: sourceText },
        }),
      });
      const merged: LocalizedFields = { ...translations };
      for (const l of LANGUAGES) {
        const translatedVal = res.translations?.[l]?.[fieldKey];
        if (translatedVal) {
          merged[l] = { ...(merged[l] || {}), [fieldKey]: translatedVal };
          if (l === 'de' && !baseValue.trim()) {
            onBaseChange(translatedVal);
          }
        }
      }
      onTranslationsChange(merged);
      hapticNotification('success');
      toast(t.ui.multilang.autoTranslated, 'success');
    } catch (err: any) {
      toast(err.message || 'Übersetzung fehlgeschlagen.', 'error');
    } finally {
      setTranslating(false);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-bold uppercase text-zinc-500 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-violet-500" />
          {label}
          <span className="text-[10px] font-semibold text-zinc-400 normal-case">
            ({filledCount}/5 {t.ui.multilang.filledCount})
          </span>
        </label>

        <button
          type="button"
          disabled={translating}
          onClick={handleAutoTranslate}
          className="px-3 py-1 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-600 dark:text-violet-300 text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Sparkles className={`w-3.5 h-3.5 ${translating ? 'animate-spin' : ''}`} />
          {translating ? t.ui.multilang.translating : t.ui.multilang.autoTranslate}
        </button>
      </div>

      {/* 5 Language Selector Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
        {LANGUAGES.map((l) => {
          const hasVal = Boolean((l === 'de' ? baseValue : translations?.[l]?.[fieldKey])?.trim());
          const isAct = activeLang === l;
          return (
            <button
              key={l}
              type="button"
              onClick={() => setActiveLang(l)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border cursor-pointer transition-all ${
                isAct
                  ? 'club-gradient text-white border-transparent shadow-sm'
                  : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/10 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span>{l.toUpperCase()}</span>
              <span className="hidden sm:inline font-normal opacity-80">{LANGUAGE_META[l].native}</span>
              {hasVal && <Check className="w-3 h-3 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      {multiline ? (
        <textarea
          rows={rows}
          value={currentValue}
          onChange={(e) => setLangValue(activeLang, e.target.value)}
          required={required && activeLang === 'de'}
          placeholder={placeholder || `${label} (${LANGUAGE_META[activeLang].native})...`}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
      ) : (
        <input
          value={currentValue}
          onChange={(e) => setLangValue(activeLang, e.target.value)}
          required={required && activeLang === 'de'}
          placeholder={placeholder || `${label} (${LANGUAGE_META[activeLang].native})...`}
          className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-black/40 border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
      )}

      <p className="text-[11px] text-zinc-500">{t.ui.multilang.hint}</p>
    </div>
  );
}
