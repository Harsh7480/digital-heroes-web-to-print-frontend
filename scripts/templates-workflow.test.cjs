const assert = require("node:assert/strict");
const test = require("node:test");
const {
  createDesignFromTemplate,
  editTemplateStudioUrl,
  newTemplateStudioUrl,
  templatesForProduct,
} = require("../lib/template-workflow.js");

test("customer template list is constrained to the selected product and published status", () => {
  const templates = [
    { id: "one", productId: "product-a", status: "published" },
    { id: "two", productId: "product-b", status: "published" },
    { id: "three", productId: "product-a", status: "draft" },
  ];

  assert.deepEqual(templatesForProduct(templates, "product-a"), [templates[0]]);
  assert.deepEqual(templatesForProduct(templates, null), []);
});

test("selecting a template creates through the dedicated endpoint without reusing a design id", async () => {
  const newDesign = { id: "new-customer-design", productId: "product-a" };
  let request;
  const result = await createDesignFromTemplate(
    async (path, options) => {
      request = { path, options };
      return newDesign;
    },
    "template/1",
    "Customer copy"
  );

  assert.equal(request.path, "/templates/template%2F1/designs");
  assert.deepEqual(request.options, {
    method: "POST",
    body: { name: "Customer copy" },
  });
  assert.equal(result, newDesign);
  assert.equal(result.id, "new-customer-design");
});

test("template builder routes preserve product and template identity", () => {
  const createUrl = new URL(
    newTemplateStudioUrl({ productId: "product-a", name: "Spring labels" }),
    "https://example.test"
  );
  assert.equal(createUrl.searchParams.get("templateMode"), "true");
  assert.equal(createUrl.searchParams.get("productId"), "product-a");
  assert.equal(createUrl.searchParams.get("templateName"), "Spring labels");

  const editUrl = new URL(editTemplateStudioUrl("template-1"), "https://example.test");
  assert.equal(editUrl.searchParams.get("templateMode"), "true");
  assert.equal(editUrl.searchParams.get("templateId"), "template-1");
});
