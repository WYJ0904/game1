import { useI18n } from '@/modules/i18n';

export function FooterNotice() {
  const { messages } = useI18n();
  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span>{messages.brandTitle}</span>
        <span>{messages.footerNotice}</span>
        <span>
          © <a href="https://www.thewyj.uk">WYJ0904</a> ·{' '}
          <a href="https://github.com/WYJ0904/game1">
            {messages.codeLicense} (AGPL-3.0-only)
          </a>
        </span>
      </div>
    </footer>
  );
}
