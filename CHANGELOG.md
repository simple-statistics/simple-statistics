# Changelog

## 8.0.1

### Patch Changes

- 70cab3f: Fix prototype pollution issue in bayesian classifier
  
  Detected by João Pereira, calling BayesianClassifier with objects with `__proto__` properties can create prototype pollution. This PR switches to objects with null prototypes.
  
  This only affects you if you're using BayesianClassifier with untrusted data.
  
  ```ts
  const { BayesianClassifier } = require("simple-statistics");
  const record = JSON.parse('{"__proto__":"isAdmin"}'); // e.g. one training record from a request body
  new BayesianClassifier().train(record, "spam");
  ```
- 361180e: Do not mutate the input array in `permutationsHeap`.
- 20c4b12: Avoid overflow when interpolating between finite extreme values in `quantileSorted`.

## 8.0.0

### Major Changes

- d3b45a0: Stop downleveling to ES5 in distributed builds
  
  For a long time, simple-statistics has been compiled down to ES5,
  an ancient version of JavaScript, in order to support very old browsers
  like Internet Explorer. This cost a tiny bit of performance and size,
  and it required an additional development dependency.
  
  Internet Explorer is nearly extinct - global usage of IE 11 is at 0.21%,
  and it's time to drop that dependency and the step. So this release
  does not transpile down. It's very unlikely that this will affect anyone,
  but if you are still deploying to IE11 users, you'll need to transpile
  on the application side after this release. The vast majority of users
  will not need to do anything.
- 2ed0e96: fix: `quantileRank` and `quantileRankSorted` now throw on empty input instead of returning `NaN`. Every other function in the library rejects empty input with an error, so the `NaN` propagated silently through downstream arithmetic rather than surfacing at the call site. This is breaking for callers that relied on the `NaN` return.
- 3efbc0b: Fix `minSorted`, `maxSorted` and `extentSorted` silently returning `undefined` (or `[undefined, undefined]`) for empty input, instead of throwing like every other sample-size-sensitive function in the library. `min([])`, `max([])` and `extent([])` already throw `"... requires at least one data point"`, and so do the other sorted-input functions, `modeSorted([])` and `medianSorted([])`; the three fixed here were the only ones that did not. Their `.d.ts` declarations already promised `number` and `[number, number]`, never `undefined`, so the old behavior also contradicted the shipped types. This is breaking for any caller relying on the old `undefined` return.

### Minor Changes

- fb2d9ad: Add `ckmeansBreaks(x, nClasses)`, returning Ckmeans clustering results as class breaks in the same `[min, ...breaks, max]` shape `equalIntervalBreaks` uses, so the two are easy to compare. Requested in #273: `ckmeans` itself returns clusters, which is inconvenient when the caller only wants break positions for choropleth-style classification.
- b5f6c6c: Add `reservoirSample`, which draws `k` items uniformly at random from an iterable of unknown length in a single pass using O(k) memory. It implements Algorithm L (Li, Kim-Hung, 1994), which skips ahead to the next item that will replace one in the reservoir instead of considering every item.

### Patch Changes

- d9193da: Return zero silhouette values for coincident points in different clusters instead of `NaN`.
- d287f0b: Refine `inverseErrorFunction` with Newton's method. It returned only the Winitzki approximation, whose round-trip error through `errorFunction` reaches 3.3e-4 against a test tolerance of 4e-4. `probit`, which is built on it, was correspondingly coarse: `probit(0.975)` returned 1.9572 where the standard normal quantile is 1.9600, and the error grew to 1.0e-2 at `probit(0.999)`. Two Newton steps against `errorFunction` bring the round trip to 8.3e-8 and `probit` to within 5.7e-8 of the published quantiles.
- 1af354f: Fix JSDoc that describes the wrong thing. `chiSquaredGoodnessOfFit` said it returned a number, but it actually returns a boolean. `combinations` and `combinationsReplacement` said they returned permutations, and the replacement version said _without_ replacement. This is not a functional change, just fixing incorrect docstrings.
- f52890d: Updated min, max and extent to return NaN if the input contains NaN. This also fixes the result changing depending on where the NaN is in the array.
- f364089: Respect an explicit zero right bound in quickselect so a one-element range does not rearrange the rest of the array.

## 7.12.1

### Patch Changes

- 714d22a: Fix `jenks` putting the same data in different classes when every value is shifted by a constant. `jenksMatrices` accumulated over raw values and computed variance as `sumSquares - (sum * sum) / w`, which cancels away almost all significance at timestamp magnitudes. On 12 consecutive millisecond timestamps `jenks` split 7/3/2 where the same values with the offset removed split 4/4/4. Values are now shifted by the median before accumulating, as `ckmeans` already does.
- 2c1e374: Add explicit file extensions to declaration imports for TypeScript NodeNext module resolution.
- a7b0357: Preserve NaN results in scaledRootMeanSquare when the other input values are zero or infinite.
- d3e92a6: Fix `weightedMean` losing precision that `mean` already corrects for. `mean` computes its sum through the Kahan-Babuska algorithm in `sum.js`, but `weightedMean` accumulated `x[i] * weights[i]` in a plain loop with no compensation, so the two disagreed whenever the weighted values suffered catastrophic cancellation: `mean([1e16, 1, -1e16])` is `0.3333333333333333`, the correct value, while `weightedMean([1e16, 1, -1e16], [1, 1, 1])` returned `0`. `weightedMean` now carries the same correction term through its existing single pass, so equal-weight input matches `mean` exactly, including under cancellation, and no intermediate array is allocated. `weightedVariance` has the same unguarded accumulation and is not addressed here.
- 48b4edd: Return the single empty combination when choosing zero objects, with or without replacement, including from an empty collection.

## 7.12.0

### Minor Changes

