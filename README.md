# vatag

vatag checks Markdown files for bare URLs that are not wrapped in link syntax: a small TypeScript CLI tool with no dependencies that exits non-zero when it finds any.

Finds http, https and www. addresses in Markdown prose that are not inside a link, an autolink, a reference definition or code.

## Install

Clone `https://github.com/gomyx/vatag` and run the tool from that folder. It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.md
```

Pass several files at once, or `-` to read standard input. To call it from your own code, import `check` from `index.ts`: `check(text)` returns an array of `{ line, message }` objects.

## What it checks

- A URL written as plain text, such as `see https://example.com/docs`.
- A `www.` address written as plain text.
- URLs in `[text](url)` links, `<url>` autolinks, reference definitions, HTML attributes and code are skipped.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.md` file in this repository prints:

- `sample.md:3: bare URL https://example.com/docs; write <https://example.com/docs> or [text](https://example.com/docs)`
- `sample.md:5: bare URL www.example.org/files; write <https://www.example.org/files> or [text](https://www.example.org/files)`

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when vatag finds bare URLs that are not wrapped in link syntax in your Markdown files, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. vatag only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

CommonMark does not turn a plain URL into a link; only GitHub's extension does. A bare URL that renders as a link on GitHub stays plain text on many other sites and tools. Wrapping the address in angle brackets makes it a link in every CommonMark renderer. Trailing punctuation such as a full stop is not counted as part of the URL.

## Limitations

It reads line by line, so a link split over two lines may be reported.

## License

MIT. See [LICENSE](LICENSE).
