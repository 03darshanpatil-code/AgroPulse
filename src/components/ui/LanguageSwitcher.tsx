import { useTranslation } from 'react-i18next';
import { ChevronDown, Globe } from 'lucide-react';
import clsx from 'clsx';
import { LANGUAGES } from '../../data/constants';
import { changeLanguage, isLanguage } from '../../i18n';
import type { Language } from '../../types';

interface LanguageSwitcherProps {
  className?: string;
  selectClassName?: string;
  id?: string;
  label?: string;
}

export function LanguageSwitcher({ className, selectClassName, id, label }: LanguageSwitcherProps) {
  const { t, i18n } = useTranslation();
  const current: Language = isLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : isLanguage(i18n.language)
      ? i18n.language
      : 'en';

  return (
    <div className={clsx('relative inline-flex items-center', className)}>
      <Globe
        className="pointer-events-none absolute left-2.5 z-10 h-4 w-4 text-muted"
        aria-hidden="true"
      />
      <select
        id={id}
        value={current}
        onChange={(event) => {
          if (isLanguage(event.target.value)) changeLanguage(event.target.value);
        }}
        aria-label={label ?? t('common.language')}
        className={clsx(
          'w-full cursor-pointer appearance-none rounded-xl border border-line bg-white py-2 pl-8 pr-7 text-xs font-semibold text-ink shadow-sm outline-none transition hover:border-primary-200 focus:border-primary focus:ring-4 focus:ring-primary/10',
          selectClassName,
        )}
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code} lang={language.code}>
            {language.native}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 z-10 h-3.5 w-3.5 text-muted"
        aria-hidden="true"
      />
    </div>
  );
}
