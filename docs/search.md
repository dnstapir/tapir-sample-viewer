# Search specification

Code: `src/lib/search.ts`, `src/lib/searchScan.ts`, `src/search/SearchBar.tsx`, `src/search/SearchHelp.tsx`. `test/search.test.ts` has one test per row of the example table. Change the rules only with a decision in [backlog.md](backlog.md).

Client requirement: `label1` is the main target, full domain names (`www.svt.se`) work, and the user can pick which label columns to search.

## Options

Options take effect on the next submit.

- **Mode**: **Domain** (default) or **Columns**.
- **Match**: **Includes string** (default) or **Exact match**.
- **Columns** (Columns mode only): checkboxes `label0`–`label9`, default `label1`. With none checked, "Choose at least one column to search." shows at once (linked with `aria-describedby`) and submit does nothing. `label5`–`label9` are empty in the samples but stay selectable.
- **Extended search**: search all files instead of the selected one.

## Trigger

- Search runs on **Enter** or the **Search** button, never while typing. A new submit aborts the running one.
- The normalised query needs **2 characters**; shorter shows a validation message. An empty query in normal scope shows the file unfiltered.
- Changing file clears the result; query and options stay.
- While options differ from the last submitted search, "Options changed – press Search to update." shows below them. It is not a live region and not tied to the button (2026-10-19). Editing only the query does not show it.

## Normalisation

Trim and lowercase. Domain mode then strips one trailing `.` and one leading `www.` (`www` never occurs in the data, 2026-10-23); `a.www.svt.se` is unchanged.

## Domain mode

Labels are stored reversed: `label0` = TLD, `label1` = name, `label2`+ = subdomains.

1. Split the query on `.` and reverse it: last part → `label0`, next → `label1`, and so on.
2. **Includes string**: the leftmost typed label is a substring match, the others exact. Deeper labels are free, so subdomains match.
3. **Exact match**: all typed labels exact and the next deeper label empty.
4. No dot → `label1`; Exact match also requires `label2` empty (`<query>.<tld>`).

| Query                  | Match           | Predicate                                                        | Matches e.g.                         | Does not match             |
| ---------------------- | --------------- | ---------------------------------------------------------------- | ------------------------------------ | -------------------------- |
| `svt`                  | Includes string | `label1` ⊇ `svt`                                                 | `svt.se`, `svtplay.se`, `api.svt.se` | `svt.example.com`          |
| `svt`                  | Exact match     | `label1 = svt` ∧ `label2` empty                                  | `svt.se`, `svt.com`                  | `svtplay.se`, `api.svt.se` |
| `svt.se`               | Includes string | `label0 = se` ∧ `label1` ⊇ `svt`                                 | `svt.se`, `api.svt.se`, `svtplay.se` | `svt.com`                  |
| `www.svt.se`           | Includes string | same as `svt.se`                                                 | same as `svt.se`                     |                            |
| `svt.se`, `www.svt.se` | Exact match     | `label0 = se` ∧ `label1 = svt` ∧ `label2` empty                  | `svt.se`                             | `svtplay.se`, `api.svt.se` |
| `api.svt.se`           | Exact match     | `label0 = se` ∧ `label1 = svt` ∧ `label2 = api` ∧ `label3` empty | `api.svt.se`                         | `a.api.svt.se`             |

Empty parts (`.se`, `www..se`) and more than 10 parts are rejected.

## Columns mode

A row matches if any selected column contains the query (`label0` + `se` also finds `.sex`). With Exact match a selected column must equal it.

## Results and scope

Only matching rows are shown; sorting works on them, and row numbers are the original ones.

| Extended search | Query             | Shown                                                                   |
| --------------- | ----------------- | ----------------------------------------------------------------------- |
| Off             | empty             | Selected file, unfiltered                                               |
| Off             | ≥ 2 chars         | Matches in the selected file                                            |
| On              | empty / < 2 chars | "Enter at least 2 characters to search all files."; the table stays     |
| On              | ≥ 2 chars         | Matches from all files in one table with an extra **File** column       |

- The file selector is disabled while Extended search is checked, as an exception to "options apply on submit" (2026-10-19). Choosing a file afterwards clears the all-files result.
- Multi-file scans show "Searching file N of M…".
- Per-file metadata is loaded once and cached (`createDataSetLoader`), shared with the file selector.
- All files share one schema, so results are stacked.

## Help

The **(i)** button ("Help") opens a modal `<dialog>` (`popover` let Tab reach the page behind, 2026-10-19). Focus goes to the heading; Close is last. Esc, Close or a backdrop click closes it and returns focus to the button.

## Implementation

1. Scan only the label columns needed, one row group at a time, with `parquetReadObjects` (`rowStart` gives original row numbers). Keep matching row indexes, drop values.
2. `filteredDataFrame(df, indexes)` maps view rows to source rows; other columns load lazily. Extended search stacks per-file views with `concatDataFrame` and adds the `File` column. Wrap in `sortableDataFrame`.

hyparquet's `filter` is not used: no substring operator, it decodes all requested columns first, and it loses original row numbers (`hyparquet/src/read.js`). Min/max row-group skipping does not help on unsorted labels.

## Known limits

- Only `label0`–`label4` hold data in the samples, so domains with more than 5 labels cannot fully match.
- "Everything under `.se`" needs Columns mode with `label0`; in Domain mode `se` searches `label1`.
