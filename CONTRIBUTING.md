# Contributing

Contributions that improve reproducibility, statistical checks, documentation,
or portability are welcome.

Before opening a pull request:

1. run `npm test`;
2. do not replace or reformat files under `data/`;
3. keep the canonical benchmark question and denominators unchanged;
4. document any new tolerance with a direct precision argument;
5. avoid venue-ranking claims broader than the published sample.

For a suspected data correction, open an issue with the release version,
checksum, affected row or aggregate, and a minimal reproduction. Immutable
release files will not be edited in place; confirmed corrections receive a new
version.

