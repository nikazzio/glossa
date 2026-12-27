---
title: Transcribing a document
---

# Transcribing a document

The Transcription Studio is the focused mode for writing and correcting a
document's text: viewer on the left, text in the middle, tools on the right.
It follows the same idea as Translation, applied to transcription.

## The Transcriptions catalogue

The **Transcriptions** area gathers the transcriptions of every workspace and
is organised like the Library: shelves on the right, search and quick filters
above the list, three views — list, covers, table — at the end of the title
row.

Each row shows the transcription name in italics and, below it, the
transcribed work: author, year, place and printer, title. When the name is the
work's own title, which is the name suggested at creation, it is not repeated.
At the end of the row are the workspace, the pages written out of the work's
total, the verified pages and the completion bar. A transcription with no
linked work has no total: it only counts the written pages.

The shelves are **All**, **Recent** (edited in the last 30 days), **Not
started**, **In progress**, **Verified** (every page verified), **No work**
(started from scratch) and **Archived**; archived transcriptions only appear
on their own shelf. Search looks at the name and at every field of the work.
Quick filters narrow by workspace, library and century of the work, with the
count next to each value; the list sorts by name, author, year, last edit or
progress, and groups by workspace or library.

Clicking a row opens the Studio. Hovering a row shows its commands: open the
work in the Library, rename — the name turns into a field, Enter saves, Esc
cancels —, archive or restore, delete. In covers and table view the same
commands are in the three-dots menu. Selecting several transcriptions at once
is not available yet.

## Creating a transcription

From the **Transcriptions** area, use the **+** command next to the title and give it a name.
You can also link it right away to a work already in the Library, searching
by title in the same dialog — optional: without it, the document has no
viewer, a single block of text. From a work's page in the **Library** you
can instead create a transcription directly from that digitization, with
the title already filled in. If the work has both images and a PDF on your
computer, choose which to start from; with only one copy available there's
no choice to make.

From a workspace **Overview**, the Transcriptions section shows only the
documents assigned to that workspace. Open one from the list or use the **+**
command to create one already assigned there.

## The viewer on the left, one text per page

A document created from a work's page in the Library shows the linked
digitization's page on the left, with zoom and panning — change page in the
viewer, and the text on the right changes with it: each page has its own
block of text and its own history. A document created from scratch in
Transcriptions has no digitization to show: a notice appears in place of the
viewer, not an error, and it stays a single block of text.

At the top, a document tied to a work presents it as the Library page does —
author, year, place, and printer above, title below — with the link out to the library's site.
On the right, the bin deletes the transcription after confirmation:
downloading, verifying, or archiving the work stay commands of the Library
page, not of the Studio.

## Writing and saving

Text saves after 30 seconds without changes. The indicator at the bottom
right, in the status bar as for translations, distinguishes unsaved text from
a save in progress, completed, or failed; its tooltip gives the time of the
last save. To save a version to the history right away, use the disk at the
top of the page, or **Ctrl + S** even while typing
on the page: the command stays off when there is nothing new to save, and the
version is created without a name — pin it in the history to give it one.
Changing page or leaving the Studio normally
saves pending text immediately. A forced shutdown before a save can lose the
latest edits.

When the text is ready, mark it as **verified** with the check next to the
page title: the text becomes locked, so an already-checked transcription
doesn't get overwritten by accident. You can return it to draft at any time
with the same command. When the check is off, its tooltip says why: empty
page, loading, or being read. If a save fails, the disk turns red and retries
it.

The page has two modes, in its right margin: **Write**, to edit the text, and
**Read**, to see it formatted. Below them are the text commands: note on the
selected passage, formatting and text size, copy.

While the viewer is still opening the chosen page, a veil covers the text
and history with a spinner in the middle: writing or restoring stay
disabled until the page is actually shown. If opening fails, a warning
appears in place of the spinner, with the same block.

## Switching source, images or PDF

If the work has both copies, two commands in the viewer's bar switch
between them. The PDF and its own extracted sequence stay synchronised when their page counts agree. On an independent scan, browse
it freely to find what you need, while the text pages through its own
arrows, which appear next to the page title only when text and viewer are
detached. Switching back to the main copy restores the link on its own. In a
narrow window the viewer's secondary commands — copy switch, detach, local
files only, open the page on the site — move into the three-dots menu;
paging, go-to-page and zoom always stay visible.

