import {
  Building2,
  Check,
  ClipboardCheck,
  Clock3,
  Cpu,
  Landmark,
  ListChecks,
  Quote,
  Sparkles,
  TrendingUp,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { GenerationRecord, SectionKey } from '../types';
import { formatFullDate } from '../lib/format';

const SECTION_ICONS: Record<SectionKey, LucideIcon> = {
  background: Landmark,
  technology: Cpu,
  market: TrendingUp,
  team: UsersRound,
  suggestions: ClipboardCheck,
};

export function RichText({ text }: { text: string }) {
  const parts = text.split(/(【[^】]+】)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('【') && part.endsWith('】') ? (
          <mark className="todo" key={index}>
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

interface ResultDocumentProps {
  record: GenerationRecord;
  variant?: 'panel' | 'drawer';
}

export function ResultDocument({
  record,
  variant = 'panel',
}: ResultDocumentProps) {
  const { input, result } = record;

  return (
    <article
      className={`result-document ${
        variant === 'drawer' ? 'result-document--drawer' : ''
      }`}
    >
      <header className="result-document__header">
        <div className="result-document__eyebrow">
          <span className="result-document__seal" aria-hidden="true">
            申
          </span>
          <span>{input.applicationType}</span>
          <span className="dot" aria-hidden="true" />
          <span>{input.industry}</span>
        </div>

        <h2 className="result-document__title">{result.title}</h2>

        {result.positioning && (
          <p className="result-document__positioning">
            <Quote size={16} aria-hidden="true" />
            <span>{result.positioning}</span>
          </p>
        )}

        <div className="result-document__facts">
          <span>
            <Building2 size={14} aria-hidden="true" />
            {input.companyName}
          </span>
          <span>
            <Clock3 size={14} aria-hidden="true" />
            {formatFullDate(record.createdAt)} 生成
          </span>
          <span title={`模型：${record.model}`}>
            <Sparkles size={14} aria-hidden="true" />
            {record.provider} 生成
          </span>
        </div>

        {result.keywords.length > 0 && (
          <div className="keyword-row" aria-label="核心关键词">
            {result.keywords.map((keyword) => (
              <span className="keyword" key={keyword}>
                {keyword}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="result-document__body">
        {result.sections.map((section, index) => {
          const Icon = SECTION_ICONS[section.key] ?? ClipboardCheck;
          return (
            <section
              className={`material-section material-section--${section.key}`}
              key={section.key}
              id={`material-${record.id}-${section.key}`}
            >
              <div className="material-section__header">
                <span className="material-section__number">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="material-section__icon" aria-hidden="true">
                  <Icon size={19} strokeWidth={2} />
                </span>
                <h3>{section.heading}</h3>
              </div>

              {section.summary && (
                <p className="material-section__summary">
                  <RichText text={section.summary} />
                </p>
              )}

              {section.points.length > 0 && (
                <ul className="material-section__points">
                  {section.points.map((point, pointIndex) => (
                    <li key={`${section.key}-${pointIndex}`}>
                      <span className="point-check" aria-hidden="true">
                        <Check size={12} strokeWidth={2.8} />
                      </span>
                      <span>
                        <RichText text={point} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {result.nextSteps.length > 0 && (
        <section
          className="next-steps"
          aria-labelledby={`next-steps-${record.id}`}
        >
          <div className="next-steps__header">
            <div>
              <span className="kicker">Next moves</span>
              <h3 id={`next-steps-${record.id}`}>接下来，优先做这几件事</h3>
            </div>
            <ListChecks size={22} aria-hidden="true" />
          </div>
          <ol className="next-steps__list">
            {result.nextSteps.map((step, index) => (
              <li key={`${step.label}-${index}`}>
                <span className="next-steps__index">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <strong>{step.label}</strong>
                  <p>
                    <RichText text={step.detail} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
