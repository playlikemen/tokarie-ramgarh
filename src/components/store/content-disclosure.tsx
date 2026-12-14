"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronsUpDown } from "lucide-react";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ContentSection {
  id: string;
  heading: string;
  body: string;
}

function splitMarkdownSections(markdown: string): {
  intro: string;
  sections: ContentSection[];
} {
  const lines = markdown.split(/\r?\n/);
  const introLines: string[] = [];
  const sections: ContentSection[] = [];
  let currentHeading: string | null = null;
  let currentLines: string[] = [];

  for (const line of lines) {
    const match = line.match(/^#{2,3}\s+(.+)$/);
    if (match) {
      if (currentHeading) {
        sections.push({
          id: `sec-${sections.length + 1}`,
          heading: currentHeading,
          body: currentLines.join("\n").trim(),
        });
      }
      currentHeading = match[1].trim();
      currentLines = [];
    } else if (currentHeading) {
      currentLines.push(line);
    } else {
      introLines.push(line);
    }
  }

  if (currentHeading) {
    sections.push({
      id: `sec-${sections.length + 1}`,
      heading: currentHeading,
      body: currentLines.join("\n").trim(),
    });
  }

  return {
    intro: introLines.join("\n").trim(),
    sections,
  };
}

export function ContentDisclosure({ markdown }: { markdown: string }) {
  const { intro, sections } = useMemo(
    () => splitMarkdownSections(markdown),
    [markdown],
  );
  const [openIds, setOpenIds] = useState<string[]>(() =>
    sections.slice(0, 2).map((s) => s.id),
  );

  if (sections.length < 2) {
    return (
      <article className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
        <SafeMarkdown content={markdown} />
      </article>
    );
  }

  const allExpanded = openIds.length === sections.length;

  function toggleAll() {
    setOpenIds(allExpanded ? [] : sections.map((s) => s.id));
  }

  function toggleSection(id: string) {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-6">
      {intro ? (
        <div className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-7">
          <SafeMarkdown content={intro} />
        </div>
      ) : null}

      <Tabs defaultValue="accordion" className="w-full">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="bg-beige-200/80">
            <TabsTrigger value="accordion">Accordion View</TabsTrigger>
            <TabsTrigger value="tabs">Tabbed View</TabsTrigger>
            <TabsTrigger value="full">Full Document</TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleAll}
          >
            <ChevronsUpDown className="size-3.5" aria-hidden="true" />
            {allExpanded ? "Collapse All" : "Expand All"}
          </Button>
        </div>

        <TabsContent value="accordion" className="mt-4 space-y-3">
          {sections.map((section) => {
            const isOpen = openIds.includes(section.id);
            return (
              <div
                key={section.id}
                className="overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 shadow-[var(--shadow-card)]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(section.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-beige-100/60"
                >
                  <span className="font-display text-lg text-ink-900">
                    {section.heading}
                  </span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-ink-600 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen ? (
                  <div className="border-t border-beige-200 px-5 py-4">
                    <SafeMarkdown content={section.body} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </TabsContent>

        <TabsContent value="tabs" className="mt-4">
          <Tabs defaultValue={sections[0].id} className="w-full">
            <TabsList className="flex h-auto flex-wrap justify-start gap-1.5 bg-transparent p-0">
              {sections.map((section) => (
                <TabsTrigger
                  key={section.id}
                  value={section.id}
                  className="rounded-full border border-beige-300 bg-cream-50 px-3.5 py-1.5 text-xs font-medium data-[state=active]:border-forest-700 data-[state=active]:bg-forest-700 data-[state=active]:text-cream-50"
                >
                  {section.heading}
                </TabsTrigger>
              ))}
            </TabsList>
            {sections.map((section) => (
              <TabsContent
                key={section.id}
                value={section.id}
                className="mt-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)]"
              >
                <h2 className="mb-3 font-display text-xl text-ink-900">
                  {section.heading}
                </h2>
                <SafeMarkdown content={section.body} />
              </TabsContent>
            ))}
          </Tabs>
        </TabsContent>

        <TabsContent value="full" className="mt-4">
          <article className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] sm:p-8">
            <SafeMarkdown content={markdown} />
          </article>
        </TabsContent>
      </Tabs>
    </div>
  );
}