A third command detaches the link **regardless** of page counts, even
while staying on the main copy: handy for glancing at a different page
without moving where you're writing.

## Automatic page reading (OCR)

The reading command sits at the top of the right column, above the tabs, and
is visible from each of them: it has a connected AI model read the text of the
open page — the same mechanism already used for Translation, with providers and
keys already configured. Next to it you find the service and model that will
read the page and the cost of its last reading. Provider, model and prompt of
the document are chosen in the **OCR** tab. The command
appears disabled until the conditions are met: the page must belong to a
digitization linked to the document, and a provider and model that can read
images must be chosen, either for the document or inherited from the
workspace settings. The reason a command is disabled is always in its
tooltip.

Service, model, reasoning and temperature are chosen in the OCR tab. While the document follows the
workspace they are off, with the line “from the workspace”; the **customise for
this document** command makes them editable for this document only, and used
again brings the document back to the workspace. The model name above the tabs
opens the OCR tab.

The text that comes back enters the history as a normal revision, marked
"Automatic recognition": it never overwrites what's there, it stays
editable like any other version, and a later manual correction simply
creates the next revision.

The prompt that guides the reading belongs **to the document**: you edit it
from any page and it applies to every page of that document, but to no other.
A new document starts from the prompt chosen in the workspace settings, under
OCR, where you can also load one from the prompt library. To reuse a prompt in
another document, save it to the library from the edit command, then load it
there. The reset command brings the document back to the workspace prompt.

To change the prompt use the pencil: the text stays as a draft, even when you
switch tab, until you save it with the check (or **Ctrl + Enter**) or discard it
with the X (or **Esc**). Saving does not create a template. Next to the title you
read where the text comes from — default, custom, a template, a modified
template — and whether the draft is not saved yet. The book opens the
automatic-reading templates: you can use one, update it with the current text,
delete it (with a confirmation in the row) or save the text as a new template.

The model receives the page image and the prompt: Glossa adds no editorial rules
of its own, so the prompt decides line breaks, comments and page markers. With
**notes apart from the text** (see below) Glossa only adds the format of the
notes, before the prompt. The page number is not sent: the
library's printed numbering rarely matches the position in the scan and would
only confuse the reading.

After the prompt, the **Image sent** section has two dots; the name of the
choice and the size are in their tooltip:

- **optimised**: reduced to the long side chosen in Settings, Transcriptions
  tab (1500, 2000, 2500 or 3000 pixels), and recompressed. A smaller image is
  not enlarged;
- **copy on this computer**: the same image as the viewer, unchanged — the
  downloaded book's page, or the one saved in the cache while browsing online.
  Online it can be smaller than the optimised one, because the viewer asks the
  library for a ready-made size. If the copy is missing (cache emptied by its
  space limit, book only partly downloaded) the optimised one is sent.

Both choices send the image to the selected model.
The starting choice is in Settings; in the Studio you change it for the
session, without it being saved in the document. With the right panel closed,
the reading command stays under the reopen command.

If the page has already been read, Glossa asks before reading it again and says
how many notes from the previous reading will be replaced. The previous text
stays in the history.

While a page is being read its sheet is veiled and stays read-only, even
after a cancellation request, until the job actually stops.
Text you are still editing on another page is not replaced when reading finishes.
A gold label in the top row of the text column names the page being read, and stays visible even if you page
ahead in the meantime.

The reading starts in the queue, like a download: you'll find it in the
jobs panel while it runs, with the option to pause or cancel it the same
way. A passing problem — the service asking you to slow down, a connection
dropping for a moment — is retried on its own; a wrong key, a missing model or
an empty answer is not, because retrying would give the same answer. An empty
answer usually means the model found no text on the page. A reading that takes
longer than five minutes with a paid service also stops without restarting, so
you are not charged again: start it yourself, perhaps with lower reasoning.

