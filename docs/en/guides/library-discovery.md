---
title: Library and IIIF viewer
---

# Library and IIIF viewer

The Library contains sources added to your personal catalogue, their metadata
and workspace links. [Search](./source-search) has its own item in the left bar, under Home.
IIIF is the protocol used to describe and display many supported digital
copies: a manifest provides metadata, page order and image references.

## Catalogue structure

| Element | Purpose |
| --- | --- |
| Work | Bibliographic record with title, author, date, language and identifiers |
| Digitisation | Digital representation linked to the record, such as an IIIF manifest or PDF |
| Local version | Images from a digitisation stored in the file repository at a particular resolution |

The catalogue does not automatically merge works by title. Manifest identity
prevents the same source from being added twice. A digitisation may have
several local versions, including versions created by resizing images rather
than downloading them.

## Organisation

Every work looks the same in search results, in the catalogue, on its page, and
in the transcription Studio: author, year, place, and printer first, then the
title in italics, cut after two lines (one in headers) and readable in full on
hover. At the bottom, in small print, library, pages, and status. Early printed
books are recognised by who wrote and printed them, not by titles half a page
long.

The right-hand column holds the **shelves**, fixed ways of looking at the catalogue:
All, Recent (added or opened in the last 30 days), To download (not all on the
computer yet), Being transcribed (with a transcription not yet fully
verified), Not linked to a workspace, Archived. Archived works appear only on
their own shelf. Below are the **collections** and the **saved views**. Every
entry shows how many works it holds. The "+" next to each section heading opens
the name field where the new entry will appear: Enter saves, Esc or a click
elsewhere cancels. Deleting a collection does not touch its works.

Above the list, on its own line, the search looks at every piece of data about
the work — title, author, printer, place, notes, identifier — and below it the
**quick filters** narrow
the chosen shelf or collection by type, century (from the first year in the
date), language, library, download state and workspace. Each value shows how
many works it would have with the other filters already applied. The list
sorts by title, author, year, recently added or recently opened. A saved view
remembers the chosen filters: its "+" is enabled only when at least one filter
is on, and says why on hover. The view stays a filter and updates by itself as
new works come in.

The list shows as rows, covers or a **table**. Covers are all the same size:
when space runs out the title gets shorter, and two links are shown; the others
are counted ("+3") and listed on hover. The table has a column for
author, title, year, place and printer, library, pages and state (work and
download); author, title and year sort by clicking the header. With **Group**
the list splits by century, author, library or collection, with the number of
works next to each group; works without the value go into a group at the end,
and a work in several collections appears under each. View and grouping stay
as you leave them.

List and grid views show provenance, declared page count, work status and links.
**Details** opens a panel on the right: the data that identify the work, the
transcriptions and translations made from it, which open with a click, and the
copies, one line each with pages and disk usage. In the grid the card widens by
one place and keeps the height of the others; on the right edge it opens to the
left, so it stays where it was. In a single-column window the panel sits below. Downloaded resolutions are on the work’s page, under
**Digital copies**. An unavailable count is not equivalent to zero.
Collections group works without moving or duplicating them.

A work can belong to several workspaces and collections. Removing a link does
not delete the record or its files. At the bottom left of a row are the
commands to link it to a workspace and add it to a collection; at the top right,
on the first line, the other commands as icons named on hover, in three groups:
create a transcription | download, verify, reduce images, free space | archive,
delete. All of them appear on hover or when the row has focus. In the cover
grid and in the table the same commands sit in a menu. The small line also tells how far the work
has gone: being transcribed (a transcription not yet fully verified),
transcribed, translated.

### Several works at once

A click opens the work. With Ctrl (⌘ on the Mac) a click adds it to the choice
or removes it; with Shift every work between the last choice and the clicked
one is chosen, in list order; the check mark on the left of the row does the
same as Ctrl. While the choice is not empty, a bar above the list offers the
commands that apply to all of them: collection (a new one too), workspace,
download, archive or return to the catalogue. Archiving several works at once
does not offer to free space, as it does for a single work. Esc or the cross
clears the choice, which also clears when you change shelf or collection.

A row can be dragged onto a collection in the shelves column: the row goes in, or
the whole choice if the row is part of it.

## Work details

The detail view places the viewer alongside a panel with four sections:

