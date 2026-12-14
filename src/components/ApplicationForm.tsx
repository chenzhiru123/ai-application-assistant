import type { FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  Clock3,
  Factory,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import type {
  ApplicationInput,
  FormErrors,
} from '../types';
import { FIELD_LIMITS } from '../lib/validation';

const INDUSTRY_OPTIONS = [
  '高端装备制造',
  '新能源',
  '新材料',
  '生物医药',
  '人工智能',
  '软件与信息服务',
  '集成电路',
  '节能环保',
  '现代农业',
  '现代服务业',
];

const APPLICATION_TYPE_OPTIONS = [
  '专精特新中小企业',
  '专精特新“小巨人”企业',
  '高新技术企业',
  '科技型中小企业',
  '高层次人才项目',
  '制造业单项冠军',
  '企业技术中心',
];

const QUICK_TYPES = [
  '专精特新中小企业',
  '高新技术企业',
  '高层次人才项目',
];

interface ApplicationFormProps {
  values: ApplicationInput;
  errors: FormErrors;
  loading: boolean;
  onChange: (field: keyof ApplicationInput, value: string) => void;
  onSubmit: () => void;
  onUseExample: () => void;
  onQuickType: (value: string) => void;
}

export function ApplicationForm({
  values,
  errors,
  loading,
  onChange,
  onSubmit,
  onUseExample,
  onQuickType,
}: ApplicationFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form
      className="form-card card"
      onSubmit={handleSubmit}
      noValidate
      aria-label="申报材料生成表单"
    >
      <div className="card__bar">
        <div className="step-heading">
          <span className="step-number">01</span>
          <div>
            <span className="kicker">填写企业信息</span>
            <h2>先让 AI 认识你的企业</h2>
          </div>
        </div>
        <button
          type="button"
          className="btn btn--soft btn--small"
          onClick={onUseExample}
          disabled={loading}
        >
          <WandSparkles size={15} aria-hidden="true" />
          填入示例
        </button>
      </div>

      <p className="form-card__intro">
        不需要提前整理成文。把企业做什么、优势在哪里讲清楚，剩下的交给 AI 去组织。
      </p>

      <div className="form-fields">
        <div className={`field ${errors.companyName ? 'field--error' : ''}`}>
          <div className="field__top">
            <label htmlFor="companyName">
              企业名称 <span className="req">*</span>
            </label>
            <span className="field__hint">申报主体全称</span>
          </div>
          <div className="field__control">
            <Building2 size={17} className="field__icon" aria-hidden="true" />
            <input
              id="companyName"
              name="companyName"
              type="text"
              autoComplete="organization"
              placeholder="例如：苏州某某智能装备有限公司"
              value={values.companyName}
              onChange={(event) => onChange('companyName', event.target.value)}
              disabled={loading}
              required
              aria-required="true"
              aria-invalid={Boolean(errors.companyName)}
              aria-describedby={
                errors.companyName ? 'companyName-error' : undefined
              }
              maxLength={FIELD_LIMITS.companyName.max}
            />
          </div>
          {errors.companyName && (
            <p className="field__error" id="companyName-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {errors.companyName}
            </p>
          )}
        </div>

        <div className="field-grid">
          <div className={`field ${errors.industry ? 'field--error' : ''}`}>
            <div className="field__top">
              <label htmlFor="industry">
                行业 <span className="req">*</span>
              </label>
            </div>
            <div className="field__control">
              <Factory size={17} className="field__icon" aria-hidden="true" />
              <input
                id="industry"
                name="industry"
                type="text"
                list="industry-options"
                placeholder="例如：高端装备制造"
                value={values.industry}
                onChange={(event) => onChange('industry', event.target.value)}
                disabled={loading}
                required
                aria-required="true"
                aria-invalid={Boolean(errors.industry)}
                aria-describedby={errors.industry ? 'industry-error' : undefined}
                maxLength={FIELD_LIMITS.industry.max}
              />
              <datalist id="industry-options">
                {INDUSTRY_OPTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
            {errors.industry && (
              <p className="field__error" id="industry-error" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                {errors.industry}
              </p>
            )}
          </div>

          <div
            className={`field ${errors.applicationType ? 'field--error' : ''}`}
          >
            <div className="field__top">
              <label htmlFor="applicationType">
                申报类型 <span className="req">*</span>
              </label>
            </div>
            <div className="field__control">
              <Award size={17} className="field__icon" aria-hidden="true" />
              <input
                id="applicationType"
                name="applicationType"
                type="text"
                list="application-type-options"
                placeholder="例如：专精特新中小企业"
                value={values.applicationType}
                onChange={(event) =>
                  onChange('applicationType', event.target.value)
                }
                disabled={loading}
                required
                aria-required="true"
                aria-invalid={Boolean(errors.applicationType)}
                aria-describedby={
                  errors.applicationType ? 'applicationType-error' : undefined
                }
                maxLength={FIELD_LIMITS.applicationType.max}
              />
              <datalist id="application-type-options">
                {APPLICATION_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </div>
            {errors.applicationType && (
              <p
                className="field__error"
                id="applicationType-error"
                role="alert"
              >
                <AlertCircle size={14} aria-hidden="true" />
                {errors.applicationType}
              </p>
            )}
            <div className="quick-picks" aria-label="常见申报类型">
              <span className="quick-picks__label">常见类型</span>
              {QUICK_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`quick-pick ${
                    values.applicationType === type ? 'quick-pick--active' : ''
                  }`}
                  onClick={() => onQuickType(type)}
                  disabled={loading}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={`field ${errors.advantages ? 'field--error' : ''}`}>
          <div className="field__top">
            <label htmlFor="advantages">
              核心优势 / 项目描述 <span className="req">*</span>
            </label>
            <span className="field__hint">
              {values.advantages.length} / {FIELD_LIMITS.advantages.max}
            </span>
          </div>
          <div className="field__control field__control--textarea">
            <textarea
              id="advantages"
              name="advantages"
              rows={7}
              placeholder="可以这样写：我们做什么产品、解决什么痛点、技术或模式哪里不同、已经有哪些客户或数据验证，以及这次为什么值得申报。"
              value={values.advantages}
              onChange={(event) => onChange('advantages', event.target.value)}
              disabled={loading}
              required
              aria-required="true"
              aria-invalid={Boolean(errors.advantages)}
              aria-describedby={
                errors.advantages ? 'advantages-error' : 'advantages-hint'
              }
              maxLength={FIELD_LIMITS.advantages.max}
            />
          </div>
          <p className="field__hintline" id="advantages-hint">
            写得越具体，生成的论点越贴近企业真实情况；缺少的数据我们会用
            “【待补充】”标出，不会替你编造。
          </p>
          {errors.advantages && (
            <p className="field__error" id="advantages-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {errors.advantages}
            </p>
          )}
        </div>

        <div className={`field ${errors.supplement ? 'field--error' : ''}`}>
          <div className="field__top">
            <label htmlFor="supplement">
              补充信息 <span className="optional">选填</span>
            </label>
            <span className="field__hint">
              {values.supplement.length} / {FIELD_LIMITS.supplement.max}
            </span>
          </div>
          <div className="field__control field__control--textarea">
            <textarea
              id="supplement"
              name="supplement"
              rows={3}
              placeholder="成立年限、研发投入、知识产权、营收规模、重点客户、已获资质……"
              value={values.supplement}
              onChange={(event) => onChange('supplement', event.target.value)}
              disabled={loading}
              aria-invalid={Boolean(errors.supplement)}
              aria-describedby={
                errors.supplement ? 'supplement-error' : undefined
              }
              maxLength={FIELD_LIMITS.supplement.max}
            />
          </div>
          {errors.supplement && (
            <p className="field__error" id="supplement-error" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              {errors.supplement}
            </p>
          )}
        </div>
      </div>

      <button
        type="submit"
        className="btn btn--primary btn--generate"
        disabled={loading}
      >
        {loading ? (
          <>
            <LoaderCircle className="spin" size={19} aria-hidden="true" />
            <span>正在生成申报材料</span>
          </>
        ) : (
          <>
            <Sparkles size={18} aria-hidden="true" />
            <span>生成申报材料</span>
            <ArrowRight size={18} aria-hidden="true" />
          </>
        )}
      </button>

      <div className="form-card__meta">
        <span>
          <Clock3 size={14} aria-hidden="true" />
          通常需要 20–60 秒，请保持页面打开
        </span>
        <span>
          <ShieldCheck size={14} aria-hidden="true" />
          不在服务端留存填写内容
        </span>
      </div>
    </form>
  );
}
