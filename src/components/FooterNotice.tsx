import { useI18n } from '@/modules/i18n';
import { useTelemetry } from '@/modules/telemetry';

export function FooterNotice() {
  const { locale, messages } = useI18n();
  const isZh = locale === 'zh-CN';
  const { isConfigured, optedOut, setOptedOut } = useTelemetry();

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span>{messages.brandTitle}</span>
        <span>{messages.footerNotice}</span>
        {isConfigured && (
          <button
            type="button"
            className="d04-privacy-toggle"
            aria-pressed={!optedOut}
            data-testid="telemetry-optout-toggle"
            onClick={() => setOptedOut(!optedOut)}
          >
            {optedOut
              ? isZh
                ? '匿名统计：已关闭'
                : 'Analytics: Off'
              : isZh
                ? '匿名统计：已开启（无个人数据）'
                : 'Analytics: On (Anonymous)'}
          </button>
        )}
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
