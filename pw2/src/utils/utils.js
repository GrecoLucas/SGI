export function degreesToRadians(degrees) {
    const radians = degrees * Math.PI / 180;
    return radians;
}
export function getRandomBetweenInclusive(min, max) {
    if (typeof min !== 'number' || typeof max !== 'number') {
        throw new TypeError('getRandom: min and max must be numbers');
    }

    // if user passed values in reverse, swap them
    if (min > max) {
        [min, max] = [max, min];
    }

    // both integers -> inclusive integer result
    if (Number.isInteger(min) && Number.isInteger(max)) {
        const iMin = Math.ceil(min);
        const iMax = Math.floor(max);
        return Math.floor(Math.random() * (iMax - iMin + 1)) + iMin;
    }

    // otherwise -> float in [min, max)
    return Math.random() * (max - min) + min;
}
