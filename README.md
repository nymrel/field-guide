# Nymrel Field Guide

[Open the Field Guide](https://fieldguide.nymrel.com/) · [Get the printable QR handout](Nymrel-Field-Guide.pdf) · [Explore 26 worked examples](https://fieldguide.nymrel.com/examples/)

Six free tools for everyday decisions. Try a worked example, change a number and see how the answer changes. No account required.

| Question | Example |
| --- | --- |
| [Will I finish before closing?](https://fieldguide.nymrel.com/window/) | Arrive at 4:50 PM, need 15 minutes, close at 5 PM. Five minutes short. |
| [How do we split the work?](https://fieldguide.nymrel.com/handoff/) | Four people can split 17 equal tasks into groups of 5, 4, 4 and 4. |
| [Which bid costs less?](https://fieldguide.nymrel.com/quotes/) | A $4,200 bid with $650 in extras comes in $150 above a $4,700 bid. |
| [What should I quote for labor?](https://fieldguide.nymrel.com/scope/) | Eleven hours at $90 per hour with a 15% buffer comes to $1,138.50. |
| [Do our hours agree?](https://fieldguide.nymrel.com/facts/) | Compare two statements and check how long ago they were confirmed. Different formats can need a second look. |
| [How do I describe my work?](https://fieldguide.nymrel.com/skills/) | Combine a real task, method and outcome into a résumé bullet. |

## For people

All calculations run locally in your browser. The website does not send form inputs to a server or include them in shared links. The hosting service still handles ordinary page requests. Copying a result puts your selected text on your clipboard. Related tools open separate websites. Verify times, costs and wording before acting.

[Report a problem](https://github.com/nymrel/field-guide/issues/new) with a fictional example, the expected result and the result you saw. Keep personal and customer information out of public issues.

## For developers and agents

Use Node.js 24. There are no runtime dependencies. From the repository root run the commands below.

```sh
node --test core.test.cjs
node build.cjs
node --test build.test.cjs
```

The build writes a static site to `dist/`. Publish only the files in the release manifest plus the manifest itself. Check the build ID and example results before promoting a change.

```js
require('./core.js')
console.log(FieldCore.run('window', {arrival:'16:50', close:'17:00', duration:'15'}))
```

[Tool catalog](https://fieldguide.nymrel.com/catalog.json) · [RSS](https://fieldguide.nymrel.com/feed.xml) · [Release checksums](https://fieldguide.nymrel.com/release.json)

All inputs are strings. Use a 24-hour clock on one day, ISO dates, whole tasks and minutes, and decimal amounts without currency symbols or grouping commas. Use zero explicitly when a known extra cost is zero. The comparison of hours uses wording only. It cannot verify whether a business is open.

## Optional interaction tests

With the site built, install jsdom in a temporary directory to run the simulated browser checks. These cover the examples, manual input, clearing, link privacy and delayed clipboard failures.

```sh
tmpdir=$(mktemp -d)
npm install --prefix "$tmpdir" --ignore-scripts --no-save jsdom@26.1.0
NODE_PATH="$tmpdir/node_modules" node ui.test.cjs
```

## Checking a release

Run `node release.cjs` after the tests to validate the checksums. The bundled social card is decoded from `share.png.base64` at build time. The site itself requires only the generated files.

For a static Vercel deployment, `node release.cjs files` prints the complete files array including the binary preview card. Before promoting a preview, pipe the provider's full list of file paths and UIDs to `node release.cjs check`. It verifies the exact file set and each byte digest. Check the public URL and test the examples again after promotion.

## Weekly practice

[Browse the 26 worked examples](https://fieldguide.nymrel.com/examples/). Each example can be printed or opened as an editable exercise. The homepage spotlights a different case each Monday in Pacific time, starting December 14, 2026. It cycles after week 26. Only predetermined public case identifiers are recognized. Changes you make are never added to a link.

## Live verification

After building, run `node --test core.test.cjs build.test.cjs check-live.test.cjs` and then `node check-live.cjs` against production. The live comparison expects the same published revision at every URL. A mismatch during a deployment can be temporary. Check the release manifest and retry after the deployment is ready.
