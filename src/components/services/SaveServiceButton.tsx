import React from 'react';
import { Button } from '@/components/ui/button';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useSavedServices } from '@/hooks/useSavedServices';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/useLanguage';

interface SaveServiceButtonProps {
  serviceId: number;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showText?: boolean;
  className?: string;
}

export const SaveServiceButton = ({
  serviceId,
  variant = 'outline',
  size = 'default',
  showText = true,
  className,
}: SaveServiceButtonProps) => {
  const { lang } = useLanguage();
  const { isSaved, toggleSave, loading } = useSavedServices();
  const saved = isSaved(serviceId);
  const [saving, setSaving] = React.useState(false);

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving || loading) return;
    setSaving(true);
    try {
      await toggleSave(serviceId);
    } finally {
      setSaving(false);
    }
  };

  const saveLabel = lang === 'en' ? 'Save' : lang === 'ru' ? 'Сохранить' : 'შენახვა';
  const savedLabel = lang === 'en' ? 'Saved' : lang === 'ru' ? 'Сохранено' : 'შენახულია';
  const ariaLabel = saved
    ? lang === 'en'
      ? 'Remove saved service'
      : lang === 'ru'
        ? 'Удалить из избранного'
        : 'სერვისის შენახვის გაუქმება'
    : lang === 'en'
      ? 'Save service'
      : lang === 'ru'
        ? 'Сохранить сервис'
        : 'სერვისის შენახვა';

  return (
    <Button
      variant={variant}
      size={size}
      type="button"
      disabled={saving}
      onClick={handleClick}
      aria-label={ariaLabel}
      aria-pressed={saved}
      className={cn(saved && 'bg-primary/10 text-primary hover:bg-primary/20', className)}
    >
      {saved ? (
        <>
          <BookmarkCheck className="h-4 w-4" />
          {showText && size !== 'icon' && <span className="ml-2">{savedLabel}</span>}
        </>
      ) : (
        <>
          <Bookmark className="h-4 w-4" />
          {showText && size !== 'icon' && <span className="ml-2">{saveLabel}</span>}
        </>
      )}
    </Button>
  );
};
