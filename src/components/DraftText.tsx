import { Fragment, type ReactNode } from "react";

/**
 * The drafts' plain Markdown, and only that much of it: paragraphs, quotes, lists, rules,
 * **bold** and *italic*. Nothing is injected as HTML.
 */
function inline(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
        <em key={i}>{part.slice(1, -1)}</em>
      ) : (
        part
      ),
    );
}

/** Lines of one block, with the two trailing spaces that mean a line break. */
function lines(block: string[]): ReactNode[] {
  return block.map((line, i) => (
    <Fragment key={i}>
      {i > 0 ? <br /> : null}
      {inline(line.trim())}
    </Fragment>
  ));
}

export function DraftText({ markdown }: { markdown: string }) {
  const blocks = markdown.split(/\n{2,}/).map((b) => b.split("\n"));
  return (
    <>
      {blocks.map((block, i) => {
        if (block.every((l) => l.trim() === "---")) return <hr key={i} />;
        if (block.every((l) => l.startsWith(">")))
          return (
            <blockquote key={i}>
              <p>{lines(block.map((l) => l.replace(/^>\s?/, "")))}</p>
            </blockquote>
          );
        if (block.every((l) => /^\d+\.\s/.test(l)))
          return (
            <ol key={i}>
              {block.map((l, j) => (
                <li key={j}>{inline(l.replace(/^\d+\.\s/, ""))}</li>
              ))}
            </ol>
          );
        if (block.every((l) => /^[-*]\s/.test(l)))
          return (
            <ul key={i}>
              {block.map((l, j) => (
                <li key={j}>{inline(l.replace(/^[-*]\s/, ""))}</li>
              ))}
            </ul>
          );
        return <p key={i}>{lines(block)}</p>;
      })}
    </>
  );
}
