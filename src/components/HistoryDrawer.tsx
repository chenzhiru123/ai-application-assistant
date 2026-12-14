import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  Copy,
  FolderInput,
  HardDrive,
  History,
  Trash2,
  X,
} from 'lucide-react';
import type { GenerationRecord } from '../types';
import { excerpt, formatDateTime } from '../lib/format';
import { HISTORY_LIMIT } from '../lib/storage';
import { ResultDocument } from './ResultDocument';

interface HistoryDrawerProps {
  open: boolean;
  history: GenerationRecord[];
  onClose: () => void;
  onClear: () => void;
  onLoad: (record: GenerationRecord) => void;
  onCopy: (record: GenerationRecord) => void;
}

export function HistoryDrawer({
  open,
  history,
  onClose,
  onClear,
  onLoad,
  onCopy,
}: HistoryDrawerProps) {
  const [detail, setDetail] = useState<GenerationRecord | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    setDetail(null);
    setConfirmClear(false);
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 80);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleClear = () => {
    onClear();
    setConfirmClear(false);
    setDetail(null);
  };

  return (
    <div className="drawer-root">
      <div
        className="drawer-overlay"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-title"
        ref={panelRef}
      >
        <header className="drawer__head">
          <div>
            <span className="kicker">Generation history</span>
            <h2 id="history-title">{detail ? '历史详情' : '生成历史'}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="关闭历史记录"
            ref={closeButtonRef}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {detail ? (
          <>
            <div className="drawer__detail-toolbar">
              <button
                type="button"
                className="text-button"
                onClick={() => setDetail(null)}
              >
                <ArrowLeft size={15} aria-hidden="true" />
                返回列表
              </button>
              <span className="history-item__type">
                {detail.input.applicationType}
              </span>
            </div>
            <div className="drawer__body drawer__body--detail">
              <ResultDocument record={detail} variant="drawer" />
              <div className="drawer__detail-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    onLoad(detail);
                    onClose();
                  }}
                >
                  <FolderInput size={17} aria-hidden="true" />
                  载入工作区
                </button>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => onCopy(detail)}
                >
                  <Copy size={17} aria-hidden="true" />
                  复制全文
                </button>
              </div>
            </div>
            <footer className="drawer__foot">
              <HardDrive size={14} aria-hidden="true" />
              此记录仅保存在当前浏览器中。
            </footer>
          </>
        ) : (
          <>
            <div className="drawer__summary">
              <span>
                共 <strong>{history.length}</strong> 条记录
              </span>
              {history.length > 0 &&
                (confirmClear ? (
                  <span className="clear-confirm">
                    <span>确定全部清空？</span>
                    <button
                      type="button"
                      className="btn btn--danger btn--tiny"
                      onClick={handleClear}
                    >
                      确认清空
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost btn--tiny"
                      onClick={() => setConfirmClear(false)}
                    >
                      取消
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="text-button text-button--muted"
                    onClick={() => setConfirmClear(true)}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    清空记录
                  </button>
                ))}
            </div>

            <div className="drawer__body">
              {history.length === 0 ? (
                <div className="history-empty">
                  <span className="history-empty__icon" aria-hidden="true">
                    <History size={26} />
                  </span>
                  <h3>还没有历史记录</h3>
                  <p>
                    生成第一份申报材料后，它会自动保存在这里。刷新页面后仍然可以查看。
                  </p>
                </div>
              ) : (
                <div className="history-list">
                  {history.map((record) => (
                    <button
                      type="button"
                      className="history-item"
                      key={record.id}
                      onClick={() => setDetail(record)}
                    >
                      <span className="history-item__top">
                        <span className="history-item__type">
                          {record.input.applicationType}
                        </span>
                        <time dateTime={record.createdAt}>
                          <Clock3 size={13} aria-hidden="true" />
                          {formatDateTime(record.createdAt)}
                        </time>
                      </span>
                      <strong className="history-item__title">
                        {record.input.companyName}
                      </strong>
                      <span className="history-item__sub">
                        {record.result.title}
                      </span>
                      <span className="history-item__excerpt">
                        {excerpt(record.result.sections[0]?.summary ?? '')}
                      </span>
                      <span className="history-item__link">
                        查看详情
                        <ArrowUpRight size={15} aria-hidden="true" />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <footer className="drawer__foot">
              <HardDrive size={14} aria-hidden="true" />
              历史记录仅保存在当前浏览器（最多 {HISTORY_LIMIT} 条），清除浏览器数据后将无法恢复。
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
