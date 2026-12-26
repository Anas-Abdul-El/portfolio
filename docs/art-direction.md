# Art direction

## Three concepts

### 1. Monolith (chosen)
One continuous camera move. You arrive in pale fog in front of a black slab with a slit of light, pass through it, travel the hall inside, and come out the other side. The visitor makes the trip a request makes: from the surface into the part nobody sees, and back.
- **References:** the fog and scale of *Arrival*, the interiors of *Blade Runner 2049*, Brutalist halls.
- **Type:** Anybody, a variable face with a very wide width axis. Headings open from narrow to wide, like the slit.
- **Color:** fog `#C6CCC8`, ink `#14191A`, tungsten `#FFD6A1`, and one grade per project: petrol, oxblood, moss, indigo.
- **Motion:** scroll is the camera. Nothing else competes with it.

### 2. Strata
The page is a core sample drilled through a system: interface, API, cache, tables, disk pages. Each layer has its own texture.
- **References:** geological survey plates, *Annihilation*.
- **Type:** condensed grotesque with survey-style annotation.
- **Color:** ochre, slate, chalk.
- **Motion:** vertical descent with parallax between layers.

### 3. Plate
Astronomical glass plates: black stars on white, hand annotation, projects as catalogued objects.
- **References:** Harvard plate archive, *Contact*.
- **Type:** old-style serif with handwritten notes.
- **Color:** silver, white, one ink blue.
- **Motion:** slow drift, loupe on hover.

## Why Monolith
Strata explains architecture well but reads like an infographic. Plate is beautiful but says nothing about backend work. Monolith has a single image people remember, starts in daylight where most developer sites start in black, and its story is the subject: going inside to see how it works.

## Rules
- One spectacle: the hall. Interface elements stay plain.
- Each project gets an instrument that runs its real logic, not a picture of it.
- Light always comes from ahead of the camera.
- No skill bars, badges, card grids, decorative labels or glow.
- With reduced motion the camera holds still and each chapter gets a fixed frame.

## Experiment: the hall made of code

Branch `experiment/code-theme`. Same camera move, at night, and drawn through source code.

- The background text is real: excerpts from the repositories on the page, in `src/content/code`. It changes with each project, and the bar at the bottom names and links the file.
- The hall is rendered to a texture, then shown through a page of syntax-colored code. Text is bright where the scene is bright, and fades where page copy sits.
- **Type:** Martian Mono for headings and interface, Atkinson Hyperlegible Next for reading.
- **Color:** night blue `#0B1020`, paper `#E3E9F5`, string amber `#FFCB8B`, with one syntax color per project.