- **Work:** bibliographic metadata, additional fields and technical references.
- **Digitisations:** registered copies, downloads and local versions.
- **Organisation:** workspace and collection links.
- **Notes:** notes about the work, saved automatically.

Title, author, date and language can be edited manually. Overrides are stored
separately from the original values and can be removed. **Resynchronise with
the library** retrieves fresh metadata and clears manual overrides **only for
the fields the library declares** in that reading: a correction on a field the
library does not provide is kept, along with notes and downloaded files.

## Reading pages

The viewer provides thumbnails, page-number navigation and zoom, and remembers
the reading position. It uses local images when available. Online reading
loads a page image first and may request higher-detail tiles as you zoom in.
Enlarging a local image does not increase its resolution.

A command in the viewer toolbar opens **the page you are looking at** in the
library's own viewer, where the address shape has been verified — today Gallica
and Internet Archive. The link to the whole work sits at the top of the item
page, next to the other commands.

The **Local file / Online file** indicator distinguishes repository files from
remote reading. Its tooltip provides the source, cache status and image
dimensions. Viewer caching is not a permanent download.

When local-only reading is enabled, missing pages display a notice and the
viewer does not request images from the library. This setting applies to the
open work and resets when it closes.

## Saving pages and managing versions

Saving the current page writes the bytes already displayed. It does not request
a new image at the configured resolution; the tooltip shows the actual
dimensions. Reading a partially downloaded version can fill gaps with pages
retrieved during browsing.

Gallica serves whole pages reduced: at most 1500 pixels wide, or half the scan when that is larger. In Digital copies, “Largest page” shows the pixels received. Zooming in the viewer, online, shows full detail.

Downloading a complete digitisation creates a background job. Changing download resolution asks for confirmation. Other downloaded resolutions are removed after the new download succeeds. Resolution policies are
described under [Storage and jobs](./storage-and-jobs).

## The PDF of the work

Some libraries, next to the images, offer the same work as a PDF. They declare
it in their manifest — on the root or on the sequence, depending on the version
of the standard — and that is where Glossa finds it: no addresses built by
analogy.

In **search results** the closed row says “PDF available” only when there is
one. The expanded row always states the full status — available, not
available, or not verified when the manifest could not be read — and adds the
declared pages and the pixel size of the first page,
the only hint about scan quality available before downloading. The manifest is
read once per work, only for rows on screen, at most two reads at a time, and
never for a result the catalogue already declares without a reproduction.

In Digital copies, the PDF entry shows library availability. For a file on this computer it shows its origin, page count and size. Use this entry to import or download a PDF, open it externally or remove it.

Use View to choose the local PDF, library images or extracted images. Extracted images follow the PDF’s numbering. The library scans may have different page numbers. Use the system reader for very large PDFs.

Stated limits: a PDF over 256 MB does not open in the built-in viewer and must
be read with the system application; for a password-protected or malformed PDF
the pages are not counted, and the record says so rather than inventing a
number. The page is drawn at a fixed resolution: magnified to the maximum it
looks less sharp than IIIF tiles.

Every check has a **deadline**: if the library is busy or does not answer, the
status stays “not verified” and you can try again. No wait is left hanging, and
a slow request does not block the others.

## Importing a PDF from the computer

When a library blocks automatic requests but the PDF can be downloaded from the
browser, the file is imported as a **new work**: import icon next to the Library
title, then choose the PDF. The dialog shows the file's pages and size, or says
it is not a readable PDF; the title is required, author, date, language and
library page are optional.

Together with the PDF you can choose the **IIIF manifest** saved from the
browser. Data read from the manifest count as the library's data; fields written
or changed by hand are corrections, as on the work page. The manifest can also
be loaded later from the work page: it fills in the library's data without
touching the corrections. Page labels from the manifest (for example «f. 1r»)
are used only when the manifest counts as many pages as the PDF.

The extraction limit is 512 MB. You can also attach a manifest that links directly to JPEG images. When its page count matches the PDF, its labels also appear on previously extracted pages.

The catalogue shows when the PDF is on this computer and counts extracted images separately. In a transcription started from the PDF, automatic reading uses the extracted image of the current page. If you remove the PDF after extracting pages, choose the same file to recover them. Glossa checks its fingerprint to preserve transcription links.

**Extract the pages** draws every page of the PDF as a JPEG image at the
resolution of the original scan. It is a queued job, with progress, pause and
cancel; relaunched after an interruption it restarts from the first missing
page, and a page that cannot be drawn is listed without stopping the others.
The import dialog starts it right away when the option stays on; otherwise it
starts under «Images extracted from the PDF» on the work page.

