# Home + Workflow Page — Product Spec

## 1. Overview

This page becomes the new first page of the local app.

It sits before:
- Atlas
- Scenario Lab

Its purpose is twofold:

1. **Landing page**
   - Introduce the project as a whole
   - Frame the artifact as an intentional interview-ready product, not just a set of pages

2. **Workflow page**
   - Visually showcase the process used to create the project
   - Present the workflow as a beautifully animated sequence
   - Demonstrate design taste, storytelling, and motion polish

This page should feel premium, elegant, and memorable.

It should make the user think:
“I’m not looking at a static interview deck replacement. I’m looking at a thoughtfully designed operating artifact.”

---

## 2. Page role in app structure

This should become the new default / first page of the app.

### Navigation order
1. Home
2. Atlas
3. Scenario Lab

### File expectations
Likely:
- `frontend/home.html` or make it the new `frontend/index.html`
- Atlas should remain reachable as its own page
- Scenario Lab remains its own page

The project should now behave like a small multi-page product.

---

## 3. Core page goals

### Goal A — Introduce the project
Communicate:
- what this project is
- why it exists
- why it was built this way
- what each page does

### Goal B — Showcase the workflow
Tell the story of how the project came to be:
- job description analysis
- targeted research
- NotebookLM synthesis
- park-walk learning loop
- Atlas creation
- Scenario Lab creation
- final meta page creation

### Goal C — Signal design and implementation taste
The page should demonstrate:
- visual hierarchy
- animation restraint
- elegant motion
- technical creativity
- narrative flow

---

## 4. Content source

The workflow content should **not** be hardcoded directly into the HTML or JS.

Instead:
- create a file called `my_workflow.md`
- load it dynamically at runtime
- parse it into workflow steps
- render those steps into animated workflow boxes / timeline elements

This allows easy editing later without changing frontend code.

---

## 5. Structure of `my_workflow.md`

The markdown file should contain the numbered workflow steps in sequence.

The frontend should parse it and render each numbered item as one workflow card / node / panel.

The markdown can remain simple and readable.

---

## 6. Information architecture

The page should have approximately these sections:

### 1. Hero section
Purpose:
- introduce the project
- establish tone
- explain that this is an AI Ops interview artifact built as an interactive local product

Suggested content:
- title
- short subtitle
- short framing paragraph
- CTA buttons:
  - Explore Atlas
  - Try Scenario Lab

### 2. Project overview section
Purpose:
- explain the three-page product structure

Suggested content:
- Home
- Atlas
- Scenario Lab

Each can be represented as elegant cards.

### 3. Workflow storytelling section
Purpose:
- become the visual centerpiece of the page
- render the contents of `my_workflow.md`
- use beautiful motion and sequencing

This is the signature section.

### 4. Closing / philosophy section
Purpose:
- explain why the project exists in this form
- frame it as an example of initiative and applied systems thinking

Could include a short statement like:
- “I could have made slides. Instead, I built a local product that reflects how I think, learn, and prototype.”

---

## 7. Design direction

## Overall vibe
Think:
- premium dark-mode product site
- elegant motion design
- high-end portfolio / product microsite
- restrained but memorable
- modern and technically sophisticated without becoming flashy

This page should feel more cinematic than Atlas and Scenario Lab, while still belonging to the same product family.

---

## 8. Visual style

### Color system
Should inherit the existing app’s dark premium theme:
- near-black or deep navy background
- soft panel contrast
- muted text
- one strong accent color
- one secondary accent if needed

### Typography
Use the same family as the rest of the app.

Type hierarchy should feel especially strong here:
- large hero title
- elegant section headings
- concise, readable body text
- visually distinct workflow step titles

### Motion
Motion is especially important here.

Animation goals:
- smooth
- elegant
- flowing
- sequential
- “alive” but not noisy

Avoid:
- gimmicky particle explosions
- overly playful animation
- excessive delays
- motion that hurts readability

---

## 9. Hero section requirements

The hero should clearly communicate:
- this is an AI Ops interview project
- it includes an Atlas and a Scenario Lab
- it was built through an intentional workflow

### Hero content
Suggested structure:
- eyebrow label
- main headline
- subheadline / project framing
- short paragraph
- CTA buttons
- subtle animated background treatment

