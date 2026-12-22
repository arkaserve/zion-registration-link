import "@testing-library/jest-dom";

// jsdom does not implement scrollIntoView, which the form calls after submitting.
if (typeof Element !== "undefined") Element.prototype.scrollIntoView = () => {};
