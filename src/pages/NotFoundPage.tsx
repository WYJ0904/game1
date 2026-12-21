import { Link } from 'react-router-dom';
import { useI18n } from '@/modules/i18n';

export function NotFoundPage() {
  const { messages } = useI18n();
  return (
    <section className="minimal-state-view">
      <h1>{messages.notFoundTitle}</h1>
      <p>{messages.notFoundBody}</p>
      <Link to="/" className="btn-cta">
        {messages.notFoundBack}
      </Link>
    </section>
  );
}
