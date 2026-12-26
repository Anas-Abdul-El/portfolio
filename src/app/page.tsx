import { Scene } from "@/components/scene/Scene";
import { Approach } from "@/components/sections/Approach";
import { Contact } from "@/components/sections/Contact";
import { Header } from "@/components/sections/Header";
import { Hero } from "@/components/sections/Hero";
import { Interests } from "@/components/sections/Interests";
import { Projects } from "@/components/sections/Projects";
import { Stack } from "@/components/sections/Stack";

export default function Page() {
  return (
    <>
      <a className="skip" href="#content">Skip to content</a>
      <Scene />
      <Header />
      <main id="content">
        <Hero />
        <Approach />
        <Projects />
        <Stack />
        <Interests />
        <Contact />
      </main>
    </>
  );
}
