/**
 * The [Harmonic Mean](https://en.wikipedia.org/wiki/Harmonic_mean) is
 * a mean function typically used to find the average of rates.
 * This mean is calculated by taking the reciprocal of the arithmetic mean
 * of the reciprocals of the input numbers.
 *
 * This is a [measure of central tendency](https://en.wikipedia.org/wiki/Central_tendency):
 * a method of finding a typical or central value of a set of numbers.
 *
 * This runs in `O(n)`, linear time, with respect to the length of the array.
 *
 * @param {Array<number>} x sample of one or more data points
 * @returns {number} harmonic mean
 * @throws {Error} if x is empty
 * @throws {Error} if x contains a negative number
 * @example
 * harmonicMean([2, 3]).toFixed(2) // => '2.40'
 */
function harmonicMean(x) {
    if (x.length === 0) {
        throw new Error("harmonicMean requires at least one data point");
    }

    // Scale by the smallest value before summing reciprocals. Summing
    // 1 / x directly overflows to Infinity for very small inputs
    // (for example 1e-308), which made the result collapse to 0.
    // Each scaled term scale / x is at most 1, so the sum cannot
    // overflow, and the scale is multiplied back at the end.
    let scale = x[0];

    for (let i = 0; i < x.length; i++) {
        // the harmonic mean is only valid for positive numbers
        if (x[i] <= 0) {
            throw new Error(
                "harmonicMean requires only positive numbers as input"
            );
        }

        if (x[i] < scale) {
            scale = x[i];
        }
    }

    if (scale === Infinity) {
        return Infinity;
    }

    let reciprocalSum = 0;

    for (let i = 0; i < x.length; i++) {
        reciprocalSum += scale / x[i];
    }

    // divide n by the scaled reciprocal sum, then undo the scaling
    return scale * (x.length / reciprocalSum);
}

export default harmonicMean;
