import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AaaNote, AppMeets, EnhancesStrip } from "~/components/aaa";
import { ProblemLinks } from "~/components/before-after";
import { ProvisionLink, StrengthLabel } from "~/components/legal";
import { LevelBadge, NewBadge, WorkingDraftBadge } from "~/components/level-badge";
import { type Kind, KindIcon, kinds } from "~/components/kinds";
import { TermTips } from "~/components/term-tips";
import { appMeets } from "~/content/app-meets";
import { getCriterionPage } from "~/content/content.functions";
import { formatDate } from "~/content/legal";
import { enClause } from "~/content/legal-map";
import type { SectionKey } from "~/content/sections";
import { type CriterionId, findCriterion, guidelineOf, isNewIn22, isObsolete, principleOf } from "~/content/wcag";
import { pageHead } from "~/lib/seo";
import { breadcrumbLd } from "~/lib/structured-data";

export const Route = createFileRoute("/kryteria/$criterionId")({
  loader: async ({ params }) => {
    const criterion = findCriterion(params.criterionId);
    if (!criterion) throw notFound();
    const page = await getCriterionPage({ data: criterion.id });
    return { criterion, ...page };
  },
  head: ({ loaderData, match }) => {
    if (!loaderData) return {};
    const { criterion, content } = loaderData;
    // 4.1.1 is gone from 2.2, so its title names the last version that has it.
    const version = isObsolete(criterion) ? "WCAG 2.1" : "WCAG 2.2";
    return pageHead({
      title: `${criterion.id} ${criterion.name}, ${version}`,
      description: content?.summary ?? `Kryterium sukcesu ${criterion.id} ${criterion.name}, poziom ${criterion.level}.`,
      path: match.pathname,
      jsonLd: [
        breadcrumbLd([
          { name: "Kryteria", path: "/kryteria" },
          { name: criterion.id, path: match.pathname },
        ]),
      ],
    });
  },
  component: CriterionPage,
});

/**
 * Fixed order, so the page can be read by habit. Sections with a `content` key come from the
 * Markdown file; the rest come from the normative text, the examples and the legal mapping.
 * `kind` colours the section's tab by what it holds (DESIGN.md, "Colour meanings"): the norm and
 * the law are plum, errors lollipop, the example slide, how to meet it grass.
 */
const pageSections = [
  { id: "kogo-dotyczy", title: "Kogo to dotyczy", content: "kogo-dotyczy", kind: "kryteria" },
  { id: "tresc-normy", title: "Treść normy", kind: "prawo" },
  { id: "jak-spelnic", title: "Jak to spełnić", content: "jak-spelnic", kind: "sciezki" },
  { id: "typowe-bledy", title: "Typowe błędy", content: "typowe-bledy", kind: "symulatory" },
  { id: "przyklad", title: "Przykład", kind: "praktyka" },
  { id: "jak-sprawdzic", title: "Jak sprawdzić", content: "jak-sprawdzic", kind: "wcag3" },
  { id: "prawo", title: "Prawo", kind: "prawo" },
  { id: "powiazane", title: "Powiązane", kind: "kryteria" },
] as const satisfies readonly { id: string; title: string; content?: SectionKey; kind: Kind }[];

const chipClass =
  "inline-flex min-h-11 items-center gap-2 rounded border border-control bg-surface px-3 text-[0.9375rem] hover:border-ink";

const emptyNote = <p className="text-ink-2">Ta sekcja nie ma jeszcze treści.</p>;

