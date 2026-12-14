import { FileCheck2, History, Plus } from 'lucide-react';

interface HeaderProps {
  historyCount: number;
  onOpenHistory: () => void;
  onNewApplication: () => void;
}

export function Header({
  historyCount,
  onOpenHistory,
  onNewApplication,
}: HeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <button
          type="button"
          className="brand"
          onClick={onNewApplication}
          aria-label="企申 AI，开始新的申报"
        >
          <span className="brand__mark" aria-hidden="true">
            <FileCheck2 size={21} strokeWidth={2.2} />
          </span>
          <span className="brand__text">
            <strong>企申 AI</strong>
            <small>申报材料助手</small>
          </span>
        </button>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn--ghost header-new"
            onClick={onNewApplication}
            aria-label="新建申报"
          >
            <Plus size={17} aria-hidden="true" />
            <span>新建申报</span>
          </button>
          <button
            type="button"
            className="btn btn--outline history-trigger"
            onClick={onOpenHistory}
            aria-label={`打开生成历史，共 ${historyCount} 条`}
          >
            <History size={17} aria-hidden="true" />
            <span>历史记录</span>
            <span className="count-pill">{historyCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
