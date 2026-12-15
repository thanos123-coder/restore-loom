# Changes

## 0.2.0 · 15 December 2026

Added best consistent recovery alternatives after each single selected image is lost.

In the sample only p1 and c1 work together. Neither image has a compatible replacement.

Each fallback now lists the before and after image IDs and times of every service that must switch.

Losing a new feed image at time 7 can require the feed to move back to 5 and the index from 6 to 4.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Find a mutually consistent recovery point across independent exported service snapshots. Includes offline editing, example inputs, CLI, result exports and automated checks.
