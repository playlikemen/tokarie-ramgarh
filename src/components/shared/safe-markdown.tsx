import Markdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { cn } from "@/lib/utils";

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

export function SafeMarkdown({ content, className }: SafeMarkdownProps) {
  return (
    <div
      className={cn(
        "space-y-4 text-base leading-relaxed text-ink-800 [&_h1]:font-display [&_h1]:text-2xl [&_h1]:text-ink-900 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-xl [&_h2]:text-ink-900 [&_h3]:mt-4 [&_h3]:font-sans [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-ink-900 [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_p]:text-ink-700 [&_strong]:font-semibold [&_strong]:text-ink-900 [&_ul]:list-disc [&_ul]:space-y-1 [&_a]:font-medium [&_a]:text-forest-700 [&_a]:underline [&_a]:underline-offset-4",
        className,
      )}
    >
      <Markdown
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, children, ...props }) => {
            const safeHref =
              href && (href.startsWith("https://") || href.startsWith("http://") || href.startsWith("/"))
                ? href
                : "#";
            const isExternal = safeHref.startsWith("http");
            return (
              <a
                href={safeHref}
                {...(isExternal
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                {...props}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}