Open the bottom panel and choose **Transcription log** — it only shows up
here, inside a transcription document, mirroring the Translation log you see
inside a project. Every reading leaves four rows: the start with provider and
model, the image that was sent with its real size, weight and origin (downloaded book, cache or library), the full prompt that
was sent (expandable row by row), and the outcome with duration, tokens sent
(and how many came from the cache), tokens received, estimated cost, the
number of the revision created and, with notes apart from the text, how many
notes arrived and how many could not be attached. Each row states these items in words, on a
single line. On top there are
search, filters by row type and by level, and grouping by page.

## Page notes

Transcription notes live in the **Notes** tab, on the right, apart from the
text: each note has a type, a text and, when it is about a passage, the
annotated passage. In the text, annotated passages are highlighted with a single
colour; hover one to read the type and the start of the note, click it to open
the note in the tab.

The types are **Emendation** (slip corrected, repetition removed, supplement),
**Doubt** (uncertain reading, in ochre), **Addition** (in the margin or between
the lines), **Correction** (in the witness: “corrected over”, “corrected from”),
**Typography** (small capitals, Roman numerals, titles), **Abbreviation**
(non-obvious, expanded) and **Note**, the generic one. The filter at the top of
the tab shows one type only, with the number of notes of each type.

The tab splits notes into three groups:

- **Page**: notes on the whole page, with no passage;
- **In the text**: in reading order;
- **To reattach**: in grey, notes whose passage is no longer in the text. A note
  is never lost: to reattach it, select the passage in the text and use the
  attach command on the note.

To write a note, select a passage in the text and use the note command in the
page margin, or **Ctrl + Alt + N**; the + command in the tab adds a note on the
whole page. On each note, on hover, you find find in the text, edit and delete.
A note also remembers which repetition of the passage it annotates, so a word
that appears several times stays attached to the right one. When you edit the
text by hand, notes follow their passages.

**Notes apart from the text.** In the workspace settings, under OCR, the switch
of the same name (on at first) has the model write every note as a footnote, in
standard Markdown, with its type and the quoted passage:
`[^1]: Doubt «et dixit» — uncertain reading`. After the reading Glossa removes
the notes from the text and moves them to the Notes tab. Matching the passage
tolerates differences in spacing, case and punctuation. A type Glossa does not
recognise becomes Note; a quoted passage that cannot be found goes among the
notes to reattach. Reading the page again replaces the notes from the previous
reading with the new ones; notes you wrote or corrected stay. The setting
applies to readings started after you change it.

## History and summary

The right column has four tabs — **Notes**, **History**, **OCR**, **Summary** —
and opens on Notes. Every save stays in that page's history: for each version
it shows who wrote it — manual correction, automatic recognition, or import
—, when, and whether it is the current or the verified version. The command on each history entry brings that version's
text back as a new save, without overwriting earlier versions, even after a
restore. Changing page changes the history shown, too.
You can consolidate any version and give it a name, which you can edit later.
Consolidated versions appear above ordinary saves without duplicating their
text. Remove a name to move a version back to ordinary history. You can
delete older versions one by one, or use **Clear history** to delete older
ordinary saves. Consolidated, current, and verified versions survive the
cleanup. The current and verified versions cannot be deleted: the command stays off
and its tooltip says why. Deleting a
version removes the ability to restore its text.

The **Summary** has three sections:

- **open page:** number, the library's page label if any, status, saved
  versions split between automatic reading and by hand; if the page was read
  automatically, how many times with the time of the last one and the page cost;
- **document:** transcribed and verified pages out of the total, progress, words
  and characters;
- **automatic reading:** completed readings and errors, pages read and how many
  were read again, tokens sent with the share taken from the cache, tokens
  received, estimated cost in total and per page read, average time per reading
  and models used.

The cost is an estimate with the discount for cached tokens, where known. It is
fixed when you start the reading, with the prices of that moment: later updates
do not change it. Readings without a saved cost use current prices.

## Current limits

Automatic recognition reads one page at a time, picked by hand in the
Studio: there's no command yet to read a range of pages in one pass, or to
read the whole document. It only works on digitizations linked through an
IIIF manifest — a single-file work (PDF) isn't supported yet. The model
doesn't yet receive the text of nearby pages as continuity context — only
the current page's image and the configured prompt. The viewer doesn't yet
have visual filters (brightness, contrast, inversion).
