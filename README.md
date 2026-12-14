# 企申 AI · 申报材料助手

> 把企业的硬实力，写成评审看得懂的申报语言。

面向**中小企业老板 / 项目申报负责人**的 AI 申报材料助手 MVP。填写企业信息、行业、申报类型和核心优势，系统调用真实大模型，生成包含**项目背景、核心技术与优势、市场与商业化、团队情况、申报建议**五大模块的结构化申报提纲，并附上关键词和下一步行动清单。

**在线体验：** [https://qishen-ai.onrender.com](https://qishen-ai.onrender.com)  
**GitHub 仓库：** [chenzhiru123/ai-application-assistant](https://github.com/chenzhiru123/ai-application-assistant)  
（Render 免费实例在长时间无访问后会休眠，首次打开可能需要等待约 30–60 秒唤醒。）

![企申 AI 工作台](docs/screenshot-home.png)

## 项目说明

### 背景与目标用户

公司原本做高层次人才项目申报和企业服务，希望把“读企业信息 → 判断申报匹配度 → 整理材料提纲 → 给出补齐建议”的顾问经验产品化。

核心用户：

- 没有专职申报团队的中小企业老板
- 需要快速产出初稿的项目申报负责人
- 需要为客户做前期诊断的咨询顾问

MVP 的目标不是替代最终申报书，而是把最容易卡住的第一步做扎实：**用 3 分钟形成一份有结构、有论点、有证据清单的申报初稿**。

### 核心场景

1. 用户填写企业名称、行业、申报类型、核心优势 / 项目描述，可选补充成立年限、研发投入、知识产权、营收、客户等信息。
2. 系统将信息组装成申报顾问提示词，调用大模型生成结构化结果。
3. 用户查看五大模块的论点与建议；缺失的关键数据会以 `【待补充：……】` 标出，不会编造具体数字。
4. 生成结果自动进入当前浏览器的历史记录，刷新后仍可查看、复制、载入工作区或重新生成。

### 功能清单

- **申报表单**：企业名称、行业、申报类型、核心优势 / 项目描述（必填），补充信息（选填）；带字数统计、字段级校验、常见申报类型快捷选择。
- **真实大模型生成**：服务端调用 DeepSeek Chat API（OpenAI 兼容接口），使用 JSON 模式输出。
- **结构化结果**：标题、一句话定位、5 个固定章节（每章包含摘要和 3–4 条要点）、关键词、3 条下一步行动。
- **完整状态反馈**：加载状态（阶段进度 + 骨架屏）、失败提示、重新生成；表单内容在失败后仍保留。
- **历史记录**：自动保存最近 30 条；刷新后恢复最近一次结果；支持历史详情、载入工作区、清空历史。
- **细节体验**：填入演示示例、复制 Markdown 全文、移动端适配、键盘焦点管理、`prefers-reduced-motion` 支持。
- **事实纪律**：提示词明确禁止虚构营收、专利、客户、团队学历、政策文号等；缺少数据时输出 `【待补充：……】`，并在界面中高亮。

### 界面预览

| 生成结果 | 历史记录详情 |
| --- | --- |
| ![生成结果](docs/screenshot-result.png) | ![历史记录](docs/screenshot-history.png) |

![移动端](docs/screenshot-mobile.png)

## 技术栈

| 层级 | 技术 |
| --- | --- |
| 前端 | React 19、TypeScript、Vite 8、Lucide 图标、原生 CSS |
| 后端 | Node.js、Express 5、原生 `fetch` |
| 大模型 | DeepSeek Chat API（OpenAI 兼容，JSON 模式）；Pollinations 作为免密钥备用通道 |
| 数据 | 浏览器 `localStorage`（历史记录与最近一次结果） |
| 校验 | 服务端与前端双重校验；服务端对模型输出做结构校验和修复重试 |
| 测试 | Node.js 内置 `node:test`（24 个单元 / 接口测试） |
| 部署 | Render（`render.yaml`），GitHub 公开仓库 |

## 架构

```text
┌──────────────────────────────────────────┐
│ 浏览器（React 19 SPA）                    │
│ 表单 / 加载 / 结果 / 历史抽屉              │
│ 历史记录：localStorage（最多 30 条）        │
└──────────────────┬───────────────────────┘
                   │ POST /api/generate
┌──────────────────▼───────────────────────┐
│ Express API（Node.js）                    │
│ 输入校验 → 限流 → 构造提示词               │
│ 调用 DeepSeek → JSON 提取 → 结构校验       │
│ 格式不合格时重试一次；主通道失败可回退       │
└──────────────────┬───────────────────────┘
                   │
        DeepSeek Chat API
        （备用：Pollinations 免密钥接口）
```

### 后端处理流程

1. **输入校验**：字段长度限制、必填检查、请求体大小限制（24 KB）。
2. **限流**：默认每个 IP 每 10 分钟最多 10 次生成；使用内存计数，服务重启后重置。
3. **提示词**：角色设定为资深申报顾问；规定五段结构、字段长度和事实纪律。
4. **模型调用**：`temperature: 0.45`，`response_format: json_object`，单次超时默认 55 秒。
5. **输出校验**：去除 Markdown 代码围栏，提取 JSON，校验五个章节是否齐全；不合格时带上错误提示重试一次。
6. **回退策略**：DeepSeek 失败时，默认尝试 Pollinations 公共接口（设置 `LLM_FALLBACK=off` 可关闭）。
7. **返回给前端**：`id`、生成时间、提供方、模型、输入快照和结构化结果。服务端不保存用户填写内容。

## 快速开始

### 环境要求

- Node.js **20.19+**（开发时使用 Node 24）
- npm 10+
- 一个 DeepSeek API Key（推荐；要稳定运行请务必配置）

### 本地运行

```bash
git clone https://github.com/chenzhiru123/ai-application-assistant.git
cd ai-application-assistant
npm install

# 配置环境变量（Windows PowerShell 可用 Copy-Item .env.example .env）
cp .env.example .env
# 编辑 .env，至少填写 DEEPSEEK_API_KEY
```

启动开发环境：

```bash
npm run dev
```

- 前端：http://localhost:5173
- API：http://localhost:8787
- Vite 已将 `/api` 代理到本地 Express 服务。

生产模式：

```bash
npm run build
npm start
# http://localhost:8787
```

> 没有 DeepSeek Key 时，保持 `LLM_FALLBACK=on` 会尝试 Pollinations 的公共接口作为兜底。该接口有免费频率和容量限制，实测可能返回 `402 FREE_LIMIT` 或 `503 SERVICE_UNAVAILABLE`，因此只适合临时体验，不能替代自有 Key。若需要稳定运行，请配置 `DEEPSEEK_API_KEY`，或把 `server/llm.mjs` 中的提供方替换为其他 OpenAI 兼容服务。

### 环境变量

复制 `.env.example` 后按需修改；所有变量均只在服务端读取。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DEEPSEEK_API_KEY` | 空 | DeepSeek API Key。配置后优先使用 DeepSeek。 |
| `LLM_MODEL` | `deepseek-chat` | DeepSeek 模型名。 |
| `LLM_PROVIDER` | 自动 | 强制只使用 `deepseek` 或 `pollinations`；留空自动选择。 |
| `LLM_FALLBACK` | `on` | 主通道失败时是否回退 Pollinations；设为 `off` 关闭。 |
| `POLLINATIONS_MODEL` | `openai` | Pollinations 模型别名。 |
| `LLM_TIMEOUT_MS` | `55000` | 单次模型请求超时（毫秒）。 |
| `PORT` | `8787` | 服务端口；Render 会自动注入。 |
| `RATE_LIMIT_MAX` | `10` | 每 IP 每个时间窗口最多生成次数。 |
| `RATE_LIMIT_WINDOW_MS` | `600000` | 限流窗口（毫秒）。 |

> 如企业信息较敏感，请设置 `LLM_FALLBACK=off`，避免 DeepSeek 不可用时把内容发送给 Pollinations 公共接口；也可以设置 `LLM_PROVIDER=deepseek` 彻底禁用备用通道。

## 测试与构建

```bash
npm test      # 24 个后端单元 / 接口测试
npm run build # TypeScript 类型检查 + Vite 生产构建
```

测试覆盖：

- 输入校验与边界值
- JSON 提取（代码围栏、前后说明文字、非法输出）
- 五段结构的规范化与缺失章节检测
- 提供方选择、格式失败重试、主备切换
- API 路由：健康检查、成功生成、字段错误、模型失败、限流、非法 JSON、404

另外使用浏览器端到端验证过：表单校验、真实 DeepSeek 生成、加载状态、失败重试、刷新后恢复、历史列表与详情、载入工作区、复制全文、重新生成、移动端布局。

## API 说明

### `POST /api/generate`

请求：

```json
{
  "companyName": "示例智能装备（苏州）有限公司",
  "industry": "高端装备制造 / 工业机器视觉",
  "applicationType": "专精特新中小企业",
  "advantages": "公司专注工业质检场景的机器视觉检测装备，自研多光谱成像与缺陷识别算法……",
  "supplement": "成立 6 年，研发人员占比约 35%，拥有发明专利 6 项……"
}
```

成功响应（200）：

```json
{
  "data": {
    "id": "6ea7ea2f-4309-4365-87cb-47ca9a224c9c",
    "createdAt": "2026-12-14T20:05:29.263Z",
    "provider": "DeepSeek",
    "model": "deepseek-flash",
    "input": {
      "companyName": "示例智能装备（苏州）有限公司",
      "industry": "高端装备制造 / 工业机器视觉",
      "applicationType": "专精特新中小企业",
      "advantages": "……",
      "supplement": "……"
    },
    "result": {
      "title": "示例智能装备工业视觉检测专精特新申报提纲",
      "positioning": "面向新能源电池与精密五金高速产线的微米级表面缺陷视觉检测装备供应商……",
      "sections": [
        {
          "key": "background",
          "heading": "项目背景",
          "summary": "……",
          "points": ["产业需求侧：……", "企业位置：……", "为什么是现在：……"]
        }
      ],
      "keywords": ["工业机器视觉", "表面缺陷检测", "多光谱成像"],
      "nextSteps": [
        { "label": "锁定财务口径", "detail": "与财务确认近两年营收、增长率、研发费用占比……" }
      ]
    }
  }
}
```

> 为了可读性，上面的 `sections` 只展示了一项；实际会按顺序返回全部五项：`background`、`technology`、`market`、`team`、`suggestions`。

失败响应：

```json
{
  "error": {
    "code": "LLM_UNAVAILABLE",
    "message": "申报顾问暂时繁忙，请稍后重试。",
    "retryable": true,
    "requestId": "52b4e3a0-f3c6-407e-ada3-ba75c36f3ea2"
  }
}
```

常见错误码：`INVALID_INPUT`（400，带 `fieldErrors`）、`INVALID_JSON`（400）、`RATE_LIMITED`（429，带 `Retry-After`）、`LLM_UNAVAILABLE`（502）、`LLM_NOT_CONFIGURED`（503）。

### `GET /api/health`

```json
{
  "ok": true,
  "service": "qishen-ai",
  "provider": "deepseek",
  "fallback": true,
  "time": "2026-12-14T20:05:20.038Z"
}
```

## 部署到 Render

仓库已包含 [`render.yaml`](render.yaml)，可以直接用 Render Blueprint 或手动创建 Web Service：

1. 在 Render 新建 Web Service，连接本仓库，分支选择 `main`。
2. 构建命令：`npm ci && npm run build`；启动命令：`npm start`；健康检查路径：`/api/health`。
3. 在 Environment 中设置密钥 `DEEPSEEK_API_KEY`（不要提交到仓库），按需设置 `LLM_FALLBACK=on`、`NODE_VERSION=22`。
4. 部署完成后访问 `/api/health` 确认 `ok: true`。

也可以使用 Render 的部署链接：  
`https://render.com/deploy?repo=https://github.com/chenzhiru123/ai-application-assistant`

> Render 免费实例会在空闲后休眠，且磁盘是临时的；本项目的生成历史保存在浏览器 `localStorage`，因此不受服务端重启影响。如果未来需要多设备同步，再接入数据库 / 登录体系。

## 项目结构

```text
.
├─ src/
│  ├─ components/
│  │  ├─ ApplicationForm.tsx     # 表单、校验提示、快捷申报类型
│  │  ├─ ResultPanel.tsx         # 加载 / 失败 / 结果三态
│  │  ├─ ResultDocument.tsx      # 结构化文档渲染
│  │  ├─ HistoryDrawer.tsx       # 历史列表与详情抽屉
│  │  ├─ Header.tsx / Hero.tsx / Toast.tsx
│  ├─ lib/
│  │  ├─ api.ts                  # POST /api/generate、超时与取消
│  │  ├─ validation.ts           # 前端校验与演示示例
│  │  ├─ storage.ts              # localStorage 历史记录
│  │  └─ format.ts               # 日期格式化、Markdown 导出、复制
│  ├─ App.tsx                    # 工作区状态、生成、历史、复制
│  ├─ types.ts
│  └─ styles.css                 # 设计系统与响应式样式
├─ server/
│  ├─ index.mjs                  # 启动入口
│  ├─ app.mjs                    # Express 应用工厂、路由、限流、静态托管
│  ├─ llm.mjs                    # 提供方选择、调用、重试与回退
│  ├─ prompt.mjs                 # 申报顾问提示词与五段结构定义
│  ├─ normalize.mjs              # JSON 提取、结构校验与规范化
│  ├─ validation.mjs             # 请求字段校验
│  └─ test/                      # node:test 测试
├─ docs/                         # README 截图
├─ public/favicon.svg
├─ render.yaml
├─ .env.example
└─ README.md
```

## 设计取舍与已知限制

- **历史记录放在浏览器本地**：MVP 不做账号体系，降低使用门槛，也避免在服务端收集企业敏感信息。代价是换设备 / 换浏览器看不到历史，清空浏览器数据会丢失，最多保存 30 条。
- **不做流式输出**：结构化 JSON 需要整体校验后再呈现，当前采用非流式请求，通常 20–60 秒；前端提供阶段提示和超时控制。
- **不把模型输出直接当最终申报书**：结果定位为“提纲 + 论点 + 证据清单”，并显式标注 `【待补充】`；界面和 README 均提示需以真实材料和官方要求为准。
- **不保存服务端日志中的表单内容**：服务端只记录提供方、耗时和错误码，不记录提示词、模型原文和用户输入。
- **公共演示限流**：默认每 IP 每 10 分钟 10 次，使用内存计数；若对外大规模开放，建议接入 Redis 限流、登录与配额。
- **Pollinations 备用通道**：无需密钥即可尝试，但有免费频率 / 容量限制，公共接口可能直接返回不可用；生产使用应配置自己的 DeepSeek Key，或替换为其他 OpenAI 兼容模型。
- **未包含**：文件上传、DOCX/PDF 导出、多模板评分、团队协作、支付、登录。可作为后续迭代方向。

## 后续可以做什么

1. 账号与团队空间，历史记录同步到数据库。
2. 申报类型模板库：按地区 / 批次 / 评分表动态调整提示词和检查清单。
3. 流式生成与引用溯源：边生成边展示，并标出每条论点的依据。
4. 导出 DOCX / PDF，生成“待补充证据清单”和客户交付版报告。
5. 企业知识库：上传财报、专利、合同、检测报告后自动抽取事实，减少占位符。

---

如果这个 MVP 对你有帮助，欢迎 Star 支持一下。线上地址：[qishen-ai.onrender.com](https://qishen-ai.onrender.com)
