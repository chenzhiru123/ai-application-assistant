export const FIELD_LIMITS = {
  companyName: { min: 2, max: 80, label: '企业名称' },
  industry: { min: 2, max: 40, label: '行业' },
  applicationType: { min: 2, max: 50, label: '申报类型' },
  advantages: { min: 10, max: 2000, label: '核心优势 / 项目描述' },
  supplement: { min: 0, max: 800, label: '补充信息' },
};

function cleanText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim();
}

/**
 * Validate and normalise the generation request.
 * Returns { ok, data, fieldErrors }.
 */
export function validateInput(body) {
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const data = {};
  const fieldErrors = {};

  for (const [field, limits] of Object.entries(FIELD_LIMITS)) {
    const value = cleanText(source[field]);
    data[field] = value;

    if (value.length < limits.min) {
      fieldErrors[field] =
        limits.min === 0
          ? undefined
          : `${limits.label}至少需要 ${limits.min} 个字`;
    } else if (value.length > limits.max) {
      fieldErrors[field] = `${limits.label}不能超过 ${limits.max} 个字`;
    }
    if (fieldErrors[field] === undefined) delete fieldErrors[field];
  }

  return {
    ok: Object.keys(fieldErrors).length === 0,
    data,
    fieldErrors,
  };
}
