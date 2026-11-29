import { Fragment } from "react";
import { Link } from "react-router-dom";

/**
 * Renders a blog post body written in a small subset of Markdown:
 *   ## Heading / ### Subheading, paragraphs (blank line between), - bullets, 1. numbered,
 *   > quotes, **bold**, *italic*, [link text](https://…), ![alt text](/api/blog-images/… "caption")
 * Everything becomes React elements, never an HTML string, so nothing in a post can run
 * script (no innerHTML, nothing for the Content-Security-Policy to block).
 */
const IMAGE_SRC = /^\/(?:api\/blog-images|images)\/[\w./-]+$/;
const LINK_HREF = /^(?:https?:\/\/|mailto:|tel:|\/(?!\/))/;

function inline(text, key = "i") {
  const out = [];
  // links, bold, italic — in that order of precedence
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${m.index}`;
    if (m[1] !== undefined) {
      const href = m[2];
      if (!LINK_HREF.test(href)) out.push(m[1]);
      else if (href.startsWith("/")) out.push(<Link key={k} to={href}>{m[1]}</Link>);
      else out.push(<a key={k} href={href} target="_blank" rel="noreferrer">{m[1]}<span className="tw:sr-only"> (opens in a new tab)</span></a>);
    } else if (m[3] !== undefined) out.push(<strong key={k}>{inline(m[3], k)}</strong>);
    else out.push(<em key={k}>{inline(m[4], k)}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source = "" }) {
  const blocks = source.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return blocks.map((block, i) => {
    const lines = block.split("\n");
    const image = block.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (image) {
      if (!IMAGE_SRC.test(image[2])) return null;
      return (
        <figure key={i}>
          <img src={image[2]} alt={image[1]} loading="lazy" decoding="async" />
          {image[3] && <figcaption>{image[3]}</figcaption>}
        </figure>
      );
    }
    if (block.startsWith("### ")) return <h3 key={i}>{inline(block.slice(4))}</h3>;
    if (block.startsWith("## ")) return <h2 key={i}>{inline(block.slice(3))}</h2>;
    if (lines.every((l) => /^[-*] /.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2))}</li>)}</ul>;
    if (lines.every((l) => /^\d+\. /.test(l))) return <ol key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+\. /, ""))}</li>)}</ol>;
    if (lines.every((l) => l.startsWith(">"))) return <blockquote key={i}><p>{inline(lines.map((l) => l.replace(/^>\s?/, "")).join(" "))}</p></blockquote>;
    return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l, `${i}-${j}`)}</Fragment>)}</p>;
  });
}
