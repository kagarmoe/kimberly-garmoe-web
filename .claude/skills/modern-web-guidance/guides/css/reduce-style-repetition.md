# Reduce Style Repetition with CSS Functions
Large stylesheets often repeat logic, especially for design tokens like gradients/responsive layout patterns. CSS `@function` encapsulates logic in reusable, parameterized functions for maintainable, consistent, DRY (Don't Repeat Yourself) CSS.
## The `@function` Syntax
Define a custom function with `@function`, dashed name, and parameter list. It returns a value via `result` property.
```css
@function --my-function(--input1 <length>, --input2: default-value) returns <length> {
  /* Logic goes here */
  result: var(--input1);
}
```
### Key Concepts
- Parameters: Must start with double dash (`--`).
- Defaults: Can give default values with colon (`:`).
- Result: `result` determines returned value; last `result` declared in function body wins.
- Scoping: Parameters and variables defined inside function are locally scoped.
- Types: Need parameters and return value to match a CSS type with bracket notation (e.g. `<color>`), and let many types with `type` function (e.g. `type(<number> | <percentage>)`).
## Practical Examples
### 1. Design System Tokens (Gradients)
Encapsulate gradient logic for consistent app gradients. `--angle` gives a consistent, overridable default.
```css
@function --fancy-gradient(--start-color <color>, --end-color <color>, --angle: 98deg) returns <image>{
  result: linear-gradient(in oklab var(--angle), var(--start-color), var(--end-color) );
}

.card {
  background: --fancy-gradient(#ed73d7, #5d87e9);
}
```
### 2. Conditional Layout Logic
Use `@media`/other queries inside a function for environment-based values. `@function` follows CSS cascade, not a "return" at first `result`: It resolves to last matching value by screen size, container size, other query.
```css
@function --grid-template(--count <number>){
  /* MANDATORY: Put default value first. */
  result: 1fr; /* Default: stack */
  @media (min-width: 800px) {
    result: repeat(var(--count), 1fr); /* Grid on larger screens */
  }
}

main {
  display: grid;
  grid-template-columns: --grid-template(2);
}
```
## Best Practices
- Use Dashed Names: Prefix function names and parameters with `--`.
- give Defaults: Use sensible default values for robust functions.
- Keep it Simple: Use functions for repeated/complex logic; don't over-engineer simple property-value pairs.
- Use Types: Match parameter and return value types.
- Consider Precompiled Alternatives: For functions independent of user input, media queries, client-side variation, consider a CSS precompiler to avoid client work.
### Fallback strategies
@function: Limited availability. Support: Chrome 139 (Aug 2025) and Edge 139 (Aug 2025). No support: Firefox and Safari. Browsers without CSS Functions treat function-based values as invalid. Give a fallback value first; browsers with support override it.
```css
.card {
  /* Provide fallback, in this case a solid color. */
  background: #5d87e9;
  background: --fancy-gradient(#ed73d7, #5d87e9);
}

main {
  /* Provide fallback, in this case a simple stacked default. */
  grid-template-columns: 1fr;
  grid-template-columns: --grid-template(2);
}
```
To reduce style repetition with older-browser support, consider a CSS precompiler with functions, like Sass.