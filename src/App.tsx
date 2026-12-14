import { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, FileCheck2 } from 'lucide-react';
import { ApplicationForm } from './components/ApplicationForm';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HistoryDrawer } from './components/HistoryDrawer';
import { ResultPanel } from './components/ResultPanel';
import { Toast, type ToastMessage } from './components/Toast';
import { ApiError, requestGeneration } from './lib/api';
import { buildMarkdown, copyText } from './lib/format';
import {
  HISTORY_LIMIT,
  loadHistory,
  saveHistory,
} from './lib/storage';
import {
  EMPTY_FORM,
  EXAMPLE_FORM,
  validateForm,
} from './lib/validation';
import type {
  ApplicationInput,
  FormErrors,
  GenerationPhase,
  GenerationRecord,
} from './types';

const REPO_URL = 'https://github.com/chenzhiru123/ai-application-assistant';

function scrollToOutput() {
  requestAnimationFrame(() => {
    document
      .getElementById('output')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

export default function App() {
  const [history, setHistory] = useState<GenerationRecord[]>(() =>
    loadHistory(),
  );
  const [form, setForm] = useState<ApplicationInput>(
    () => history[0]?.input ?? EMPTY_FORM,
  );
  const [record, setRecord] = useState<GenerationRecord | null>(
    () => history[0] ?? null,
  );
  const [phase, setPhase] = useState<GenerationPhase>(() =>
    history[0] ? 'success' : 'idle',
  );
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const toastIdRef = useRef(0);

  const showToast = useCallback(
    (message: string, tone: ToastMessage['tone'] = 'success') => {
      toastIdRef.current += 1;
      setToast({ id: toastIdRef.current, message, tone });
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    const saved = saveHistory(history);
    if (!saved) {
      showToast(
        '历史记录保存失败，可能是浏览器存储空间不足或处于隐私模式。',
        'error',
      );
    }
  }, [history, showToast]);

  useEffect(() => {
    return () => controllerRef.current?.abort();
  }, []);

  const handleChange = (field: keyof ApplicationInput, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleQuickType = (value: string) => {
    handleChange('applicationType', value);
  };

  const handleSubmit = async () => {
    if (controllerRef.current) return;

    const input: ApplicationInput = {
      companyName: form.companyName.trim(),
      industry: form.industry.trim(),
      applicationType: form.applicationType.trim(),
      advantages: form.advantages.trim(),
      supplement: form.supplement.trim(),
    };

    const nextErrors = validateForm(input);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast('请先补全标有 * 的必填项。', 'error');
      const firstInvalid = Object.keys(nextErrors)[0];
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    const controller = new AbortController();
    controllerRef.current = controller;
    setPhase('loading');
    setError(null);

    if (window.matchMedia('(max-width: 1023px)').matches) {
      scrollToOutput();
    }

    try {
      const generation = await requestGeneration(input, {
        signal: controller.signal,
      });
      if (controllerRef.current !== controller) return;
      controllerRef.current = null;

      setRecord(generation);
      setPhase('success');
      setForm(input);
      setHistory((current) =>
        [
          generation,
          ...current.filter((item) => item.id !== generation.id),
        ].slice(0, HISTORY_LIMIT),
      );
      showToast('申报材料已生成，并保存到历史记录。');

      if (window.matchMedia('(max-width: 1023px)').matches) {
        scrollToOutput();
      }
    } catch (caught) {
      if (controllerRef.current !== controller) return;
      controllerRef.current = null;

      if (caught instanceof ApiError) {
        if (caught.code === 'ABORTED') return;
        if (caught.fieldErrors) setErrors(caught.fieldErrors);
        setError(caught.message);
      } else {
        setError('生成过程中出现了一点问题，请稍后重试。');
      }
      setPhase('error');
    }
  };

  const focusForm = () => {
    window.setTimeout(() => {
      document.getElementById('companyName')?.focus();
    }, 260);
  };

  const handleNewApplication = useCallback(() => {
    const hadRequest = Boolean(controllerRef.current);
    controllerRef.current?.abort();
    controllerRef.current = null;

    setForm(EMPTY_FORM);
    setRecord(null);
    setPhase('idle');
    setError(null);
    setErrors({});
    setHistoryOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    focusForm();
    if (hadRequest) {
      showToast('已停止当前生成，开始新的申报。', 'info');
    }
  }, [showToast]);

  const handleUseExample = () => {
    if (controllerRef.current) return;
    setForm(EXAMPLE_FORM);
    setRecord(null);
    setPhase('idle');
    setError(null);
    setErrors({});
    showToast('已填入演示示例，点击「生成申报材料」即可体验。', 'info');
  };

  const openHistory = useCallback(() => setHistoryOpen(true), []);
  const closeHistory = useCallback(() => setHistoryOpen(false), []);

  const handleClearHistory = () => {
    setHistory([]);
    showToast('历史记录已清空。', 'info');
  };

  const handleLoadRecord = (item: GenerationRecord) => {
    controllerRef.current?.abort();
    controllerRef.current = null;

    setForm(item.input);
    setRecord(item);
    setPhase('success');
    setError(null);
    setErrors({});
    showToast('已载入这条历史记录。', 'info');
    scrollToOutput();
  };

  const handleCopy = useCallback(
    async (item: GenerationRecord) => {
      try {
        await copyText(buildMarkdown(item));
        showToast('已复制全文。');
      } catch {
        showToast('复制失败，请手动选择文本后复制。', 'error');
      }
    },
    [showToast],
  );

  return (
    <div className="app">
      <Header
        historyCount={history.length}
        onOpenHistory={openHistory}
        onNewApplication={handleNewApplication}
      />

      <main className="page">
        <Hero />

        <div
          className={`workspace ${
            phase === 'success' ? 'workspace--result' : ''
          }`}
          id="workspace"
        >
          <ApplicationForm
            values={form}
            errors={errors}
            loading={phase === 'loading'}
            onChange={handleChange}
            onSubmit={handleSubmit}
            onUseExample={handleUseExample}
            onQuickType={handleQuickType}
          />
          <ResultPanel
            phase={phase}
            record={record}
            error={error}
            onRetry={handleSubmit}
            onRegenerate={handleSubmit}
            onCopy={handleCopy}
          />
        </div>

        <footer className="site-footer">
          <div className="site-footer__brand">
            <span className="site-footer__mark" aria-hidden="true">
              <FileCheck2 size={16} />
            </span>
            <span>
              <strong>企申 AI</strong>
              <small>让申报准备更有章法</small>
            </span>
          </div>
          <p>
            生成内容仅供申报准备参考，不构成申报承诺。请以企业真实数据、佐证材料和官方最新申报要求为准。
          </p>
          <a
            className="site-footer__link"
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
          >
            <Code2 size={15} aria-hidden="true" />
            开源代码
          </a>
        </footer>
      </main>

      <HistoryDrawer
        open={historyOpen}
        history={history}
        onClose={closeHistory}
        onClear={handleClearHistory}
        onLoad={handleLoadRecord}
        onCopy={handleCopy}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
