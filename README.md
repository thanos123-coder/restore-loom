# Restore Loom

Find a mutually consistent recovery point across independent exported service snapshots.

An operator needs to rehearse restoring two services. A consumer snapshot recorded offset 15, but the newest surviving producer image contains only 12. An older consumer snapshot may fit.

## Rehearse losing each selected image

Added best consistent recovery alternatives after each single selected image is lost. In the sample only p1 and c1 work together. Neither image has a compatible replacement.

Each fallback now lists the before and after image IDs and times of every service that must switch.

![Restore Loom offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `fallbacks` in Results. Check which selected images have no complete alternate set. For the others, read the replacement, the oldest surviving timestamp and the full set of image IDs to rehearse together.

Filter rollback by the lost image to review correlated changes before a rehearsal.

Each trial loses one file and preserves every service. Completeness depends on the read offsets supplied. One image loss is modeled at a time. Rechecking the replacement set is necessary after any additional loss.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**A newer feed image arrives** — Add feed image p2 at time 7 with offset 16. Both index images now work with p2, giving three valid pairs overall, and the newest pair p2 and c2 wins.

Choose **Compare examples** to load the second case and inspect `selected`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Compare whole event offsets across services. A newer consumer image may depend on events absent from the newest available producer image.

## Input reference

- **`images`** · id names the image, service identifies its owner, time is its timestamp and offset is its own last published sequence.
  
  Headers — `id`, `service`, `time`, `offset`
- **`reads`** · image refers to a consumer image, producer names another service and through gives its highest consumed offset.
  
  Headers — `image`, `producer`, `through`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `selected` · 2 sample rows
- `newestConflicts` · 1 sample rows
- `rollback` · 0 sample rows
- `fallbacks` · 2 sample rows

First row of `fallbacks` from the included example

```json
{
  "service": "feed",
  "lost": "p1",
  "status": "no valid replacement",
  "replacement": "",
  "oldest": "",
  "set": "",
  "otherChanges": ""
}
```

Give reviewers a proposed cut and newest-set conflicts. Model the loss of a chosen image and check whether any consistent alternative remains.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv fallbacks
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace images=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `restore-loom --demo`. Remove it with `npm uninstall --global restore-loom`.

## Method and limits

Choose one image per service in a bounded Cartesian search. Discard combinations with an unmet read. Maximize the oldest selected time then total timestamps. Show concrete conflicts in the independent newest selection.

A necessary event constraint is not proof of recoverability. Metadata cannot verify bytes, schemas or restore procedures.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
