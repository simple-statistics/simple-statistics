import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BayesianClassifier } from "../index.js";

describe("BayesianClassifier", function () {
    it("makes an easy call with one training round", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        assert.deepEqual(
            bayes.score({
                species: "Cat"
            }),
            {
                animal: 1
            }
        );
    });

    it("makes fify-fifty call", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "chair"
        );
        assert.deepEqual(
            bayes.score({
                species: "Cat"
            }),
            {
                animal: 0.5,
                chair: 0.5
            }
        );
    });

    it("makes seventy-five/twenty-five call", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "chair"
        );
        assert.deepEqual(
            bayes.score({
                species: "Cat"
            }),
            {
                animal: 0.75,
                chair: 0.25
            }
        );
    });

    it("tests multiple properties", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "chair"
        );
        bayes.train(
            {
                species: "Cat",
                color: "white"
            },
            "chair"
        );
        assert.deepEqual(
            bayes.score({
                color: "white"
            }),
            {
                animal: 0,
                chair: 0.2
            }
        );
    });

    it("classifies multiple things", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Dog"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Dog"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat"
            },
            "chair"
        );
        assert.deepEqual(
            bayes.score({
                species: "Cat"
            }),
            {
                animal: 0.25,
                chair: 0.25
            }
        );
        assert.deepEqual(
            bayes.score({
                species: "Dog"
            }),
            {
                animal: 0.5,
                chair: 0
            }
        );
    });

    it("does not pollute Object.prototype", function () {
        const bayes = new BayesianClassifier();
        bayes.train(JSON.parse('{"__proto__": "toString"}'), "animal");
        bayes.train({ constructor: "polluted" }, "animal");
        bayes.train({ species: "Cat" }, "__proto__");
        bayes.score(JSON.parse('{"__proto__": "toString"}'));
        bayes.score({ species: "Cat" });

        assert.equal(`${{}}`, "[object Object]");
        assert.equal({}.polluted, undefined);
        assert.equal({}.species_Cat, undefined);
    });

    it("counts a __proto__ key and category like any other", function () {
        const bayes = new BayesianClassifier();
        const item = JSON.parse('{"__proto__": "Cat"}');
        bayes.train(item, "__proto__");
        assert.deepEqual(bayes.score(item), JSON.parse('{"__proto__": 1}'));
    });

    it("sums the scores of every property in the item", function () {
        const bayes = new BayesianClassifier();
        bayes.train(
            {
                species: "Cat",
                color: "white"
            },
            "animal"
        );
        bayes.train(
            {
                species: "Cat",
                color: "black"
            },
            "animal"
        );
        assert.deepEqual(
            bayes.score({
                species: "Cat",
                color: "white"
            }),
            {
                animal: 1.5
            }
        );
    });
});
