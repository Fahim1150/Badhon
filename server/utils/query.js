const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isOptionalStringWithin = (value, maxLength) =>
    value === undefined ||
    (typeof value === "string" && value.length <= maxLength);

module.exports = { escapeRegex, isOptionalStringWithin };
