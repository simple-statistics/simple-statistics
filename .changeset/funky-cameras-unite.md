---

## "simple-statistics": patch

Fix prototype pollution issue in bayesian classifier

Detected by João Pereira, calling BayesianClassifier with objects with `__proto__` properties can create prototype pollution. This PR switches to objects with null prototypes.

This only affects you if you're using BayesianClassifier with untrusted data.

```ts
const { BayesianClassifier } = require("simple-statistics");
const record = JSON.parse('{"__proto__":"isAdmin"}'); // e.g. one training record from a request body
new BayesianClassifier().train(record, "spam");
```
