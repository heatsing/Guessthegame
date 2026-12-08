import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { blogPath, coverPath, posts, type GuideId } from "@/lib/blog";
import { findPlayGame } from "@/lib/play/games";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";
import { articles, puzzleCount, type Diagram, type Puzzle } from "../articles";
import styles from "../blog.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

function findPost(slug: string) {
  return posts.find((post) => post.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const post = findPost((await params).slug);
  const base = pageMetadata(blogPath(post), post.title, post.description);
  const image = absoluteUrl(coverPath(post.id));
  return {
    ...base,
    openGraph: {
      ...base.openGraph, type: "article" as const,
      images: [{ url: image, alt: post.alt, width: 1200, height: 675 }],
    },
    twitter: { ...base.twitter, card: "summary_large_image" as const, images: [image] },
  };
}

// Guide copy only uses emphasis and strong emphasis. Keep everything else as text.
function Emphasis({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function WorkedExample({ id, diagram }: { id: GuideId; diagram: Diagram }) {
  const { figure, items, caption } = diagram;
  return (
    <figure className={styles.diagram}>
      <h3>{figure}</h3>
      {id === "size" ? (
        <div className={styles.prints}>{items.map((width, i) => <span key={i}>{width}</span>)}</div>
      ) : id === "logic" ? (
        <table className={styles.races}>
          <thead><tr><th>Race</th><th>1st</th><th>2nd</th><th>3rd</th></tr></thead>
          <tbody>{[0, 1].map((row) => (
            <tr key={row}><th scope="row">{row + 1}</th>
              {items.slice(row * 3, row * 3 + 3).map((name) => (
                <td key={name}><span data-duck={name}>{name}</span></td>
              ))}
            </tr>
          ))}</tbody>
        </table>
      ) : (
        <div className={styles.scenes}>
          {items.filter((_, i) => i % 2 === 0).map((label, i) => (
            <div key={label}><strong>{label}</strong><span>{items[i * 2 + 1]}</span></div>
          ))}
        </div>
      )}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function Practice({ puzzle, number }: { puzzle: Puzzle; number: number }) {
  return (
    <section className={styles.puzzle} id={number === 1 ? "practice" : `puzzle-${number}`}>
      <h3><span>Puzzle {number}</span>{puzzle.prompt}</h3>
      <details>
        <summary>Hint</summary>
        <p>{puzzle.hint}</p>
      </details>
      <details>
        <summary>Answer &amp; explanation</summary>
        <p><strong>{puzzle.answer}</strong> {puzzle.reason}</p>
      </details>
    </section>
  );
}

export default async function BlogPost({ params }: PageProps<"/blog/[slug]">) {
  const post = findPost((await params).slug);
  const game = findPlayGame(post.game)!;
  const url = absoluteUrl(blogPath(post));
  const picture = coverPath(post.id);
  let number = 0;

  return (
    <article className={styles.article} data-topic={post.id}>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BlogPosting", inLanguage: "en-US",
        headline: post.title, description: post.description, url, mainEntityOfPage: url,
        image: absoluteUrl(picture), articleSection: post.topic,
        publisher: { "@type": "Organization", name: site.name, url: site.url },
        isPartOf: { "@type": "Blog", name: "Guessing Game Guides", url: absoluteUrl("/blog") },
      }} />
      <Link className={styles.back} href="/blog">← All guides</Link>
      <header className={styles.lead}>
        <div>
          <div className={styles.byline}><span>{post.topic}</span>{puzzleCount(post.id)} puzzles</div>
          <h1>{post.title}</h1>
          <p>{post.summary}</p>
          <a className={styles.read} href="#practice">Jump to the puzzles ↓</a>
        </div>
        <Image alt={post.alt} src={picture} width={1200} height={675} unoptimized preload />
      </header>
      <div className={styles.story}>
        {articles[post.id].map((block, i) => {
          if (typeof block === "string") return <p key={i}><Emphasis text={block} /></p>;
          if ("heading" in block) return <h2 key={i}>{block.heading}</h2>;
          if ("figure" in block) return <WorkedExample key={i} diagram={block} id={post.id} />;
          return <Practice key={i} puzzle={block} number={++number} />;
        })}
        <div className={styles.play}>
          <Link className={styles.button} href={`/${game.slug}`} prefetch={false}>Play {game.name} →</Link>
          {post.id === "word" && <Link className={styles.read} href="/guess-the-word?mode=continuous" prefetch={false}>Try continuous mode →</Link>}
        </div>
        <nav className={styles.more} aria-label="More guides">
          <h2>Keep playing</h2>
          {post.related.map((id) => {
            const next = posts.find((item) => item.id === id)!;
            return <Link key={id} href={blogPath(next)} prefetch={false}>{next.title} <span aria-hidden="true">→</span></Link>;
          })}
        </nav>
      </div>
    </article>
  );
}
