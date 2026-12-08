import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { blogPath, coverPath, posts } from "@/lib/blog";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { puzzleCount } from "./articles";
import styles from "./blog.module.css";

const title = "Guessing Game Guides and Practice Puzzles";
const base = pageMetadata("/blog", title, "Get better at movie, book, word, size, and logic games. Try 26 practice puzzles with separate hints and answers in five illustrated guides.");
const image = absoluteUrl(coverPath("header"));
export const metadata = {
  ...base,
  openGraph: { ...base.openGraph, images: [image] },
  twitter: { ...base.twitter, card: "summary_large_image" as const, images: [image] },
};

export default function BlogIndex() {
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "CollectionPage",
        name: title, url: absoluteUrl("/blog"), image,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.map((post, index) => ({
            "@type": "ListItem", position: index + 1, name: post.title, url: absoluteUrl(blogPath(post)),
          })),
        },
      }} />
      <section className={styles.banner}>
        <div>
          <h1>Guessing Game<br />Guides<span>.</span></h1>
          <p>Play through a clue, peek at a hint, and see what gives the answer away.</p>
          <Link className={styles.button} href={`${blogPath(posts[0])}#practice`}>Try a movie clue <span aria-hidden="true">→</span></Link>
        </div>
        <Image src={coverPath("header")} alt="Three puzzle pals investigate clues in an open book." width={1440} height={810} unoptimized preload />
      </section>
      <section aria-labelledby="all-guides">
        <div className={styles.sectionTitle}>
          <h2 id="all-guides">Pick a guide</h2>
          <span>{posts.reduce((count, post) => count + puzzleCount(post.id), 0)} practice puzzles</span>
        </div>
        <ul className={styles.grid}>
          {posts.map((post, index) => (
            <li key={post.slug}>
              <Link className={styles.card} href={blogPath(post)} prefetch={false} data-topic={post.id}>
                <Image src={coverPath(post.id)} alt={post.alt} width={1200} height={675} unoptimized loading={index < 3 ? "eager" : "lazy"} />
                <div className={styles.text}>
                  <div className={styles.byline}><span>{post.topic}</span>{puzzleCount(post.id)} puzzles</div>
                  <h3>{post.title}</h3>
                  <p>{post.summary}</p>
                  <div className={styles.read}>Read guide <span aria-hidden="true">→</span></div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
