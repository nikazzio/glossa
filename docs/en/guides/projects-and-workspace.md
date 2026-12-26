---
title: Workspaces and projects
---

# Workspaces and projects

A workspace defines the organisational scope of projects and language resources.
A translation project belongs to one workspace and can contain several pipelines,
each with its own configuration and results.

## Data scope

| Scope | Contents |
| --- | --- |
| Application | Credentials, provider connections, preferences, source catalogue and background jobs |
| Workspace | Projects, links to works and glossaries, phrase memory and local terminology overrides |
| Project and pipeline | Source text, languages, stages, prompts, assigned glossary, chunks, translations and review data |

Works and glossaries can be linked to multiple workspaces without duplicating
their data. Editing a shared entry and applying a workspace override are separate
operations. An override leaves the original entry intact; creating a copy
produces an independent glossary.

## Creation and saving

You can create projects from a workspace page or the **Translations** area:
the «+» next to the Translations title opens a window asking for the name, the
workspace and, optionally, the file to translate, in the same formats as the
editor import. The file is read as soon as you choose it: if it cannot be read
(a scanned PDF with no text, a file not in UTF-8) the reason appears under the
field and nothing is created. **Create** opens the translation in the editor
with the import preview, where you choose languages and chunks; closing the
preview leaves the translation empty, and you can import the file later from
the editor. Under **Source book and version** the row shows the chosen book title
(truncated; the full title and copy appear in the tooltip): the book icon opens
a searchable list (search by title or copy) where each entry shows the title
and, below it, the copy; the X removes the book. The window does not widen with
long titles.

The import preview is the app’s standard window, large and almost full height.
At the top, the file name and title. On the left, in a column that scrolls on
its own: **Languages of the work** (Source, then Target), **Model** (provider and
model) and **Splitting into chunks** (automatic splitting, headings for
Markdown, carrying trailing short blocks, size presets, recalculate). On the
right, the word, paragraph and chunk counts, the choice between card view and
chunk view (small round icons) and the chunk preview at full height. At the
bottom, the result of the word-count check, Cancel and Import. A workspace’s name, description and icon identify it throughout
the application.

## The Translations catalogue

