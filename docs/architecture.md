# Architecture

- **Next.js App Router, statically exported.** No server code: the site has no data to serve and no form to receive.
- **Plain CSS with custom properties.** One global token file, one CSS module per component.
- **Raw WebGL2 for the hall.** It is a single full-screen fragment shader, so Three.js would add weight without adding anything.
- **GSAP + ScrollTrigger** for headings and the camera. Native scrolling is kept; only the camera is smoothed.

```
src/
  app/            layout, metadata, page, sitemap, robots
  content/        all copy and project facts
  components/
    scene/        shader, renderer, scroll-to-camera mapping
    sections/     Hero, Approach, Projects, Stack, Interests, Contact
    instruments/  one interactive piece per project
    ui/           shared pieces (opening headings, links)
  lib/            pure logic used by instruments, with tests
```

## Scene
Sections carry `data-shot="name"`. `scene/shots.ts` holds camera position, exposure and grade per shot, and the renderer interpolates between the two nearest shots.

- Resolution adapts to measured frame time, and rendering stops when the tab is hidden or nothing changes.
- If WebGL2 is missing, still frames rendered from the same shader are used instead.

## Assets
Still frames of the hall (fallback and social image) are rendered from the shader. No stock imagery.
