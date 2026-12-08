import { Fredoka, Lilita_One } from "next/font/google";
import Link from "next/link";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import styles from "./blog.module.css";

const rounded = Fredoka({ subsets: ["latin"], variable: "--guides-rounded", display: "swap" });
const display = Lilita_One({ subsets: ["latin"], weight: "400", variable: "--guides-display", display: "swap" });

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${styles.shell} ${rounded.variable} ${display.variable}`}>
      <header>
        <nav aria-label="Site" className={styles.nav}>
          <Brand className={styles.brand} />
          <Link href="/#games">Games</Link>
          <Link className={styles.selected} href="/blog">Blog</Link>
        </nav>
      </header>
      <main className={styles.main}>{children}</main>
      <SiteFooter />
    </div>
  );
}
