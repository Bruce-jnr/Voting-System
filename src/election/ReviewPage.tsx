import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Category } from './types';
import { Progress, PublicHeader, type Selections } from './ElectionShared';

export default function ReviewPage({
  categories,
  selections,
  onLogout,
}: {
  categories: Category[];
  selections: Selections;
  onLogout: () => void | Promise<void>;
}) {
  const navigate = useNavigate(),
    complete = categories.filter((c) => selections[String(c.id)]).length;
  return (
    <div className="page-shell">
      <PublicHeader onLogout={onLogout} />
      <main className="review-container">
        <div className="ballot-top">
          <div>
            <button className="back-link" onClick={() => navigate('/ballot')}>
              <ArrowLeft />
              Return to ballot
            </button>
            <p className="eyebrow">FINAL REVIEW</p>
            <h1>Review your ballot</h1>
            <p>Check each selection carefully before continuing.</p>
          </div>
          <Progress step={2} />
        </div>
        <div className="review-summary">
          <CheckCircle2 />
          <div>
            <strong>
              {complete} of {categories.length} categories complete
            </strong>
            <span>Your ballot is ready for confirmation.</span>
          </div>
        </div>
        <section className="review-list">
          {categories.map((category) => {
            const id = selections[String(category.id)],
              candidate = category.candidates.find((c) => c.id === id);
            return (
              <article key={category.id}>
                <div>
                  <span className="review-label">{category.title}</span>
                  <div className="review-person">
                    <span
                      className="avatar small"
                      style={{ background: candidate?.color }}
                    >
                      {candidate ? candidate.initials : <X />}
                    </span>
                    <div>
                      <h2>
                        {candidate?.name ||
                          (id === 'abstain' ? 'Abstained' : 'No selection')}
                      </h2>
                      <p>{candidate?.programme || 'No candidate selected'}</p>
                    </div>
                  </div>
                </div>
                <button onClick={() => navigate('/ballot')}>Change</button>
              </article>
            );
          })}
        </section>
        <div className="warning-box">
          <ShieldCheck />
          <div>
            <strong>Your vote remains secret</strong>
            <p>
              Your identity is recorded only for turnout. Selections are stored
              separately.
            </p>
          </div>
        </div>
        <div className="review-actions">
          <button
            className="secondary-button"
            onClick={() => navigate('/ballot')}
          >
            <ArrowLeft />
            Go back
          </button>
          <button
            className="primary-button"
            disabled={complete < categories.length}
            onClick={() => navigate('/confirm')}
          >
            Continue to confirm
            <ArrowRight />
          </button>
        </div>
      </main>
    </div>
  );
}
