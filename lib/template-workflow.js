/**
 * @typedef {import("./types").DesignTemplateSummary} DesignTemplateSummary
 */

/**
 * @param {DesignTemplateSummary[]} templates
 * @param {string | null | undefined} productId
 * @returns {DesignTemplateSummary[]}
 */
function templatesForProduct(templates, productId) {
  if (!productId) return [];
  return templates.filter(
    (template) =>
      template.productId === productId &&
      (template.status === undefined || template.status === "published")
  );
}

/**
 * @template T
 * @param {(path: string, options: { method: "POST"; body: { name: string } }) => Promise<T>} apiRequest
 * @param {string} templateId
 * @param {string} name
 * @returns {Promise<T>}
 */
function createDesignFromTemplate(apiRequest, templateId, name) {
  return apiRequest(`/templates/${encodeURIComponent(templateId)}/designs`, {
    method: "POST",
    body: { name },
  });
}

/**
 * @param {{ productId: string; name: string }} input
 * @returns {string}
 */
function newTemplateStudioUrl(input) {
  const query = new URLSearchParams({
    templateMode: "true",
    productId: input.productId,
    templateName: input.name,
  });
  return `/design-studio?${query.toString()}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function editTemplateStudioUrl(templateId) {
  const query = new URLSearchParams({
    templateMode: "true",
    templateId,
  });
  return `/design-studio?${query.toString()}`;
}

module.exports = {
  templatesForProduct,
  createDesignFromTemplate,
  newTemplateStudioUrl,
  editTemplateStudioUrl,
};
