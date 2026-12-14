import MarkdownIt from "markdown-it";
import { isExternalHref } from "./Misc.js";

export function createDescriptionMarkdown(rewriteHref) {
  const md = new MarkdownIt({ breaks: true, linkify: true, html: false });
  const renderLink = md.renderer.rules.link_open
    || ((tokens, index, options, env, renderer) => renderer.renderToken(tokens, index, options));

  md.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const hrefIndex = token.attrIndex("href");
    if (hrefIndex >= 0) {
      const href = token.attrs[hrefIndex];
      if (rewriteHref) href[1] = rewriteHref(href[1]);
      if (isExternalHref(href[1])) {
        token.attrSet("target", "_blank");
        token.attrSet("rel", "noopener noreferrer");
      }
    }
    return renderLink(tokens, index, options, env, renderer);
  };
  return md;
}
