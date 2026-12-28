import { About } from './home/About';
import { Ai } from './home/Ai';
import { Contact } from './home/Contact';
import { Hero } from './home/Hero';
import { Projects } from './home/Projects';
import { Work } from './home/Work';
import { usePortfolioMotion } from './usePortfolioMotion';

export function Home() {
  usePortfolioMotion();

  return (
    <main id="main-content" tabIndex={-1}>
      <Hero />
      <Work />
      <Ai />
      <Projects />
      <About />
      <Contact />
    </main>
  );
}