- e74db06: `sampleSkewness` accepts a `biased` flag. Passing `true` returns the biased coefficient, the population moment ratio `m3 / m2^(3/2)`, which is what R reports and what `scipy.stats.skew` returns by default. The existing adjusted Fisher-Pearson coefficient stays the default and is unchanged, so this is opt-in. Closes #167.
- cc052d6: Add `scaledRootMeanSquare`, an equivalent way of computing the root mean square for values whose squares leave floating point range. `rootMeanSquare` sums the squares directly, so it returns `Infinity` above roughly 1e154 and `0` below roughly 1e-162. The new function divides through by the largest magnitude first. `rootMeanSquare` is unchanged, following the same split as `geometricMean` and `logAverage`.
- 2239688: Add `weightedLinearRegression`, which fits a line by [weighted least squares](https://en.wikipedia.org/wiki/Weighted_least_squares), the same thing R's `lm()` does when given a `weights` argument. `linearRegression` is the special case where every weight is equal, and it is unchanged. Validation reuses the same helper as the other weighted functions. Closes #48.

### Patch Changes

- d4adf28: Correct the chi-squared critical value at 7 degrees of freedom and an upper tail of 0.99. `chiSquaredDistributionTable[7][0.99]` carried 1.25, where the exact value is 1.23904 and rounds to 1.24 at the table's two decimal places. At 1.25 the tabulated upper tail is 0.98973 rather than 0.99. `chiSquaredGoodnessOfFit` compares its statistic against this cell, so a statistic in [1.24, 1.25) was reported as not significant at that level when the correct conclusion is the opposite.
- b6debf9: Correct `gamma` for small arguments. Nemes' approximation is asymptotic, dividing its terms by powers of `n - 3/4`, so the series stops converging once the argument is small. Applied directly it returned 2.8 for `gamma(1.01)` against a true value of 0.994, and 1.2128 for `gamma(1.1)` against 0.951. Arguments in `(0, 1)` were already lifted by a two-step recurrence; that lift now runs generally, raising the argument until the expansion converges. Worst relative error over `(0, 30]` goes from 1.8 to 1.9e-13, and over `[-11, 0)` from 0.64 to 2.8e-13, since negative arguments reach the expansion through Euler's reflection formula. The two `@example` values for `gamma(11.5)` and `gamma(-11.5)` recorded the old error and have been updated.
- cbbae6d: Fix `linearRegression` losing precision when the x values share a large offset. The one-pass normal equations subtract two large and nearly equal quantities, so cancellation destroys the variance: on a perfect line the slope came back 22% low for x near 1e8, changed sign at 1e9, and was `Infinity` at 1e10. Timestamps reach this in ordinary use, and with `Date.now()` as x the slope was 69% wrong. The cross products are now accumulated from deviations about the means, which is what `weightedLinearRegression` and `sampleVariance` already do, at the cost of a second pass over the data. `weightedLinearRegression` documents `linearRegression` as the special case where every weight is equal; the two disagreed at large x and now agree.
- 3ca20c8: Correct what `mode`, `modeSorted` and `modeFast` say about ties. All three promised "in the event of a tie, this algorithm will return the most recently seen mode", which none of them does, and they do not agree with each other either. `mode` sorts its input and `modeSorted` expects sorted input, so in both cases equal values are adjacent and a tie resolves to the smallest tied value. `modeFast` walks the input keeping a strict maximum, so a tie resolves to whichever value reaches the highest count first: `mode([5, 5, 2, 2])` is `2` while `modeFast([5, 5, 2, 2])` is `5`. Each docstring now states its own rule and points at the difference, since the three are presented as interchangeable. Tests pin all three behaviours; no behaviour changed.
- a48dc26: Fix `PerceptronModel.train` writing through to the caller's feature array. When the feature length did not match the current weight length, `train` assigned the caller's array to `this.weights` directly, so the weight-update loop mutated the caller's data in place and the model kept sharing identity with that array. `train([1, 2, 3], 0)` left the caller holding `[0, 0, 0]`, and a later write to the caller's array silently rewrote the trained weights. `train` now copies the array, matching the defensive copying already used in `shuffle` and `numericSort`.
- 02907dd: fix: permutationTest now keeps the original sample sizes when permuting unequal-length samples
- ec2cfc7: Exclude a point from its own cluster when computing its silhouette. `a(i)`, the mean intra-cluster distance, was summed over every member of the point's own cluster including the point itself, whose distance to itself is zero, and divided by the full cluster size rather than one less. That understates `a(i)` by a factor of `(n-1)/n` for a cluster of `n` points, so `silhouette` and `silhouetteMetric` returned inflated values for every point in a cluster with more than one member. On the fixture already in the test suite, points `[[0.2], [0.4], [0.6], [0.8]]` labelled `[0, 0, 1, 1]` returned `[0.8, 2/3, 2/3, 0.8]` where the definition gives `[0.6, 1/3, 1/3, 0.6]`, which is what scikit-learn's `silhouette_samples` returns for the same input. The distortion scales with cluster size, so it is not uniform across clusterings and can affect comparisons between them. `b(i)`, the mean distance to the nearest other cluster, is unchanged: the point is never a member of that group.

## 7.11.0

### Minor Changes

- 5c54a63: Add `normalDistribution(x, mean, standardDeviation, cumulative)`, the equivalent of spreadsheet `NORM.DIST`. With `cumulative` false (the default) it returns the normal probability density, which the library previously had no function for; with `cumulative` true it returns the cumulative probability via `errorFunction`, avoiding the two-decimal z rounding and four-decimal table values that bound `cumulativeStdNormalProbability`'s precision.

### Patch Changes

- 5b73a3c: Correct the chi-squared critical value at 25 degrees of freedom and the 0.10 significance level. `chiSquaredDistributionTable[25][0.1]` carried 34.28 where the exact upper 10% quantile is 34.3816, which rounds to 34.38 at the table's two decimal places. `chiSquaredGoodnessOfFit` compares its statistic against that cell, so a statistic falling between 34.28 and 34.3816 was reported as significant at the 0.10 level when the correct conclusion is that the null hypothesis cannot be rejected. Checking all 407 entries against exact quantiles found this to be the only cell out of step; the neighbouring rows, 33.20 at 24 degrees of freedom and 35.56 at 26, already matched.
- e8518fa: Correct six entries at the top of `standardNormalTable`. The table is built from a Taylor series truncated at 15 terms, which falls short of four-decimal precision above z = 2.9: `cumulativeStdNormalProbability(3)` returned 0.9986 where the published value is 0.9987, and z = 2.94, 2.96, 2.98, 3.05 and 3.08 were each low by one in the fourth decimal. Thirty terms converge across the whole domain of the table.

## 7.10.2

### Patch Changes

- 7063073: Make `approxEqual`'s `tolerance` parameter optional in its type declaration. The implementation defaults it to the library's `epsilon` (0.0001), but the declaration required all three arguments, so TypeScript rejected the two-argument call the runtime supports. Runtime behavior is unchanged.
- 62d100a: Correct two JSDoc example values that the implementation does not produce: `interquartileRange([0, 1, 2, 3])` returns 1.5 under the type-7 quantile interpolation the library switched to, not the documented 2, and `weightedQuantile([1, 2, 3], [1, 1, 2], 0.5)` returns 2 — the value its own tests assert — not the documented 3. Documentation-only; runtime behavior is untouched.
- 08369c8: Declare that `jenks` can return `null`. The implementation returns `null` whenever `nClasses` is greater than the number of data points — since the function's introduction — but the type declaration promised a plain `number[]`, so TypeScript consumers under `strictNullChecks` got no warning before dereferencing the result. Runtime behavior is unchanged; only the declaration and docstring now state the `null` case.
- f25c2ba: Repair JSDoc that misrenders on the documentation site: `quantileRank` and `quantileRankSorted` now document their `value` parameter (it was missing, and the `@returns` description read "value value"), `jenks`'s example is tagged `@example` so it renders as an example instead of leaking into the `@returns` description, and `kMeansCluster`'s documented example output gets the missing comma that made it invalid JavaScript. Documentation-only; runtime behavior is untouched.
- 32096eb: Correct the third parameter of the `permutationTest` type declaration. It was named `string` and typed `string`, so TypeScript consumers saw `permutationTest(sampleX, sampleY, string?: string, ...)` with no indication of which values are accepted. It is now `alternative?: "two_side" | "greater" | "less"`, matching the JSDoc and the three values the implementation accepts before it throws. Runtime behavior is unchanged. The rename is not breaking, since TypeScript binds parameters positionally, but the narrowed type will newly reject a call that passes an arbitrary `string` — such a call already threw at runtime.
- f59d6d2: Correct `permutationTest`'s JSDoc to name the `alternative` value the implementation accepts. The docs described the two-sided test as `two_tail` and `'two_sided' (default)`, but passing either throws `` `alternative` must be either 'two_side', 'greater', or 'less'. `` — only `'two_side'` is accepted. Documentation-only change; runtime behavior is untouched.

## 7.10.1

### Patch Changes

- 894958a: Fix `chiSquaredGoodnessOfFit()` reporting a fit it never measured. Collapsing a sparse class dropped the last class instead of the one that had just been merged, so observations were discarded and others double counted; an observation past the end of the hypothesized distribution had no expected frequency at all, which made the statistic `NaN`; and `criticalValue < NaN` is `false`, the same answer the function gives for a good fit. Degrees of freedom and significance levels the table does not cover now raise a descriptive error instead of a `TypeError` or a silent `false`.
- a078231: Declare that `PerceptronModel#predict` and `PerceptronModel#train` can return `null`. `predict` returns `null` when the feature array's length differs from what the model was trained on, and `train` returns `null` when the label is not 0 or 1 — both since their introduction — but the type declarations promised plain `number` and `PerceptronModel`, so TypeScript consumers under `strictNullChecks` got no warning before dereferencing the result. Runtime behavior is unchanged; only the declarations and docstrings now state the `null` cases.

## 7.10.0

### Minor Changes

- 2149cff: Fix `poissonDistribution()` and `binomialDistribution()` returning a truncated table ending in `Infinity` or `NaN`. Both built each cell from a power and a factorial (or a binomial coefficient) that leave floating-point range long before their product does, so the cumulative-probability stopping rule was satisfied by a non-finite sum instead of by the distribution: `poissonDistribution(200)` returned 135 cells covering 0.000045% of the distribution, and `binomialDistribution(10000, 0.5)` returned 135 cells covering none of it. Cells are now taken through `gammaln`, and a table that cannot be completed returns `undefined` rather than a partial one.

  NOTE: this is tagged as a minor change but you should be aware that it does change behavior
  for `binomialDistribution`. For most users this won't be a big deal.
  1. Both functions now return `undefined` in cases where they used to return an array of non-finite cells. `binomialDistribution(5, NaN)` returned `[NaN]` and now returns `undefined`. Their TypeScript declarations widen to `number[] | undefined`.
  2. Evaluating cells through logarithms costs a precision where the old product form was exact: `binomialDistribution(2, 0.5)` returns `[0.25000000000000006, 0.5000000000000006, 0.25000000000000006]` rather than `[0.25, 0.5, 0.25]`. This precision loss is small but if you're comparing exact results, it may require updates or rounding.

### Patch Changes

- 13530b2: Fix wilcoxon rank-sum test behavior

  This fixes a bug in which the tie averaging in `wilcoxonRankSum` was
  incorrect and would return an unrelated position.

- 0779f22: Fix `sampleRankCorrelation` returning different results for the same data depending on the order the pairs are listed in. Tied values were given distinct consecutive ranks broken by original array position, rather than sharing the average of the ranks they span as Spearman's rho requires. Reordering rows could change the magnitude and even the sign of the result. Tied values now receive midranks, so the correlation depends only on the paired data. As a consequence an input with no rank variance — every value tied — now correctly returns `NaN` instead of reporting near-perfect correlation. Results for inputs with no ties are unchanged.

## 7.9.3

### Patch Changes

- 2a98671: Mark the package as `"type": "module"` and rename the CommonJS bundle to `dist/simple-statistics.cjs`. Consumers resolve through the `exports` map, so both `import "simple-statistics"` and `require("simple-statistics")` keep working unchanged — only the internal CJS bundle path moved. (Code that hard-coded the deep path `simple-statistics/dist/simple-statistics.js`, bypassing the package entry points, should switch to the package name or the `.cjs` path.)

## 7.9.2

### Patch Changes

- d571a60: Fix quantile() bug when an array was provided as the second argument

  Thanks [Alexander Kireyev](https://github.com/chatman-media) for the identification
  and fix.

## 7.9.1

### Patch Changes

- 9c1bb2f: fix: gamma() no longer infinitely recurses for 0 < n < 1

## 7.9.0

### Minor Changes

- b7b2053: Add weighted mean, weighted variance, weighted standard deviation, and weighted quantile.

## 7.8.9

### Patch Changes

- 2daf714: Adopt changesets as a release mechanism
- 8bb4ae7: Quantiles were incorrect when they were interpolating between two elements in the input. They now match type=7, which is the default in numpy.percentile and R's quantile.

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### [7.8.8](https://github.com/simple-statistics/simple-statistics/compare/v7.8.7...v7.8.8) (2025-03-07)

### Bug Fixes

- Add missing types from types bundle file ([#756](https://github.com/simple-statistics/simple-statistics/issues/756)) ([20d7e44](https://github.com/simple-statistics/simple-statistics/commit/20d7e44995f025f67b962bfb34f50e9acd7711d2))

### [7.8.7](https://github.com/simple-statistics/simple-statistics/compare/v7.8.6...v7.8.7) (2024-10-16)

### [7.8.6](https://github.com/simple-statistics/simple-statistics/compare/v7.8.3...v7.8.6) (2024-10-16)

### [7.8.5](https://github.com/simple-statistics/simple-statistics/compare/v7.8.4...v7.8.5) (2024-08-27)

### [7.8.4](https://github.com/simple-statistics/simple-statistics/compare/v7.8.3...v7.8.4) (2024-08-15)

### [7.8.3](https://github.com/simple-statistics/simple-statistics/compare/v7.8.2...v7.8.3) (2023-02-13)

### [7.8.2](https://github.com/simple-statistics/simple-statistics/compare/v7.8.1...v7.8.2) (2023-01-15)

### [7.8.1](https://github.com/simple-statistics/simple-statistics/compare/v7.8.0...v7.8.1) (2023-01-15)

### Bug Fixes

- Export sampleRankCorrelation type ([#690](https://github.com/simple-statistics/simple-statistics/issues/690)) ([1acace8](https://github.com/simple-statistics/simple-statistics/commit/1acace8fad59340fd3d720b7b86b8cd48fb22cba))

## [7.8.0](https://github.com/simple-statistics/simple-statistics/compare/v7.7.6...v7.8.0) (2022-10-26)

### Features

- Re-add Jenks algorithm ([90990cc](https://github.com/simple-statistics/simple-statistics/commit/90990cc8ba67ebddd4369f80110a67defa2fc13b))

### [7.7.6](https://github.com/simple-statistics/simple-statistics/compare/v7.7.5...v7.7.6) (2022-08-12)

### [7.7.5](https://github.com/simple-statistics/simple-statistics/compare/v7.7.4...v7.7.5) (2022-03-06)

### [7.7.4](https://github.com/simple-statistics/simple-statistics/compare/v7.7.3...v7.7.4) (2022-03-01)

### Bug Fixes

- Return NaN on sum with non-number inputs ([#633](https://github.com/simple-statistics/simple-statistics/issues/633)) ([6547df7](https://github.com/simple-statistics/simple-statistics/commit/6547df71963bb05390dbe3458759de7d80ba9056))

### [7.7.3](https://github.com/simple-statistics/simple-statistics/compare/v7.7.2...v7.7.3) (2022-01-13)

### [7.7.2](https://github.com/simple-statistics/simple-statistics/compare/v7.7.1...v7.7.2) (2022-01-13)

### [7.7.1](https://github.com/simple-statistics/simple-statistics/compare/v7.7.0...v7.7.1) (2022-01-13)

### Bug Fixes

- add missing TypeScript typing for silhouetteMetric ([#589](https://github.com/simple-statistics/simple-statistics/issues/589)) ([d4ca159](https://github.com/simple-statistics/simple-statistics/commit/d4ca1590e93a71c625099d21d84ab0230bad9ccc))

## [7.7.0](https://github.com/simple-statistics/simple-statistics/compare/v7.6.0...v7.7.0) (2021-03-31)

### Features

- Implement Wilcoxon rank sum statistic ([#568](https://github.com/simple-statistics/simple-statistics/issues/568)) ([77cbec2](https://github.com/simple-statistics/simple-statistics/commit/77cbec21b2f0dd6cb2e47c244859612b4a8f2064))
- Rank correlation ([#562](https://github.com/simple-statistics/simple-statistics/issues/562)) ([4244faf](https://github.com/simple-statistics/simple-statistics/commit/4244fafd81dd25e49c1d848432bfa15109c1cab0))

## [7.6.0](https://github.com/simple-statistics/simple-statistics/compare/v7.5.0...v7.6.0) (2021-03-02)

### Features

- Implement log average ([#556](https://github.com/simple-statistics/simple-statistics/issues/556)) ([aeda3c0](https://github.com/simple-statistics/simple-statistics/commit/aeda3c02a5c7160aa2d8df82a7fae808a5a066fe))

## [7.5.0](https://github.com/simple-statistics/simple-statistics/compare/v7.4.1...v7.5.0) (2021-02-24)

### Features

- Add logit and cumulativeStdLogisticProbability methods ([7279632](https://github.com/simple-statistics/simple-statistics/commit/7279632f3010ab2c00e33f01891083bbecea2b96))

### [7.4.1](https://github.com/simple-statistics/simple-statistics/compare/v7.4.0...v7.4.1) (2021-02-12)

### Bug Fixes

- Add TypeScript bindings for silhouette. ([#549](https://github.com/simple-statistics/simple-statistics/issues/549)) ([119c09f](https://github.com/simple-statistics/simple-statistics/commit/119c09f3b75f234d265ad0f44fe2740c4aca465c))

## [7.4.0](https://github.com/simple-statistics/simple-statistics/compare/v7.3.2...v7.4.0) (2020-12-14)

### Features

- Add coefficient of variation ([ead74c6](https://github.com/simple-statistics/simple-statistics/commit/ead74c6806c07be883387d053890a40354540176))

### [7.3.2](https://github.com/simple-statistics/simple-statistics/compare/v7.3.1...v7.3.2) (2020-10-31)

### Bug Fixes

- increase `ckmeans` performance ([#521](https://github.com/simple-statistics/simple-statistics/issues/521)) ([af279ee](https://github.com/simple-statistics/simple-statistics/commit/af279eed6c7ebb8c6894bb8e095ff6e93982bc4e))

### [7.3.1](https://github.com/simple-statistics/simple-statistics/compare/v7.3.0...v7.3.1) (2020-10-25)

### Bug Fixes

- Avoid unnecessary copy in shuffle ([#515](https://github.com/simple-statistics/simple-statistics/issues/515)) ([34f0e2e](https://github.com/simple-statistics/simple-statistics/commit/34f0e2e21915f42884704947ac3f8c49230fd164))

## [7.3.0](https://github.com/simple-statistics/simple-statistics/compare/v7.2.0...v7.3.0) (2020-09-08)

### Features

- Add randomSource argument to permutationTest ([#505](https://github.com/simple-statistics/simple-statistics/issues/505)) ([f289fd1](https://github.com/simple-statistics/simple-statistics/commit/f289fd11bd4eafcd5df319979b051a030bf60f88))
- Relative error and approximate equality ([#506](https://github.com/simple-statistics/simple-statistics/issues/506)) ([88e8794](https://github.com/simple-statistics/simple-statistics/commit/88e87943fdb984c7b410fb7db606cd0fe8b87317))

## [7.2.0](https://github.com/simple-statistics/simple-statistics/compare/v7.1.0...v7.2.0) (2020-08-23)

### Features

- K means clustering ([#484](https://github.com/simple-statistics/simple-statistics/issues/484)) ([7913bcb](https://github.com/simple-statistics/simple-statistics/commit/7913bcbf393786fe8b5212afe133c1b90d9c61ba))
- Silhouette metric ([269a4b8](https://github.com/simple-statistics/simple-statistics/commit/269a4b8982e645c89445cd208db14f1c9079a4ec))

## [7.1.0](https://github.com/simple-statistics/simple-statistics/compare/v7.0.9...v7.1.0) (2020-05-06)

### Features

- meanSimple method that uses sumSimple for higher performance ([8e82333](https://github.com/simple-statistics/simple-statistics/commit/8e82333bf4d2101c990aa542e34b710240d77f36))

### [7.0.9](https://github.com/simple-statistics/simple-statistics/compare/v7.0.8...v7.0.9) (2020-04-20)

### [7.0.8](https://github.com/simple-statistics/simple-statistics/compare/v7.0.7...v7.0.8) (2020-02-03)

### Bug Fixes

- add missing typings for extent ([#430](https://github.com/simple-statistics/simple-statistics/issues/430)) ([330fd63](https://github.com/simple-statistics/simple-statistics/commit/330fd6386e07b4bd7eff9860c1c31ea2c2f022d0))

### [7.0.7](https://github.com/simple-statistics/simple-statistics/compare/v7.0.6...v7.0.7) (2019-11-18)

### [7.0.6](https://github.com/simple-statistics/simple-statistics/compare/v7.0.5...v7.0.6) (2019-11-15)

### [7.0.5](https://github.com/simple-statistics/simple-statistics/compare/v7.0.4...v7.0.5) (2019-07-10)

### [7.0.4](https://github.com/simple-statistics/simple-statistics/compare/v7.0.3...v7.0.4) (2019-07-10)

### [7.0.3](https://github.com/simple-statistics/simple-statistics/compare/v7.0.2...v7.0.3) (2019-07-10)

### Bug Fixes

- export permutationTest for ts ([#383](https://github.com/simple-statistics/simple-statistics/issues/383)) ([1915cd2](https://github.com/simple-statistics/simple-statistics/commit/1915cd2))

### Tests

- Add --skipLibCheck to make tsc ignore node modules. ([089f47a](https://github.com/simple-statistics/simple-statistics/commit/089f47a))

## [7.0.2](https://github.com/simple-statistics/simple-statistics/compare/v7.0.1...v7.0.2) (2019-02-26)

<a name="7.0.1"></a>

## [7.0.1](https://github.com/simple-statistics/simple-statistics/compare/v7.0.0...v7.0.1) (2019-02-07)

### Bug Fixes

- code format error ([a1b9f15](https://github.com/simple-statistics/simple-statistics/commit/a1b9f15))
- plus minus sign error ([f0b047d](https://github.com/simple-statistics/simple-statistics/commit/f0b047d))

<a name="7.0.0"></a>

# [7.0.0](https://github.com/simple-statistics/simple-statistics/compare/v6.1.1...v7.0.0) (2018-12-30)

### Bug Fixes

- change umd name from simpleStatistics to ss ([59b42c0](https://github.com/simple-statistics/simple-statistics/commit/59b42c0))
- Fix flipped umd:main package entry ([c9fe55b](https://github.com/simple-statistics/simple-statistics/commit/c9fe55b))

### Chores

- Refactor from functions to classes, use Number.isInteger ([d974a1a](https://github.com/simple-statistics/simple-statistics/commit/d974a1a)), closes [#296](https://github.com/simple-statistics/simple-statistics/issues/296)

### BREAKING CHANGES

- IE11 support is dropped.

<a name="6.1.1"></a>

## [6.1.1](https://github.com/simple-statistics/simple-statistics/compare/v6.1.0...v6.1.1) (2018-09-24)

### Bug Fixes

- **permutationTest:** Add TypeScript definition for permutationTest ([e7fa9db](https://github.com/simple-statistics/simple-statistics/commit/e7fa9db)), closes [#298](https://github.com/simple-statistics/simple-statistics/issues/298)
- array quantile on certain kinds of input ([#334](https://github.com/simple-statistics/simple-statistics/issues/334)) ([e9d007e](https://github.com/simple-statistics/simple-statistics/commit/e9d007e))

<a name="6.1.0"></a>

# [6.1.0](https://github.com/simple-statistics/simple-statistics/compare/v6.0.1...v6.1.0) (2018-06-23)

### Features

- gammaln ([9d03631](https://github.com/simple-statistics/simple-statistics/commit/9d03631))

<a name="6.0.1"></a>

## [6.0.1](https://github.com/simple-statistics/simple-statistics/compare/v6.0.0...v6.0.1) (2018-05-11)

<a name="6.0.0"></a>

# [6.0.0](https://github.com/simple-statistics/simple-statistics/compare/v5.4.0...v6.0.0) (2018-04-30)

### Bug Fixes

- Polyfill Number.isInteger function before committing to dropping IE11 ([#297](https://github.com/simple-statistics/simple-statistics/issues/297)) ([01cc37e](https://github.com/simple-statistics/simple-statistics/commit/01cc37e)), closes [#296](https://github.com/simple-statistics/simple-statistics/issues/296)

### build

- **package.json:** Remove bower and component.json compatibility ([#294](https://github.com/simple-statistics/simple-statistics/issues/294)) ([0593cb8](https://github.com/simple-statistics/simple-statistics/commit/0593cb8)), closes [#293](https://github.com/simple-statistics/simple-statistics/issues/293)

### Features

- Gamma Function ([39c8ecd](https://github.com/simple-statistics/simple-statistics/commit/39c8ecd))

### BREAKING CHANGES

- **package.json:** simple-statistics is no longer supported as a component module or a bower module.
  All other forms of support - script tag, unpkg, npm - continue.

<a name="5.4.0"></a>

# [5.4.0](https://github.com/simple-statistics/simple-statistics/compare/v5.3.1...v5.4.0) (2018-04-21)

### Features

- Permutation test ([1be011e](https://github.com/simple-statistics/simple-statistics/commit/1be011e))

<a name="5.3.1"></a>

## [5.3.1](https://github.com/simple-statistics/simple-statistics/compare/v5.3.0...v5.3.1) (2018-03-23)

### Bug Fixes

- Someone simple-statistics dependend on itself... ([12acd40](https://github.com/simple-statistics/simple-statistics/commit/12acd40))

<a name="5.3.0"></a>

# [5.3.0](https://github.com/simple-statistics/simple-statistics/compare/v5.2.1...v5.3.0) (2018-03-23)

### Features

- adding extent ([80bcc99](https://github.com/simple-statistics/simple-statistics/commit/80bcc99))
- adding extentSorted ([053399f](https://github.com/simple-statistics/simple-statistics/commit/053399f))
- adding quantileRankSorted ([#285](https://github.com/simple-statistics/simple-statistics/issues/285)) ([84248ea](https://github.com/simple-statistics/simple-statistics/commit/84248ea))

<a name="5.2.1"></a>

## [5.2.1](https://github.com/simple-statistics/simple-statistics/compare/v5.2.0...v5.2.1) (2017-12-20)

<a name="5.2.0"></a>

# [5.2.0](https://github.com/simple-statistics/simple-statistics/compare/v5.1.0...v5.2.0) (2017-11-29)

### Features

- **package:** Add unpkg field to package.json to support unpkg default entry point ([#267](https://github.com/simple-statistics/simple-statistics/issues/267)) ([c1afd51](https://github.com/simple-statistics/simple-statistics/commit/c1afd51))

<a name="5.1.0"></a>

# [5.1.0](https://github.com/simple-statistics/simple-statistics/compare/v5.0.0...v5.1.0) (2017-10-23)

### Features

- Add TypeScript definition ([688538b](https://github.com/simple-statistics/simple-statistics/commit/688538b))

<a name="5.0.1"></a>

## [5.0.1](https://github.com/simple-statistics/simple-statistics/compare/v5.0.0...v5.0.1) (2017-10-15)

### Bug Fixes

- Add index.js to package.json ([b744bfa](https://github.com/simple-statistics/simple-statistics/commit/b744bfa)), closes [#253](https://github.com/simple-statistics/simple-statistics/issues/253)

<a name="5.0.0"></a>

# [5.0.0](https://github.com/simple-statistics/simple-statistics/compare/v4.1.1...v5.0.0) (2017-09-26)

### Features

- Expose ES6 modules ([a775ef6](https://github.com/simple-statistics/simple-statistics/commit/a775ef6)), closes [#210](https://github.com/simple-statistics/simple-statistics/issues/210)
- kernel density estimation ([#245](https://github.com/simple-statistics/simple-statistics/issues/245)) ([8637af1](https://github.com/simple-statistics/simple-statistics/commit/8637af1)), closes [#244](https://github.com/simple-statistics/simple-statistics/issues/244)

### BREAKING CHANGES

- simple-statistics now uses ES6 modules internally, and exposes a entry point for other modules to use it as an ES6 module.

This means:

- If you use Rollup or another library that supports the `jsnext:main` or `module` fields of package.json, you'll likely automatically start using this feature. When you use simple-statistics as an ES6 module, `import {min} from "simple-statistics"` and other imports of only a few of its methods will automatically do 'tree-shaking' and only pull in the parts you use (if your bundling tool supports tree-shaking)
- Sub-requiring parts of simple-statistics, like `require('simple-statistics/min')` is **deprecated** and will not work. Its components are now written with ES6 syntax.

<a name="4.1.1"></a>

## [4.1.1](https://github.com/simple-statistics/simple-statistics/compare/v4.1.0...v4.1.1) (2017-08-05)

### Bug Fixes

- expose BayesianClassifier & PerceptronModel instead of bayesian and perceptron ([1d03671](https://github.com/simple-statistics/simple-statistics/commit/1d03671))

<a name="4.1.0"></a>

# [4.1.0](https://github.com/simple-statistics/simple-statistics/compare/v4.0.0...v4.1.0) (2017-04-27)

### Features

- sampleKurtosis ([1d9eec2](https://github.com/simple-statistics/simple-statistics/commit/1d9eec2))

<a name="4.0.0"></a>

# [4.0.0](https://github.com/simple-statistics/simple-statistics/compare/v3.0.0...v4.0.0) (2017-04-25)

### Bug Fixes

- Remove mixin method ([#215](https://github.com/simple-statistics/simple-statistics/issues/215)) ([85036e2](https://github.com/simple-statistics/simple-statistics/commit/85036e2)), closes [#211](https://github.com/simple-statistics/simple-statistics/issues/211)

### Performance Improvements

- **binomialDistribution:** avoid expensive factorial calculations ([#205](https://github.com/simple-statistics/simple-statistics/issues/205)) ([525f9c0](https://github.com/simple-statistics/simple-statistics/commit/525f9c0))
- **core:** Improve performance of min, max, sumNthPowerDeviations, variance, sampleVariance ([#195](https://github.com/simple-statistics/simple-statistics/issues/195)) ([9d2569a](https://github.com/simple-statistics/simple-statistics/commit/9d2569a))
- **distributions:** return array instead of object ([#209](https://github.com/simple-statistics/simple-statistics/issues/209)) ([6c5df5f](https://github.com/simple-statistics/simple-statistics/commit/6c5df5f))
- **poissonDistribution:** avoid expensive factorial calculation ([#206](https://github.com/simple-statistics/simple-statistics/issues/206)) ([b34aceb](https://github.com/simple-statistics/simple-statistics/commit/b34aceb))
- **poissonDistribution:** use Math.exp instead of Math.pow ([#208](https://github.com/simple-statistics/simple-statistics/issues/208)) ([6491dfa](https://github.com/simple-statistics/simple-statistics/commit/6491dfa))
- **sampleSkewness:** Improve sampleSkewness performance ([#197](https://github.com/simple-statistics/simple-statistics/issues/197)) ([03d37eb](https://github.com/simple-statistics/simple-statistics/commit/03d37eb))
- **sum:** Switch from Kahan to Kahan-Babuska algorithm ([1b42d7f](https://github.com/simple-statistics/simple-statistics/commit/1b42d7f))

### BREAKING CHANGES

- Removes .mixin(). Instead use simple-statistics in a functional style.
- **distributions:** The return value of bernoulliDistribution, binomialDistribution, and poissonDistribution is no longer an Object with number keys, it is now an Array of numbers.

<a name="3.0.0"></a>

# [3.0.0](https://github.com/simple-statistics/simple-statistics/compare/v2.5.0...v3.0.0) (2017-04-06)

**Breaking change**: before this release, simple-statistics would return `NaN`
when provided with invalid input. After 3.0.0, simple-statistics will throw
exceptions when provided with invalid input. If you previously used `isNaN` to
test for these error cases, switch to using `try` and `catch`, or make sure
that valid input is given to simple-statistics.

### Features

- **mean:** combineMeans, a method for combining calculated means ([d9e3ebc](https://github.com/simple-statistics/simple-statistics/commit/d9e3ebc))
- **mean:** subtractFromMean, a method to remove a value from the mean ([afe76e9](https://github.com/simple-statistics/simple-statistics/commit/afe76e9))
- **variance:** combineVariances, a method for combining pre-calculated variances of two dataset ([68133f7](https://github.com/simple-statistics/simple-statistics/commit/68133f7))

<a name="2.5.0"></a>

# [2.5.0](https://github.com/simple-statistics/simple-statistics/compare/v2.4.0...v2.5.0) (2017-02-24)

### Features

- **mean:** addToMean, a method to update an mean with a new element ([b6637b4](https://github.com/simple-statistics/simple-statistics/commit/b6637b4))

<a name="2.4.0"></a>

# [2.4.0](https://github.com/simple-statistics/simple-statistics/compare/v2.3.0...v2.4.0) (2017-02-22)

### Bug Fixes

- **build:** Ignore conventional-changelog-core for Flow ([4874868](https://github.com/simple-statistics/simple-statistics/commit/4874868))

### Features

- **mode:** Implement modeFast, an indexed mode implementation (#183) ([59b7191](https://github.com/simple-statistics/simple-statistics/commit/59b7191))

<a name="2.3.0"></a>

# [2.3.0](https://github.com/simple-statistics/simple-statistics/compare/v2.2.0...v2.3.0) (2017-02-17)

### Features

- **core:** sampleWithReplacement (#174) ([a8d05d1](https://github.com/simple-statistics/simple-statistics/commit/a8d05d1))

# CHANGELOG

## 2.2.0

- Improved [Ckmeans](https://github.com/simple-statistics/simple-statistics/pull/163) algorithm
  from the [updated R project](https://cran.r-project.org/web/packages/Ckmeans.1d.dp/NEWS)
  that dramatically increases performance.
- Adds `permutationHeap` method for computing all permutations of an array.
- Adds `combinations` for combinations without replacement
- Adds `combinationsReplacement` for combinations with replacement

## 2.1.0

- Adds `bisect` method that implements the [bisection method](https://en.wikipedia.org/wiki/Bisection_method)
  for root-finding. Thanks [Jamie Neubert Pedersen](https://github.com/eikooc)
  for the contribution!

## 2.0.0

New features:

- `product`: returns the product of a series of numbers
- `medianSorted`: exposes the internal method of `median`
  that only operates on sorted arrays and works in constant time
- `modeSorted`: exposes the internal method of `mode` and works
  in linear time.

Specifications:

- Adds [Flow](http://flowtype.org/) annotations to all methods, allowing
  up-front typechecking if you use Flow in your application.

Changes:

- Invalid input now uniformly produces the value `NaN` instead
  of previously a mix of `null` and `undefined`.
- The method `sortedUniqueCount` is now called `uniqueCountSorted` to
  match the other sorted methods, `medianSorted` and `modeSorted`

Fixes:

- `equalIntervalBreaks` was not exported by `index.js`, and now is.

## 1.0.1

Fixes:

- Fixes to ckmeans algorithm (thanks to @llimllib) (#125)

Housekeeping:

- Add keywords to package. Fixes #120
- Standardize indentation, add example for epsilon
- Browser testing with Sauce Labs

Bundle size optimizations:

- Add external sourcemaps for minified and unminified standalone bundles
- Use bundle-collapser for smaller bundles
- Indicate numericSort as an internal method.

## 1.0.0

### Breaking Changes

- Removed the .m() and .b() shortcuts from the linear regression
  class. Use `.mb().b` and `.mb().m` instead.
- linearRegression is now a function, and linearRegressionLine is a separate
  function.

**UPGRADING**

#### Linear Regression

Before:

```js
var l = ss.linear_regression().data([
    [0, 0],
    [1, 1]
]);
l.line()(0); // 0
```

After:

```js
var line = ss.linearRegressionLine(
    ss.linearRegression([
        [0, 0],
        [1, 1]
    ])
);
line(0); // 0
```

#### Jenks -> ckmeans

The implementation of Jenks natural breaks was removed: an implementation
of Ckmeans, an improvement on its technique, is added. Ckmeans should
work better for nearly all Jenks usecases.

Before:

```js
ss.jenks([1, 2, 4, 5, 7, 9, 10, 20], 3); //= [1, 7, 20, 20]
```

After:

```js
ss.ckmeans([1, 2, 4, 5, 7, 9, 10, 20], 3))

[ [ 1,
    2,
    4,
    5,
    7,
    9 ],
  [ 10 ],
  [ 20 ] ]
```

Instead of class breaks, ckmeans returns clustered data. Class breaks
can be derived by taking the first value from each cluster:

```js
var breaks = ss.ckmeans([1, 2, 4, 5, 7, 9, 10, 20], 3)).map(function(cluster) {
  return cluster[0];
});
```

- `BayesModel` is now a class
- `PerceptronModel` is now a class, and the `weights` and `bias` members
  are accessable as properties rather than methods.
- All multi-word method names are now camelCase rather than underscore_cased:
  this means that a method like `ss.r_squared` is now accessible as `ss.rSquared`

### New Features

- Ckmeans replaces Jenks
- `sortedUniqueCount` provides an extremely fast method for counting
  unique values of sorted arrays.
- `sumNthPowerDeviations` is now exposed, providing a simple way to calculate
  the fundamental aspect of measures like variance and skewness.

### Non-Breaking Changes

- JSDoc documentation throughout
- Each function is now its own file, and simple-statistics
  is assembled with CommonJS-style require() statements. simple-statistics can
  still be used in a browser with browserify.
- The standard normal table is now calculated using the cumulative distribution
  function, rather than hardcoded.

## 0.9.2

- Improved test coverage
- Switched linting from JSHint to [eslint](http://eslint.org/) and fixed
  style issues this uncovered.

## 0.9.1

- Fixes `.jenks` corner cases.

## 0.9.0

- Adds `.sample` for simple random sampling
- Adds `.shuffle` and `.shuffleInPlace` for random permutations
- Adds `.chunk` for splitting arrays into chunked subsets

## 0.8.1

- fixes a bug in `mode` that favored the last new number

## 0.8.0

- `mixin` can now take an array in order to mixin functions into a single array
  instance rather than the global Array prototype.

## 0.7.0

- Adds `simple_statistics.harmonicMean` thanks to [jseppi](https://github.com/jseppi)

## 0.6.0

- Adds `simple_statistics.quantileSorted` thanks to [rluta](http://github.com/rluta)
- `simple_statistics.quantile` now accepts a sorted list of quantiles as a second argument
- Improved test coverage

## 0.5.0

- Adds `simple_statistics.cumulativeStdNormalProbability` by [doronlinder](https://github.com/doronlinder)
- Adds `simple_statistics.zScore` by doronlinder
- Adds `simple_statistics.standardNormalTable`

## 0.4.0

- Adds `simple_statistics.median_absolute_deviation()` by siculars
- Adds `simple_statistics.iqr()` by siculars
- Adds `simple_statistics.skewness()` by Doron Linder
- Lower-level accessors for linear regression allow users to do the line
  equation themselves

## 0.3.0

- Adds `simple_statistics.jenks()`
- Adds `simple_statistics.jenksMatrices()`
- Improves test coverage and validation

## 0.2.0

- Adds `simple_statistics.quantile()`
- Adds `simple_statistics.mixin()`
- Adds `simple_statistics.geometricMean()`
- Adds `simple_statistics.sampleVariance()`
- Adds `simple_statistics.sampleCovariance()`

## 0.1.0

- Adds `simple_statistics.tTest()`
- Adds `simple_statistics.min()`
- Adds `simple_statistics.max()`
