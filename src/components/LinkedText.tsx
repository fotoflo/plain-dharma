import { Fragment } from "react";

import { linkify } from "@/lib/linkify";

/** Text whose web and email addresses are links. */
export function LinkedText({ children }: { children: string }) {
  return linkify(children).map(({ text, href }, i) =>
    href ? (
      <a
        key={i}
        href={href}
        {...(href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer nofollow" })}
        className="underline underline-offset-2 [overflow-wrap:anywhere]"
      >
        {text}
      </a>
    ) : (
      <Fragment key={i}>{text}</Fragment>
    ),
  );
}
