import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Quiz } from "~/components/quiz";
import { getLessonTest } from "~/content/paths.functions";
import { pageHead } from "~/lib/seo";
import type { LessonKey } from "~/progress/store";

export const Route = createFileRoute("/sciezki/$path/$lesson_/test")({
  loader: async ({ params }) => {
    const found = await getLessonTest({ data: { path: params.path, lesson: params.lesson } });
    if (!found) throw notFound();
    return found;
  },
  // Not indexed: a page of questions with their answers is no search result.
  head: ({ loaderData, match }) =>
    loaderData
      ? pageHead({
          title: `Test: ${loaderData.lesson.title} · ${loaderData.path.title}`,
          description: `Pytania sprawdzające do lekcji „${loaderData.lesson.title}”.`,
          path: match.pathname,
          noindex: true,
        })
      : {},
  component: TestPage,
});

const crumbLink = "inline-flex min-h-11 min-w-11 items-center underline underline-offset-3";
const nextLink = "inline-flex min-h-13 flex-col justify-center rounded border border-ink bg-ink px-4 py-1 text-paper";

/**
 * A lesson's quiz on a page of its own, without the lesson text (variant A of the lesson and
 * test split mocks). The way back to the lesson and on to the next one shows under the result.
 */
function TestPage() {
  const { path, number, next, lesson, quiz } = Route.useLoaderData();
  const key: LessonKey = `${path.slug}/${lesson.slug}`;

  return (
    <article>
      <nav aria-label="Okruszki" className="pt-4 text-[0.8125rem] text-ink-2">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li>
            <Link to="/sciezki" className={crumbLink}>
              Ścieżki
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/sciezki/$path" params={{ path: path.slug }} className={crumbLink}>
              {path.title}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link to="/sciezki/$path/$lesson" params={{ path: path.slug, lesson: lesson.slug }} className={crumbLink}>
              Lekcja {String(number)} z {String(path.lessonCount)}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <span aria-current="page">Test</span>
          </li>
        </ol>
      </nav>

      <h1 className="pt-3 text-[clamp(1.5rem,4vw,2rem)] leading-tight font-bold tracking-tight">Test: {lesson.title}</h1>

      <Quiz
        key={key}
        lessonKey={key}
        questions={quiz}
        afterSummary={
          <nav aria-label="Po teście" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-rule pt-4">
            <Link
              to="/sciezki/$path/$lesson"
              params={{ path: path.slug, lesson: lesson.slug }}
              className="inline-flex min-h-11 items-center text-accent underline underline-offset-3"
            >
              Wróć do lekcji
            </Link>
            {next ? (
              <Link to="/sciezki/$path/$lesson" params={{ path: path.slug, lesson: next.slug }} className={nextLink}>
                <span className="text-xs">Następna lekcja →</span>
                <span className="font-semibold">{next.title}</span>
              </Link>
            ) : (
              <Link to="/sciezki/$path" params={{ path: path.slug }} className={nextLink}>
                <span className="text-xs">Koniec ścieżki</span>
                <span className="font-semibold">Wróć do ścieżki</span>
              </Link>
            )}
          </nav>
        }
      />
    </article>
  );
}
