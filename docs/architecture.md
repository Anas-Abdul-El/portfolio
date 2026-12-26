# Architecture

- **React with Vite, no backend.** The site has no data to store and no form to receive. After the client build, `scripts/prerender.mjs` renders the page to HTML, so it is readable before JavaScript runs.
- **Plain CSS with custom properties.** One global token file, one CSS module per component.
- **Raw WebGL2 for the hall.** It is one full-screen fragment shader plus one instanced draw call for the network, so Three.js would add weight without adding anything.
- **GSAP + ScrollTrigger** for headings. The camera follows native scroll position with its own smoothing.

```
src/
  main.tsx        browser entry; prerender.tsx is the build-time one
  content/        all copy and project facts
  components/
    scene/        shader, renderer, scroll-to-camera mapping
    sections/     Hero, Approach, Projects, Stack, Interests, Contact
    instruments/  one interactive piece per project
    ui/           shared pieces (opening headings, links)
  lib/            pure logic used by instruments, with tests
```

## Scene

- `shader.ts` ray-marches the hall into a texture and stores distance in the alpha channel.
- `network.ts` builds the connections as line segments in world space. `network-shader.ts` draws them at full resolution with the same camera, hidden behind walls by that distance.
- GSAP draws in each chapter's part of the network and sends a burst of traffic through it. The rest of the motion follows scroll and, with a mouse, the pointer.
- In dark reading sections nothing is drawn until the page or the pointer moves.
Sections carry `data-shot="name"`. `scene/shots.ts` holds camera position, exposure and grade per shot, and the renderer interpolates between the two nearest shots.

- Resolution adapts to measured frame time, and rendering stops when the tab is hidden or nothing changes.
- If WebGL2 is missing, still frames rendered from the same shader are used instead.

## Assets
Still frames of the hall (fallback and social image) are rendered from the shader. No stock imagery.
