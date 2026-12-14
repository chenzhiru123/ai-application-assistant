import type { ApplicationInput, FormErrors } from '../types';

export const FIELD_LIMITS: Record<
  keyof ApplicationInput,
  { min: number; max: number; label: string }
> = {
  companyName: { min: 2, max: 80, label: '企业名称' },
  industry: { min: 2, max: 40, label: '行业' },
  applicationType: { min: 2, max: 50, label: '申报类型' },
  advantages: { min: 10, max: 2000, label: '核心优势 / 项目描述' },
  supplement: { min: 0, max: 800, label: '补充信息' },
};

export const EMPTY_FORM: ApplicationInput = {
  companyName: '',
  industry: '',
  applicationType: '',
  advantages: '',
  supplement: '',
};

export const EXAMPLE_FORM: ApplicationInput = {
  companyName: '示例智能装备（苏州）有限公司',
  industry: '高端装备制造 / 工业机器视觉',
  applicationType: '专精特新中小企业',
  advantages:
    '公司专注工业质检场景的机器视觉检测装备，自研多光谱成像与缺陷识别算法，可在高速产线上完成微米级表面缺陷检测。核心产品已应用于新能源电池、精密五金等行业，帮助客户降低漏检率并缩短换型时间。团队核心成员来自自动化与计算机视觉领域，已形成从光学方案、算法到整机集成的交付能力。希望申报专精特新中小企业，进一步扩大研发投入与行业复制。\n\n（以上为演示示例，请替换为真实企业信息。）',
  supplement:
    '成立 6 年，研发人员占比约 35%，拥有发明专利 6 项、软件著作权 12 项；近两年营收保持增长，具体数据待财务确认。',
};

export function validateForm(values: ApplicationInput): FormErrors {
  const errors: FormErrors = {};
  for (const [field, limits] of Object.entries(FIELD_LIMITS) as [
    keyof ApplicationInput,
    (typeof FIELD_LIMITS)[keyof ApplicationInput],
  ][]) {
    const value = values[field].trim();
    if (limits.min > 0 && value.length < limits.min) {
      errors[field] = `${limits.label}至少需要 ${limits.min} 个字`;
    } else if (value.length > limits.max) {
      errors[field] = `${limits.label}不能超过 ${limits.max} 个字`;
    }
  }
  return errors;
}
