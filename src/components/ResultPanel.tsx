import { useEffect, useState } from 'react';
import {
  Check,
  CloudOff,
  Copy,
  Info,
  LoaderCircle,
  RefreshCw,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import type {
  GenerationPhase,
  GenerationRecord,
} from '../types';
import { ResultDocument } from './ResultDocument';

interface ResultPanelProps {
  phase: GenerationPhase;
  record: GenerationRecord | null;
  error: string | null;
  onRetry: () => void;
  onRegenerate: () => void;
  onCopy: (record: GenerationRecord) => void;
}

const STATUS_COPY: Record<
  GenerationPhase,
  { label: string; tone: 'neutral' | 'working' | 'done' | 'error' }
> = {
  idle: { label: '等待输入', tone: 'neutral' },
  loading: { label: '正在构思', tone: 'working' },
  success: { label: '已完成', tone: 'done' },
  error: { label: '生成失败', tone: 'error' },
};

const EMPTY_MODULES = [
  '项目背景',
  '核心技术与优势',
  '市场与商业化',
  '团队情况',
  '申报建议',
];

function EmptyState() {
  return (
    <div className="empty-state">
      <div className="empty-state__art" aria-hidden="true">
        <div className="paper paper--back" />
        <div className="paper paper--front">
          <div className="paper__head">
            <span className="paper__seal">申</span>
            <div className="paper__heading-lines">
              <span />
              <span />
            </div>
          </div>
          <div className="paper__rule" />
          <div className="paper__text-lines">
            <span style={{ width: '94%' }} />
            <span style={{ width: '78%' }} />
            <span style={{ width: '88%' }} />
            <span style={{ width: '62%' }} />
          </div>
          <div className="paper__stamp">AI</div>
        </div>
        <Sparkles className="empty-state__spark empty-state__spark--one" size={22} />
        <Sparkles className="empty-state__spark empty-state__spark--two" size={15} />
      </div>

      <span className="kicker">从信息到提纲</span>
      <h2>你的申报材料，将从这里成形</h2>
      <p className="empty-state__lead">
        填入左侧信息并点击生成，AI 会按评审逻辑整理出一份可以直接指导撰写的申报提纲，并标出还需要补齐的证据。
      </p>

      <div className="empty-state__modules" aria-label="将生成的五个模块">
        {EMPTY_MODULES.map((name, index) => (
          <span key={name}>
            <b>{String(index + 1).padStart(2, '0')}</b>
            {name}
          </span>
        ))}
      </div>

      <p className="empty-state__tip">
        <Info size={14} aria-hidden="true" />
        不知道怎么写？点击表单右上角的「填入示例」快速体验。
      </p>
    </div>
  );
}

const LOADING_STEPS = [
  '匹配申报类型与评审逻辑',
  '提炼技术、市场与团队亮点',
  '组织语言，形成申报建议',
  '检查事实依据与待补充信息',
];

function LoadingState() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveStep((current) => Math.min(current + 1, LOADING_STEPS.length - 1));
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="loading-state__orb" aria-hidden="true">
        <Sparkles size={26} />
        <span className="loading-state__orbit" />
      </div>
      <span className="kicker">AI 正在工作</span>
      <h2>正在梳理你的申报材料</h2>
      <p className="loading-state__lead">
        通常需要 20–60 秒。请不要关闭页面，生成完成后会自动保存到历史记录。
      </p>

      <ol className="loading-steps">
        {LOADING_STEPS.map((label, index) => {
          const state =
            index < activeStep
              ? 'done'
              : index === activeStep
                ? 'active'
                : 'pending';
          return (
            <li className={`loading-step loading-step--${state}`} key={label}>
              <span className="loading-step__mark" aria-hidden="true">
                {state === 'done' ? (
                  <Check size={13} strokeWidth={2.8} />
                ) : state === 'active' ? (
                  <LoaderCircle size={14} className="spin" />
                ) : (
                  <span className="loading-step__dot" />
                )}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      <div className="skeleton-stack" aria-hidden="true">
        <div className="skeleton-block">
          <span className="skeleton-line skeleton-line--short" />
          <span className="skeleton-line" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--medium" />
        </div>
        <div className="skeleton-block skeleton-block--soft">
          <span className="skeleton-line skeleton-line--tiny" />
          <span className="skeleton-line" />
          <span className="skeleton-line skeleton-line--medium" />
        </div>
      </div>
    </div>
  );
}

interface ErrorStateProps {
  message: string | null;
  onRetry: () => void;
}

function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="error-state" role="alert">
      <div className="error-state__icon" aria-hidden="true">
        <CloudOff size={28} />
      </div>
      <span className="kicker">Generation failed</span>
      <h2>这次没有顺利生成</h2>
      <p className="error-state__message">
        {message || '申报顾问暂时繁忙，请稍后重试。'}
      </p>
      <button type="button" className="btn btn--primary" onClick={onRetry}>
        <RotateCw size={17} aria-hidden="true" />
        重新生成
      </button>
      <p className="error-state__hint">
        填写的内容还在，也可以调整后再提交。
      </p>
    </div>
  );
}

interface ResultViewProps {
  record: GenerationRecord;
  onRegenerate: () => void;
  onCopy: (record: GenerationRecord) => void;
}

function ResultView({ record, onRegenerate, onCopy }: ResultViewProps) {
  return (
    <div className="result-view">
      <ResultDocument record={record} />

      <div className="result-actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={onRegenerate}
        >
          <RefreshCw size={17} aria-hidden="true" />
          重新生成
        </button>
        <button
          type="button"
          className="btn btn--outline"
          onClick={() => onCopy(record)}
        >
          <Copy size={17} aria-hidden="true" />
          复制全文
        </button>
      </div>

      <p className="result-disclaimer">
        <Info size={14} aria-hidden="true" />
        AI 生成内容仅供申报准备参考，请以企业真实资料与官方最新申报要求为准。
      </p>
    </div>
  );
}

export function ResultPanel({
  phase,
  record,
  error,
  onRetry,
  onRegenerate,
  onCopy,
}: ResultPanelProps) {
  const status = STATUS_COPY[phase];

  return (
    <section
      className={`output-card card output-card--${phase}`}
      id="output"
      aria-label="AI 生成结果"
      aria-busy={phase === 'loading'}
    >
      <div className="card__bar card__bar--output">
        <div className="step-heading">
          <span className="step-number step-number--dark">02</span>
          <div>
            <span className="kicker">AI 顾问输出</span>
            <h2>结构化申报提纲</h2>
          </div>
        </div>
        <div className="output-card__actions">
          {phase === 'success' && record && (
            <button
              type="button"
              className="icon-button icon-button--compact"
              onClick={() => onCopy(record)}
              aria-label="复制全文"
              title="复制全文"
            >
              <Copy size={16} aria-hidden="true" />
            </button>
          )}
          <span
            className={`status-badge status-badge--${status.tone}`}
            aria-live="polite"
          >
            <span className="status-badge__dot" aria-hidden="true" />
            {status.label}
          </span>
        </div>
      </div>

      <div className="output-card__body">
        {phase === 'idle' && <EmptyState />}
        {phase === 'loading' && <LoadingState />}
        {phase === 'error' && <ErrorState message={error} onRetry={onRetry} />}
        {phase === 'success' && record && (
          <ResultView
            record={record}
            onRegenerate={onRegenerate}
            onCopy={onCopy}
          />
        )}
      </div>
    </section>
  );
}
