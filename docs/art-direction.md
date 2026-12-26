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

## Living infrastructure

The hall is a machine. Each part shows an idea from the project beside it.

| Where | What it is |
|---|---|
| The slab | One enormous server, with services in the fog wired to it |
| The hall | Racks, with cable runs overhead and lines in the floor |
| AcadPath | A browser window streaming into a window inside it |
| AcadPath v2 | A series of gates. Some requests pass, some end there |
| Bookstore API | Database columns, with a B-tree hanging between them |
| Multi-Vendor Order API | One order splitting into several |
| Contact | More services on the horizon, already connected |

Lines are thin, right-angled and mostly still, like a system diagram. Only the packets are bright, and they use the same amber as the light in the slab. No code rain, no circuit boards, no neon.