Possible themes:
- “From research to system design”
- “A living AI Ops interview artifact”
- “Not slides. A product.”

---

## 10. Project overview section requirements

Showcase the three pages as product modules:
- Home
- Atlas
- Scenario Lab

This can be done as a 3-card grid.

Each card should include:
- page name
- one-line explanation
- optional subtle iconography or visual motif

This helps visitors understand the app before they dive in.

---

## 11. Workflow storytelling section requirements

This is the centerpiece.

It should dynamically load `my_workflow.md` and render each numbered step into a beautifully animated visual sequence.

### Rendering options
Acceptable options include:
- animated timeline
- vertical story rail
- connected floating cards
- alternating step layout
- scroll-reveal workflow blocks
- path-like journey visualization

Preferred outcome:
- polished
- cinematic
- readable
- elegant
- clearly sequenced

### Required behavior
- fetch or load `my_workflow.md`
- parse numbered items into ordered steps
- render each step as a visual card/block/node
- animate cards into view
- include subtle connective design between steps

### Nice-to-have
- staggered reveal
- line/path that visually progresses
- hover state that deepens the card
- active scroll section highlighting
- subtle parallax/layering

---

## 12. Workflow content expectations

The workflow steps are:

1. I took the job description, read it, and annotated it, breaking it down into pieces of either things I knew, big concepts I wanted to connect, or stuff I wanted to deep-dive upon.
2. For the big concepts and deep dives, I started individually spinning up ChatGPT deep researches that came back with investigated sources. Examples include Systems Thinking for Social Change, ITIL and ISO. Also, a bunch of technical terms I wasn't entirely familiar with.
3. I took each of these deep dives and fed it into a NotebookLM, asking it to create Slides, Podcasts and Quizzes.
4. I took to walking in the park by my house for about three hours while I listened to the podcasts, saw the slides, did some quizzes, asked for more podcasts on the things I felt I hadn't gone deep enough, and started thinking of what I might prepare for this interview.
5. I settled on Atlas first, which is why Atlas became the first element of the website.
6. From here, you have the full context. Scenario Lab came next, and finally, this webpage here.

The wording can live in `my_workflow.md`, not in the page code.

---

## 13. Technical behavior

### Dynamic loading
The workflow content should be loaded dynamically from `my_workflow.md`.

This means:
- frontend code reads the markdown file
- parses numbered steps
- converts them into structured step data
- renders them into the workflow section

### Why this matters
This allows easy editing:
- update `my_workflow.md`
- refresh page
- workflow visuals update automatically

### Local serving note
Because markdown is fetched dynamically, the frontend should be served through a simple local server rather than relying on opening via `file://`, if needed.

---

## 14. Navigation requirements

The page should include the shared top navigation used across the app.

Navigation items:
- Home
- Atlas
- Scenario Lab

The active page should be visually highlighted.

If this page becomes the new `index.html`, Atlas may move to:
- `atlas.html`

or another equivalent structure.

The code should reorganize navigation cleanly rather than hack this in.

---

## 15. Interaction requirements

### Required
- smooth page-load animation
- hover feedback on cards/buttons
- scroll reveal for workflow steps
- clear CTA buttons to Atlas and Scenario Lab

### Optional
- animated background gradient / glow
- sticky mini-nav anchor for workflow section
- subtle connective line animation between workflow cards

---

## 16. Content tone

The page copy should feel:
- sharp
- thoughtful
- modern
- understated
- confident

It should not feel:
- cheesy
- overly self-congratulatory
- startup-bro flashy
- verbose

---

## 17. Implementation priorities

### Phase 1
- create page
- wire navigation
- add hero
- add project overview cards
- dynamically load `../data/my_workflow.md`
- render steps as a clean timeline/cards

### Phase 2
- add refined animations
- improve flow/spacing
- add subtle connective visual treatment
- polish transitions and loading states

### Phase 3
- tune typography and section pacing
- improve storytelling feel
- add one tasteful signature animation if useful

---

## 18. Quality bar

The page should feel like the polished front door to the project.

It should:
- elevate the whole app
- explain the project elegantly
- make the workflow itself feel intentional and beautiful
- showcase strong web/product taste

If done well, this page should create the “wow” moment before the interviewer even reaches Atlas or Scenario Lab.