import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Category } from './data';
import { Progress, PublicHeader, type Selections } from './ElectionShared';

export default function BallotPage({
  categories,
  selections,
  setSelections,
}: {
  categories: Category[];
  selections: Selections;
  setSelections: (value: Selections) => void;
}) {
  const navigate = useNavigate(),
    [current, setCurrent] = useState(0),
    category = categories[current],
    selected = selections[String(category.id)];
  const choose = (id: string | number) =>
    setSelections({ ...selections, [String(category.id)]: id });
  const next = () =>
    current < categories.length - 1
      ? (window.scrollTo(0, 0), setCurrent(current + 1))
      : navigate('/review');
  return (
    <div className="page-shell ballot-page">
      <PublicHeader />
      <main className="ballot-container">
        <div className="ballot-top">
          <div>
            <button
              className="back-link"
              onClick={() =>
                current ? setCurrent(current - 1) : navigate('/welcome')
              }
            >
              <ArrowLeft />
              Back
            </button>
            <p className="eyebrow">CURRENT ELECTION</p>
            <h1>Your ballot</h1>
          </div>
          <Progress step={1} />
        </div>
        <div className="timebar">
          <div>
            <Clock3 />
            Election open
          </div>
          <strong>Server verified</strong>
        </div>
        <section className="category-heading">
          <span>
            Category {current + 1} of {categories.length}
          </span>
          <h2>{category.title}</h2>
          <p>{category.description}</p>
        </section>
        <div className="candidate-list">
          {category.candidates.map((c) => (
            <button
              key={c.id}
              className={`candidate-card ${selected === c.id ? 'selected' : ''}`}
              onClick={() => choose(c.id)}
            >
              <span className="ballot-number">{c.number}</span>
              <span className="avatar" style={{ background: c.color }}>
                {c.initials}
              </span>
              <span className="candidate-info">
                <strong>{c.name}</strong>
                <small>
                  {c.programme}  {c.level}
                </small>
                <em>{c.slogan}</em>
              </span>
              <span className="radio">{selected === c.id && <Check />}</span>
            </button>
          ))}
          {category.abstain && (
            <button
              className={`candidate-card abstain ${selected === 'abstain' ? 'selected' : ''}`}
              onClick={() => choose('abstain')}
            >
              <span className="avatar neutral">
                <X />
              </span>
              <span className="candidate-info">
                <strong>Abstain from this category</strong>
                <small>I choose not to select a candidate</small>
              </span>
              <span className="radio">
                {selected === 'abstain' && <Check />}
              </span>
            </button>
          )}
        </div>
        <div className="ballot-actions">
          <p>
            <ShieldCheck />
            Your selection is saved securely on this device.
          </p>
          <button
            disabled={!selected}
            className="primary-button"
            onClick={next}
          >
            {current === categories.length - 1
              ? 'Review ballot'
              : 'Next category'}
            <ArrowRight />
          </button>
        </div>
      </main>
    </div>
  );
}
