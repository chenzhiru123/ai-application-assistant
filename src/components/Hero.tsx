import { CheckCircle2, Sparkles } from 'lucide-react';

const REVIEW_ITEMS = [
  { index: '01', title: '为什么这个项目值得支持？', detail: '产业价值与申报逻辑' },
  { index: '02', title: '技术是否真实且难以替代？', detail: '创新点与证据链' },
  { index: '03', title: '商业化路径能否走通？', detail: '客户、模式与增长' },
  { index: '04', title: '团队是否撑得起这件事？', detail: '角色、投入与匹配度' },
];

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <span className="eyebrow">
          <Sparkles size={14} aria-hidden="true" />
          AI 申报工作台
        </span>
        <h1 id="hero-title">
          把企业的硬实力，
          <br />
          写成评审看得懂的<span className="hero__accent">申报语言</span>。
        </h1>
        <p className="hero__lead">
          填写企业信息与核心优势，AI 申报顾问会按评审逻辑，生成包含项目背景、技术优势、商业化、团队情况与申报建议的结构化提纲。
        </p>
        <ul className="hero__proof" aria-label="产品特点">
          <li>
            <CheckCircle2 size={15} aria-hidden="true" />
            5 大评审模块
          </li>
          <li>
            <CheckCircle2 size={15} aria-hidden="true" />
            真实大模型生成
          </li>
          <li>
            <CheckCircle2 size={15} aria-hidden="true" />
            历史记录本机留存
          </li>
        </ul>
      </div>

      <aside className="hero__aside" aria-label="评审关注点">
        <div className="review-card">
          <div className="review-card__top">
            <span>评审视角</span>
            <span className="review-card__stamp">REVIEWER&apos;S LENS</span>
          </div>
          <h2>一份材料，先回答这四件事</h2>
          <ol className="review-list">
            {REVIEW_ITEMS.map((item) => (
              <li key={item.index}>
                <span className="review-list__index">{item.index}</span>
                <div>
                  <strong>{item.title}</strong>
                  <span>{item.detail}</span>
                </div>
              </li>
            ))}
          </ol>
          <p className="review-card__foot">先讲清逻辑，再展开细节。</p>
        </div>
      </aside>
    </section>
  );
}
