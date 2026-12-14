import type { GenerationRecord } from '../types';

const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const fullDateFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return dateTimeFormatter.format(date).replace(/\//g, '.');
}

export function formatFullDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return fullDateFormatter.format(date).replace(/\//g, '.');
}

export function excerpt(text: string, max = 78): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

export function buildMarkdown(record: GenerationRecord): string {
  const { result, input } = record;
  const lines: string[] = [];

  lines.push(`# ${result.title}`);
  lines.push('');
  if (result.positioning) {
    lines.push(`> ${result.positioning}`);
    lines.push('');
  }
  lines.push(
    `- 企业：${input.companyName}`,
    `- 行业：${input.industry}`,
    `- 申报类型：${input.applicationType}`,
    `- 生成时间：${formatFullDate(record.createdAt)}`,
    '',
  );

  result.sections.forEach((section, index) => {
    lines.push(`## ${index + 1}. ${section.heading}`);
    lines.push('');
    if (section.summary) {
      lines.push(section.summary);
      lines.push('');
    }
    for (const point of section.points) {
      lines.push(`- ${point}`);
    }
    lines.push('');
  });

  if (result.keywords.length > 0) {
    lines.push('## 关键词');
    lines.push('');
    lines.push(result.keywords.join(' · '));
    lines.push('');
  }

  if (result.nextSteps.length > 0) {
    lines.push('## 下一步行动');
    lines.push('');
    result.nextSteps.forEach((step, index) => {
      lines.push(`${index + 1}. **${step.label}**：${step.detail}`);
    });
    lines.push('');
  }

  lines.push('---');
  lines.push('由企申 AI 生成，仅供申报准备参考，请以企业真实资料和官方申报要求为准。');

  return lines.join('\n');
}

export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!copied) throw new Error('复制失败');
}
