import { useRef } from 'react';
import { About } from './home/About';
import { Ai } from './home/Ai';
import { Contact } from './home/Contact';
import { Hero } from './home/Hero';
import { Projects } from './home/Projects';
import { Work } from './home/Work';
import { usePortfolioMotion } from './usePortfolioMotion';

export function Home() {
  const main = useRef<HTMLElement>(null);
  const headline = useRef<HTMLSpanElement>(null);
  usePortfolioMotion(main, headline);

  return (
    <main id="main-content" ref={main} tabIndex={-1}>
      <Hero headline={headline} />
      <Work />
      <Ai />
      <Projects />
      <About />
      <Contact />
    </main>
  );
}