When the extraction is complete the work has an image copy that behaves like a
downloaded one: viewer, thumbnails, reduction and automatic reading. The
numbering matches the PDF. The PDF stays on the computer until you remove it.

Use the arrow beside a section title to collapse it. Each copy has its own technical data and manifest. Shared links appear at the end of Digital copies. Library images are enabled when the work has a registered online image sequence. A manifest imported with a PDF supplies metadata. Reading the PDF requires the local file. Extracted images require a local manifest and at least one page. Library images require a registered online sequence. The viewer can use local pages and request missing pages from the library when online reading is allowed.

Glossa opens images when available. The View buttons show which copies can be read. «Images extracted from the PDF» shows progress even when collapsed during extraction. The action stays visible and disabled after completion. Use View in Digital copies or in the header while another tab is open. When you read the PDF, Digital copies shows the current page and its extracted image, if present. Download resolution applies to library images. Recovery from the PDF skips manually excluded pages, which you can restore individually.

A PDF can also be imported into a work already in the Library that has none on
the computer, from the PDF row of its page.

Declared limits: imported copies make no network requests, so a page that was
not extracted stays missing and automatic reading stops with a message, at no
cost. A PDF protected by a password, malformed or larger than 512 MB is not
imported. Service pages that some libraries add at the start of the PDF are not
skipped.

## Archiving and deletion

| Action | Effect |
| --- | --- |
| Archive | Hides the work from the active catalogue and retains files; freeing space is a separate choice |
| Free space | Deletes downloaded images while retaining the record, manifest and thumbnails |
| Delete a local version | Removes only the selected version’s files |
| Delete the work | Removes the record, links, the files of **all** copies — images and document — and the associated cache. A translation created from that work must be deleted first: Glossa shows its name |

Deletion does not use a recycle bin. Destructive file operations require jobs
that could modify those files to finish or be cancelled; pausing them is not
sufficient.

## Limitations

Importing text from a PDF into a translation project remains a separate
feature: a transcription cannot yet be started from a document kept in the
Library. Advanced page management and multiple-page selection are incomplete.
Institutional download restrictions are not enforced automatically; consult
the source’s conditions of use.

On the item page, under **Digital copies**, the collapsible «Technical data»
section gathers every address of that copy — IIIF manifest, work page,
catalogue record, the open page in the library's viewer, the image of that page,
the library site — each marked by its own symbol, copyable and openable in the
browser. Long addresses read in full on hover.

The library's manifest can be requested there too: it is not dumped as it comes
— its address is right above for that — but read and shown as the library's
statement about the work, with page count, description, catalogue entries and
rights.

## Work data

The item page shows **every** field it knows about, including those the library
did not fill in: an empty field states that the information never arrived, and
from there you can write it yourself. Each row is corrected with the pencil and
keeps the library's original value, which stays readable and restorable.

The essential fields — title, kind of work, author, date, publisher, language —
are always in view. The rest is gathered into collapsible groups: content, copy,
provenance, rights and notes. The groups remember whether they are open, and
that choice applies across the whole Library.

The kind of work is chosen among the expected values, because the catalogue
filters rely on them. Fields holding several values — subjects, other
contributors, rights, provenance — are written on a single line separated by
«·», exactly as they are shown.


## Compare and merge

When you open **Copies**, Glossa checks each manifest that does not yet have a registered PDF. Use **Check PDF availability** to repeat the search. In the catalogue **Details**, copies of the same type have distinct numbers, with labels and provenance where available.

Select two works in any catalogue view and choose **Compare and merge**. Read their evidence side by side. A shared manifest identifies a declared digitisation. Each scan or PDF keeps its own pagination, including any extra service pages. Missing information is shown separately from differences.

Select the base record and the values to display. Manual corrections take precedence over library data. Choose between conflicting corrections. **Keep both** closes the comparison. **Confirm merge** combines collection and workspace links and opens the result. You can merge works even when their bibliographic details differ. If a job is using a copy, let it finish or cancel it in Jobs and retry.

Open **Copies** to find each PDF, downloaded or extracted sequence, its transcriptions and the original records. Click a table header to sort and click again to reverse the arrow. Missing values stay last. The page count is for the primary copy.
