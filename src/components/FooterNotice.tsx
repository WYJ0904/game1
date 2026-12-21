import { useI18n } from '@/modules/i18n';

export function FooterNotice() {
  const { messages } = useI18n();
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span>{messages.brandTitle}</span>
        <span>{messages.footerNotice}</span>
      </div>
    </footer>
  );
}