The Translations area gathers the translations of every workspace and is laid
out like the [Transcriptions catalogue](./transcription#the-transcriptions-catalogue):
shelves on the right, search and quick filters above the list, three views
(list, covers, table).

- **Row**: name in italics, below it the names of the source and target languages, then
  workspace, translated chunks out of the total, verified chunks and the
  completion bar, green when every chunk is verified.
- **Shelves**: All, Recent (edited in the last 30 days), Not started (no
  chunk translated), In progress, Verified (every chunk verified).
- **Quick filters**: workspace (kept when you leave the page and come back)
  and language pair; sort by name, last edit or progress; group by workspace
  or language pair.
- **Row commands**: rename and delete; in the cover and table views they sit
  in the three-dot menu. Clicking a row opens the editor.

Current limits: the counts cover the project's first pipeline, the one the
editor opens; a translation records the book chosen when it is created, but not
the transcription it starts from. There are no commands to open or change the
linked book, no library or century filters and no archiving.

A translation saves itself shortly after the last edit, always as a whole:
source text and every chunk. During automatic translation saving waits for
the end, because the pipeline saves by itself. The status bar, bottom right,
distinguishes unsaved changes, saving, saved and error; its tooltip gives the
time of the last save and, after an error, the reason.

To save right away there is the disk at the top of the translation page (on
the source page when only the source is open), or `Ctrl + S`, which also works
while typing on the pages. The disk also writes a version to the
[history](./document-pipeline#chunk-history) of every changed chunk. It is
off when there is nothing to save and no new version to write, and during
automatic translation; if a save fails it turns red and clicking it
retries.

Leaving the translation — back to the catalogue, main bar, path at the top,
switching workspace — saves before closing. If that save fails, the
translation stays open with the error in view: no edit is lost by leaving. One
limit remains: closing the Glossa window an instant after the last edit can
lose it.

## Left bar

The left bar holds navigation: at the top Home and Search, then the areas in
working order (Library, Transcriptions, Translations, Analysis, with Statistics
under it) and finally the workspaces, with the plus to create one. A rule
separates each group; an item’s explanation appears on hover.

At the bottom is the general menu: save all, general language resources,
settings, help and interface language. It is always available, even without
an active workspace.

The icon at the top collapses the bar: the item icons and the general menu
remain, and a click opens the page without expanding it. The Glossa mark at
the top expands it again.

## Areas and their ink

Library, Transcriptions and Translations each have their own ink — petrol,
sepia and indigo — so you can tell them apart at a glance: the area icon in the
left sidebar and a short rule under the large title.
Catalogues and Analysis share the same background; text pages and previews
keep a dedicated reading surface. State colours stay the same in every area: green marks what
is selected or active, red errors, ochre cautions, gold running jobs.

Dialogs and menus share the same background; panels, fields and hovered rows use consistent colours across screens.

## Home

Glossa opens on Home. At the top is the search field: on confirming,
[Search](./source-search) opens with the results, which never appear on Home.
Earlier searches reopen from the Searches tab in Search.

Home shows work in progress with what is left, recent works,
transcriptions and translations, items requiring attention (including failed
jobs), jobs by status and one line with this month's work; the command next to
it opens Statistics. Expanded and collapsed
sections retain their state. The workspace filter applies to the relevant
summaries; jobs remain global. A section that cannot load its
data displays an error rather than a zero count.

The cards can be arranged as needed: the handle to the left of the title drags a
card higher, lower or into the other column, and the chosen arrangement is
remembered. The full job list sits to the right of Home, grouped by
day, in a column that can be resized and closed.

## Analysis: Statistics

Analysis opens Statistics; the same item sits under Analysis in the left bar.
Choose the period (30 days, 6 months, all) and the workspace at the top.

- **Forecasts**: how many working days are left to finish each work, and for
  translations how much it costs to finish.
- **Work rhythm**: a calendar of the last 26 weeks.
- **Spend**: per month, between translation and OCR, with the month-end
  estimate.
- **Most used models**, **Quality by model**, **OCR accuracy**, **Speed and
  reliability**, **Tokens and cache**.
- **Memory and languages**: saved phrases and translation languages.
- **Glossaries**: how closely translations follow each glossary, entries never
  found in the texts and terms translated differently by different glossaries.

**How the figures are computed**

- *What is left*: the app looks at what you did on the days you worked on that
  text and simulates the rest of the work many times. It shows the central (median)
  number of working days and a range. At least 3 working days are needed.
- *Cost to finish*: the same estimate the Studio shows before running the
  pipeline, on the remaining chunks.
- *Costs*: recorded call prices, falling back to the app's price list.
  They do not replace the provider's invoice.
- *Percentages*: they come with a range, where the true value most likely
  lies. With few cases the range is wide.
- *OCR accuracy*: how many characters you had to change by hand, out of the
  total.
- *Glossaries*: a term is followed if the translation uses the form written in
  the glossary. A plural or another form counts as not followed.

With too little data a card shows "Not enough data" instead of a number.

Failed jobs remain in Needs attention beyond 24 hours. Month and calendar
boundaries follow the computer's time zone. Chart columns also reveal their
breakdown on keyboard focus.

Costs use the recorded call price, falling back to the price list. Missing
prices make total spend and projections unavailable; charts show known costs
only. Cost per 1,000 words includes chunks completed in the selected period
and all their recorded calls. Glossary conflicts compare the same language pair.

## Moving and archiving

In a workspace overview, each translation and transcription has commands to
rename it, move it to another workspace and delete it after confirmation.

Moving a translation changes the workspace that supplies its resources without
altering the text. Phrases extracted from that translation move with it.
Recorded costs and operations remain attributed to the workspace where they
occurred, and the move is recorded in the history.

Archiving a workspace removes it from the active list while preserving its
contents. The deletion dialog offers archiving, transferring the contents to
another workspace, or deleting them. Linked works and glossaries remain in
the global catalogue. Deleting projects removes their translation data.

## Backups

A [backup](../reference/backup-and-restore) covers the application as a whole.
It is not an interchange format for a single workspace, and restoring one
does not merge its contents with existing data.
