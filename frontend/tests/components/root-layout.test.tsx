// @vitest-environment node

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import RootLayout, { metadata } from "@/app/layout";

describe("Root layout", () => {
  // CT-026
  it("declares the document language and renders children inside the body", () => {
    const html = renderToStaticMarkup(<RootLayout><main>Layout child</main></RootLayout>);

    expect(html).toMatch(/<html lang="en">/);
    expect(html).toContain("<body><main>Layout child</main></body>");
    expect(html).toContain("</html>");
  });

  // CT-027
  it("exports the application title and description", () => {
    expect(metadata.title).toBe("TaskFlow | Make progress visible");
    expect(metadata.description).toBe("A focused, open-source personal task manager.");
  });
});
