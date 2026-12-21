import { Link } from 'react-router-dom';
import { useI18n } from '@/modules/i18n';

export function NotFoundPage() {
  const { messages } = useI18n();
  return (
    <section className="empty-state-card">
      <h1 style={{ marginTop: 0 }}>{messages.notFoundTitle}</h1>
      <p style={{ color: 'var(--text-secondary)' }}>{messages.notFoundBody}</p>
      <Link to="/" className="btn btn-primary">
        {messages.notFoundBack}
      </Link>
    </section>
  );
}