function CriterionPage() {
  const { criterion, content, normative, terms, examples, lessons, law, stronger, wcag3, patterns, beforeAfter } =
    Route.useLoaderData();
  const clause = enClause(criterion);
  const meets = appMeets[criterion.id];
  const principle = principleOf(criterion);
  const guideline = guidelineOf(criterion);

  // Markdown in content/ is written by us and rendered at build time, so injecting it is safe.
  const html = (key: SectionKey) => {
    const section = content?.sections[key];
    return section ? <div className="prose" data-section={key} dangerouslySetInnerHTML={{ __html: section }} /> : null;
  };

  const criterionLink = (id: CriterionId) => {
    const related = findCriterion(id);
    return {
      key: id,
      node: related ? (
        <Link to="/kryteria/$criterionId" params={{ criterionId: id }} className={chipClass}>
          <b>{id}</b> {related.name} <LevelBadge level={related.level} />
        </Link>
      ) : null,
    };
  };

  const relations: { label: string; links: { key: string; node: ReactNode }[]; note?: ReactNode }[] = [
    { label: "Kryteria", links: (content?.related ?? []).filter((id) => !stronger.includes(id)).map(criterionLink) },
    { label: "Wersja wzmocniona", links: stronger.map(criterionLink) },
    {
      label: "Wzorce",
      links: patterns.map((pattern) => ({
        key: pattern.slug,
        node: (
          <Link to="/praktyka/wzorce/$slug" params={{ slug: pattern.slug }} className={chipClass}>
            {pattern.title}
          </Link>
        ),
      })),
    },
    {
      label: "W WCAG 3.0",
      links: wcag3.map((g) => ({
        key: g.num,
        node: (
          <Link to="/wcag-3" hash={g.anchor} className={chipClass}>
            <b>{g.num}</b> {g.title}
          </Link>
        ),
      })),
      note: (
        <p className="mt-2 flex flex-wrap items-center gap-2 text-[0.8125rem] text-ink-2">
          <WorkingDraftBadge /> przypisanie nasze, wersja robocza może je zmienić
        </p>
      ),
    },
  ].filter(({ links }) => links.length > 0);

  const body: Record<(typeof pageSections)[number]["id"], ReactNode> = {
    "kogo-dotyczy": html("kogo-dotyczy") ?? emptyNote,
    // Normative text comes from the authorized W3C translation, imported and sanitized at build time.
    "tresc-normy": normative ? (
      <details className="rounded border border-control bg-surface">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">
          Rozwiń dosłowne brzmienie kryterium {criterion.id}
        </summary>
        <div className="px-4 pb-4">
          <div className="normative" dangerouslySetInnerHTML={{ __html: normative }} />
          <p className="mt-3 text-[0.8125rem] text-ink-2">
            <a href="https://www.w3.org/Translations/WCAG21-pl/" className="underline underline-offset-3">
              Autoryzowane tłumaczenie WCAG 2.1 (W3C)
            </a>
          </p>
        </div>
      </details>
    ) : (
      <p className="text-ink-2">
        To kryterium doszło w WCAG 2.2, które nie ma jeszcze autoryzowanego polskiego tłumaczenia. Brzmienie znajdziesz w{" "}
        <a href="https://wcag.irdpl.pl/guidelines/22/" className="text-accent underline underline-offset-3">
          nieoficjalnym tłumaczeniu IRDPL
        </a>{" "}
        i w{" "}
        <a href={`https://www.w3.org/TR/WCAG22/#${criterion.w3cId}`} hrefLang="en" className="text-accent underline underline-offset-3">
          specyfikacji WCAG 2.2 (po angielsku)
        </a>
        .
      </p>
    ),
    "jak-spelnic": html("jak-spelnic") ?? emptyNote,
    "typowe-bledy": html("typowe-bledy") ?? emptyNote,
    przyklad: (
      <>
        {examples.length > 0 ? (
          <ul className="border-t border-rule">
            {examples.map((example) => (
              <li key={example.slug} className="border-b border-rule">
                <Link
                  to="/praktyka/$slug"
                  params={{ slug: example.slug }}
                  className="block px-1 py-3 hover:bg-surface"
                >
                  <span className="font-semibold">{example.title}</span>
                  <span className="mt-0.5 block text-[0.9375rem] text-ink-2">{example.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-2">Do tego kryterium nie ma jeszcze przykładu.</p>
        )}
        <ProblemLinks problems={beforeAfter} />
        {lessons.length > 0 ? (
          <>
            <h3 className="mt-5 text-xs font-semibold tracking-widest text-ink-2 uppercase">W ścieżkach</h3>
            <ul className="mt-2 flex flex-wrap gap-2">
              {lessons.map((lesson) => (
                <li key={`${lesson.path}/${lesson.lesson}`}>
                  <Link
                    to="/sciezki/$path/$lesson"
                    params={{ path: lesson.path, lesson: lesson.lesson }}
                    className="inline-flex min-h-11 items-center gap-2 rounded border border-control bg-surface px-3 text-[0.9375rem] hover:border-ink"
                  >
                    <span className="text-ink-2">{lesson.pathTitle}:</span> {lesson.title}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </>
    ),
    "jak-sprawdzic": html("jak-sprawdzic") ?? emptyNote,
    // Variant A of the legal mocks: one row per situation, the reason in words when nothing applies.
    prawo: (
      <>
        {/* Relative, so sr-only text in the table is clipped by the scroll box instead of widening the page. */}
        <div className="relative overflow-x-auto">
          <table className="w-full border-collapse text-[0.9375rem]">
            <caption className="sr-only">Kto musi spełnić kryterium {criterion.id}</caption>
            <thead>
              <tr className="border-b border-ink text-left text-xs tracking-wide text-ink-2 uppercase">
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Sytuacja
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Wymagane
                </th>
                <th scope="col" className="py-2 pr-3 font-semibold">
                  Przepis
                </th>
                <th scope="col" className="py-2 font-semibold">
                  Od
                </th>
              </tr>
            </thead>
            <tbody>
              {law.map((row) => (
                <tr key={row.situation} className="border-b border-rule align-top">
                  <th scope="row" className="py-3 pr-3 text-left font-semibold">
                    {row.label}
                  </th>
                  <td className="py-3 pr-3">
                    <StrengthLabel strength={row.strength} />
                  </td>
                  <td className="py-3 pr-3">
                    {row.provision ? (
                      <>
                        <ProvisionLink id={row.provision.id} className="inline-flex min-h-11 items-center text-accent underline underline-offset-3">
                          {row.provision.label === "Załącznik" ? "Załącznik do ustawy" : row.provision.label}
                        </ProvisionLink>{" "}
                        <span className="text-ink-2">· {row.provision.actShort}</span>
                      </>
                    ) : null}
                    {row.note ? <span className="mt-0.5 block text-ink-2">{row.note}</span> : null}
                  </td>
                  <td className="py-3 whitespace-nowrap">{row.since ? formatDate(row.since) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[0.9375rem]">
          {clause ? <span className="text-[0.8125rem] text-ink-2">Technicznie: EN 301 549, punkt {clause}</span> : null}
          <Link to="/mapowanie" className="inline-flex min-h-11 items-center text-accent underline underline-offset-3">
            Co obowiązuje twój produkt
          </Link>
        </p>
      </>
    ),
    // Variant 3A of the phase 8 mocks: one labelled row per kind of relation.
    powiazane: (
      <>
        {relations.length > 0 ? (
          <dl>
            {relations.map(({ label, links, note }) => (
              <div key={label} className="grid gap-x-4 gap-y-1 border-t border-rule py-3 sm:grid-cols-[10rem_1fr]">
                <dt className="text-[0.8125rem] font-semibold text-ink-2 sm:pt-3">{label}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {links.map(({ key, node }) => (
                      <li key={key}>{node}</li>
                    ))}
                  </ul>
                  {note}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {content?.sections["czeste-pomylki"] ? <div className="mt-4">{html("czeste-pomylki")}</div> : null}
        {relations.length === 0 && !content?.sections["czeste-pomylki"] ? emptyNote : null}
      </>
    ),
  };

  return (
    <article>
      {/* The band in the kind's colour (DESIGN.md, "Reference"): ink text only, 9:1 or more on the fill. */}
      <div className={`${kinds.kryteria.className} mt-5 rounded-lg bg-kind px-5 pb-8 sm:px-8`}>
        <nav aria-label="Okruszki" className="pt-3 text-[0.8125rem]">
          <ol className="flex flex-wrap items-center gap-x-2">
            <li>
              <Link to="/kryteria" className="inline-flex min-h-11 min-w-11 items-center underline underline-offset-3">
                Kryteria
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span aria-current="page">{criterion.id}</span>
            </li>
          </ol>
        </nav>

        <header className="pt-3">
          <h1 className="text-[clamp(1.75rem,4vw,2.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
            <span className="mb-3 inline-block rounded-sm bg-surface px-3 py-1 text-[clamp(2rem,6vw,3rem)] leading-none font-semibold tracking-tight shadow-[0_3px_0_0_var(--kind-d)]">
              {criterion.id}
            </span>{" "}
            <span className="block">{criterion.name}</span>
          </h1>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-[0.8125rem]">
            <LevelBadge level={criterion.level} />
            {isNewIn22(criterion) ? <NewBadge /> : null}
            {isObsolete(criterion) ? <span>wycofane w WCAG 2.2</span> : <span>od WCAG {criterion.versions[0]}</span>}
            <span aria-hidden="true">·</span>
            <span>
              {principle.num}. {principle.name}, {guideline.num} {guideline.name}
            </span>
            {content && content.roles.length > 0 ? (
              <>
                <span aria-hidden="true">·</span>
                <span>dotyczy: {content.roles.join(", ")}</span>
              </>
            ) : null}
          </p>
          {content ? <p className="mt-6 max-w-[56ch] text-xl leading-normal font-semibold">{content.summary}</p> : null}
        </header>
      </div>
      <div>
        {criterion.level === "AAA" ? <AaaNote /> : null}
        {meets ? <AppMeets note={meets} /> : null}
        {content?.enhances ? <EnhancesStrip criterion={criterion} enhances={content.enhances} /> : null}
      </div>

      <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-[1fr_13rem] lg:gap-12">
        {/* The pocket: contents in reach while reading, sticky from 1024px up. */}
        <nav aria-labelledby="toc-title" className="self-start rounded-lg bg-surface p-4 shadow-[0_1px_0_var(--rule)] lg:sticky lg:top-4 lg:order-2">
          <h2 id="toc-title" className="mb-1 text-[0.9375rem] font-extrabold">
            Na tej stronie
          </h2>
          <ol>
            {pageSections.map(({ id, title, kind }) => (
              <li key={id} className={kinds[kind].className}>
                <a href={`#${id}`} className="flex min-h-11 items-center gap-2.5 text-sm text-ink-2 hover:text-ink">
                  <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-kind-d" />
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div>
<TermTips terms={terms}>
          {pageSections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className={`${kinds[section.kind].className} relative mt-12 scroll-mt-14 rounded-lg rounded-tl-none bg-surface p-5 shadow-[0_1px_0_var(--rule)] first:mt-11 sm:p-6`}
            >
              {/* The heading is the section's tab, in the colour of what the section holds. */}
              <h2
                id={`${section.id}-title`}
                className="absolute bottom-full left-0 inline-flex items-center gap-2 rounded-t-md bg-kind px-4 py-1.5 text-[1.0625rem] font-extrabold tracking-tight"
              >
                <KindIcon kind={section.kind} className="size-4.5 text-kind-d" />
                {section.title}
              </h2>
              {body[section.id]}
            </section>
          ))}
</TermTips>

          <footer className="mt-8 text-[0.8125rem] text-ink-2">
            <p>
              Nazwa kryterium:{" "}
              {criterion.nameSource === "w3c" ? (
                <a href="https://www.w3.org/Translations/WCAG21-pl/" className="underline underline-offset-3">
                  autoryzowane tłumaczenie WCAG 2.1 (W3C)
                </a>
              ) : (
                <a href="https://wcag.irdpl.pl/guidelines/22/" className="underline underline-offset-3">
                  nieoficjalne tłumaczenie WCAG 2.2 (IRDPL)
                </a>
              )}
              . Źródło:{" "}
              <a href={`https://www.w3.org/TR/WCAG22/#${criterion.w3cId}`} hrefLang="en" className="underline underline-offset-3">
                specyfikacja WCAG 2.2 (po angielsku)
              </a>
              .
            </p>
          </footer>
        </div>
      </div>
    </article>
  );
}
