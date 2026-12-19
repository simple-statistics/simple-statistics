import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as ss from "../index.js";

function rnd(x) {
    return Math.round(x * 1000) / 1000;
}

describe("harmonicMean", function () {
    // From http://en.wikipedia.org/wiki/Harmonic_mean
    it("can get the mean of two or more numbers", function () {
        assert.equal(ss.harmonicMean([1, 1]), 1);
        assert.equal(rnd(ss.harmonicMean([2, 3])), 2.4);
        assert.equal(ss.harmonicMean([1, 2, 4]), 12 / 7);
    });

    it("does not overflow for very small numbers", function () {
        assert.equal(ss.harmonicMean([1e-308, 1e-308]), 1e-308);
        assert.equal(
            ss.harmonicMean([Number.MIN_VALUE, Number.MIN_VALUE]),
            Number.MIN_VALUE
        );
        assert.equal(ss.harmonicMean([1e-308, 1e308]), 2e-308);
    });

    it("handles very large numbers and Infinity", function () {
        assert.equal(ss.harmonicMean([1e308, 1e308]), 1e308);
        assert.equal(ss.harmonicMean([2, Infinity]), 4);
        assert.equal(ss.harmonicMean([Infinity, Infinity]), Infinity);
    });

    it("cannot calculate for empty lists", function () {
        assert.throws(function () {
            ss.harmonicMean([]);
        });
    });

    it("cannot calculate for lists with negative numbers", function () {
        assert.throws(function () {
            ss.harmonicMean([-1]);
        });
    });
});
