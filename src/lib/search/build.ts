// The index behind the ⌘K palette: every component (catalog), every guide (site.ts) and the
// sections of the docs overview and the guides, i.e. their headings with an id, read from
// the server-rendered pages so a result lands on the anchor the page really has.
import type { RenderHtml } from "../agents";
import { catalog } from "../docs/catalog";
import { findElement, hasClass, parseHtml } from "../markdown/html";
import { docsPage, guides } from "../site";
import type { SearchEntry } from "./match";

type Element = ReturnType<typeof parseHtml>;
type Node = Element["children"][number];

function hidden(element: Element): boolean {
  return element.attrs["aria-hidden"] === "true" || "hidden" in element.attrs || "data-md-skip" in element.attrs;
}

function text(node: Node): string {
  if (typeof node === "string") return node;
  if (hidden(node) || node.tag === "svg" || node.tag === "button") return "";
  return node.children.map(text).join("");
}

function headings(node: Node, out: { id: string; title: string }[] = []): { id: string; title: string }[] {
  if (typeof node === "string" || hidden(node)) return out;
  if ((node.tag === "h2" || node.tag === "h3") && node.attrs.id) {
    const title = text(node).replace(/\s+/g, " ").trim();
    if (title) out.push({ id: node.attrs.id, title });
    return out;
  }
  for (const child of node.children) headings(child, out);
  return out;
}

export async function buildSearchIndex(render: RenderHtml): Promise<SearchEntry[]> {
  const pages = [
    { path: docsPage.path, name: docsPage.name, description: docsPage.description },
    ...guides.map((guide) => ({ path: `/docs/${guide.slug}`, name: guide.name, description: guide.description })),
  ];
  const components = catalog.flatMap((category) =>
    category.items.map(
      (item): SearchEntry => ({ kind: "component", title: item.name, text: item.summary, meta: category.title, url: `/docs/components/${item.name}` }),
    ),
  );
  const sections = await Promise.all(
    pages.map(async (page) => {
      const html = await render(page.path);
      if (!html) throw new Error(`${page.path} did not render`);
      const root = parseHtml(html);
      const content = findElement(root, (element) => element.tag === "article" && hasClass(element, "doc")) ?? findElement(root, (element) => element.tag === "main") ?? root;
      return headings(content).map((heading): SearchEntry => ({ kind: "section", title: heading.title, text: page.name, url: `${page.path}#${heading.id}` }));
    }),
  );
  return [
    ...components,
    ...pages.map((page): SearchEntry => ({ kind: "guide", title: page.name, text: page.description, url: page.path })),
    ...sections.flat(),
  ];
}
