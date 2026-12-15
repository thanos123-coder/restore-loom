# Restore Loom

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Find a mutually consistent recovery point across independent exported service snapshots.**

## Who would open it

An operator needs to rehearse restoring two services. A consumer snapshot recorded offset 15, but the newest surviving producer image contains only 12. An older consumer snapshot may fit.

## Rehearse losing each selected image

The newest mutually consistent image set may depend on one irreplaceable backup. A count of valid combinations does not reveal whether all of them require the same image. An operator needs to know which second copy to verify first and which fallback to rehearse.

Added best consistent recovery alternatives after each single selected image is lost.

Select `fallbacks` in **Results**. Check which selected images have no complete alternate set. For the others, read the replacement, the oldest surviving timestamp and the full set of image IDs to rehearse together.

**Worked example** — In the sample only p1 and c1 work together. Neither image has a compatible replacement.

## Research and comparison

* [Chandy and Lamport · Distributed snapshots](https://lamport.azurewebsites.net/pubs/chandy.pdf) — A global snapshot must account for process states and communications. Combining the latest records from each process independently can be misleading.

* [Apache Flink · Stateful stream processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/stateful-stream-processing/) — Recovery uses consistent snapshots of state and stream positions. A set of individually valid exports deserves a cross-service check before selection.

The existing offset test is a limited offline counterpart to coordinated recovery. It picks a best consistent candidate and shows newest conflicts. A second question is how much that candidate depends on one file remaining readable.

## Design and verification for version 0.2

Test losing each selected image in turn. Report whether any complete alternative survives, the replacement for its service, the oldest surviving timestamp and the other image choices required to make that replacement consistent.

For every service keep the two highest-ranked feasible sets with different images for that service during the existing product scan. Rank by newest minimum time and then total time. The runner-up using a different image is the best fallback when that service’s winner disappears. Retain all original service requirements, even for single-image services.

**Check this case** — The demo has only p1 and c1 as a valid pair, so losing either breaks the plan. Add a feed image with offset 15 at time 7. The fresh pair now includes c2, but losing the new feed must also roll the index back to c1.

The read-through metadata must be complete and monotone in the way the user intends. A compatible set under this model is not a verified restore, proof of durability or a full record of in-flight messages.

**Implementation limits** — Each trial loses one file and preserves every service. Completeness depends on the read offsets supplied.

## Follow-up review

Each fallback now lists the before and after image IDs and times of every service that must switch.

Filter rollback by the lost image to review correlated changes before a rehearsal.

**Regression case** — Losing a new feed image at time 7 can require the feed to move back to 5 and the index from 6 to 4.

One image loss is modeled at a time. Rechecking the replacement set is necessary after any additional loss.

## Alternate example · A newer feed image arrives

Add feed image p2 at time 7 with offset 16. Both index images now work with p2, giving three valid pairs overall, and the newest pair p2 and c2 wins.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `selected` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Compare whole event offsets across services. A newer consumer image may depend on events absent from the newest available producer image.

## Why build a separate tool

Check whether each consumer snapshot is compatible with the upstream offsets available in a proposed recovery set.

Try that task with [restic/restic](https://github.com/restic/restic) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`snapshot restore stars:>=1000`](https://github.com/search?type=repositories&q=snapshot+restore+stars%3A%3E%3D1000) returned 6 of up to 12 leads. [`consistent snapshots stars:1..999`](https://github.com/search?type=repositories&q=consistent+snapshots+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`images`** — id names the image, service identifies its owner, time is its timestamp and offset is its own last published sequence.

* **`reads`** — image refers to a consumer image, producer names another service and through gives its highest consumed offset.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Choose one image per service in a bounded Cartesian search. Discard combinations with an unmet read. Maximize the oldest selected time then total timestamps. Show concrete conflicts in the independent newest selection.

## What to do with the result

Give reviewers a proposed cut and newest-set conflicts. Model the loss of a chosen image and check whether any consistent alternative remains.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`images`** — `id` (string), `service` (string), `time` (number), `offset` (number)

* **`reads`** — `image` (string), `producer` (string), `through` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `valid`, `checked`, `status`.

* **`selected`** · 2 → 2 rows. `id`, `service`, `time`, `offset`.

* **`newestConflicts`** · 1 → 0 rows. `image`, `producer`, `through`, `available`.

* **`rollback`** · 0 → 3 rows. `lost`, `service`, `before`, `beforeTime`, `after`, `afterTime`.

* **`fallbacks`** · 2 → 2 rows. `service`, `lost`, `status`, `replacement`, `oldest`, `set`, `otherChanges`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

A necessary event constraint is not proof of recoverability. Metadata cannot verify bytes, schemas or restore procedures.

## Acceptance cases

Reading 15 from 12 rules out that pair. An exact boundary is allowed. No valid set yields an explicit unresolved status.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Older consumer needed
* Exact offset
* No valid combination
* A service cannot validate itself as a separate producer
* Require named services and whole event counts on both sides
* Unique consistent pair leaves no spare image
* Losing a feed may force a consumer rollback too
* Runner-up for each service agrees with independent re-enumeration
* Microsecond sums preserve the second recovery objective
* Rollback exposes the linked downgrade per lost producer

## Pilot before broader release

Compare simulated constraints with an independently reviewed recovery exercise and tally cross-service inconsistencies found.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
