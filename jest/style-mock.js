// Metro turns a CSS import into a web-only side effect and a no-op on native. Jest has no CSS
// transformer, so `import "@/global.css"` is mapped here instead of being parsed as JavaScript.
module.exports = {};
