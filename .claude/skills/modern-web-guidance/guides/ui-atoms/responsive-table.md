# Responsive tables

Large data tables can become unreadable on small screens when columns overflow or shrink below legibility. This guide shows how to use **sticky positioning** to keep headers visible during scrolling and how to transform table into mobile-friendly "stacked" layout when space is limited.

## Recommended Approach

Core of responsive table is keeping data cells associated with their headers.

1. **Semantic Foundation**: Use standard `<table>` elements with `<thead>`, `<tbody>`, and `<th>` elements.
2. **Sticky Context**: Apply `position: sticky` to column headers and row headers. Users then keep context of data no matter how far they scroll in any direction.
3. **Adaptive Transformations**: Use `@container` queries, not `@media` queries. Table then adapts to its own width (e.g. in sidebar or narrow dashboard widget), not viewport.
4. **Label Injection**: In stacked layout, hide `<thead>` and inject accessible headers into each cell with `::before` pseudo-elements and CSS variables.
5. **Legible Cells**: Keep long cell text on one line instead of letting columns shrink below legibility. See `single-line-overflow` (via `npx -y modern-web-guidance@latest retrieve "single-line-overflow"`) for techniques to truncate it and reveal full text on demand without UX friction.

## Implementation Steps

### 1. Markup and Layout

Structure table with standard semantic headers. Use `.table-wrapper` to handle overflow and provide query container. Add `tabindex="0"` to container so keyboard-only users can scroll table consistently.

Give wrapper `role="region"` to communicate its purpose. Name it with `aria-labelledby` (referencing `id` of existing element captions/names table) or `aria-label` attribute.

```html
<div tabindex="0" role="region" aria-labelledby="employee-table-caption" class="table-wrapper">
  <table>
    <caption id="employee-table-caption">Current employee directory</caption>
    <thead>
      <tr>
        <th>Employee</th>
        <th>Role</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <!-- Row header remains sticky horizontally on desktop, 
             and becomes a sticky card header on mobile -->
        <th>Alex Rivera</th>
        <td>Engineer</td>
        <td>Active</td>
      </tr>
    </tbody>
  </table>
</div>
```

### 2. Configure Sticky Headers
Enable scrolling and make headers sticky. Use logical properties and explicit z-index values to manage stacking order.

```css
.table-wrapper {
  overflow: auto;
  max-inline-size: 100%;
  max-block-size: min(500px, 80vh);
  container-type: inline-size;
}

table {
  border-collapse: separate;
  border-spacing: 0;
}

/* Sticky column headers (desktop) */
thead {
  position: sticky;
  inset-block-start: 0;
  z-index: 1; /* Above sticky row headers */
}

/* Sticky row headers (desktop) */
tbody th {
  position: sticky;
  inset-inline-start: 0;
  background: white; /* Required to cover background during scroll */
}
```

### 3. Responsive Stacked Layout
When space is limited, hide original header row and transform table into cards. Inject labels with pseudo-elements. Provide alternative text only for non-text content; otherwise screen readers may announce both text content and accessible name.

```css
@container (width < 600px) {
  table, thead, tbody, tr, th, td {
    display: block;
  }

  thead {
    /* MANDATORY: Hide column header from layout and screen readers. */
    display: none
  }

  tr {
    margin-block-end: 1.5rem;
    border: 1px solid #ccc;
  }

  /* Sticky row headers at the top of each block/card */
  tbody th {
    position: sticky;
    inset-block-start: 0;
    z-index: 2;
    background: #eee;
  }

  /* Define column labels as CSS variables (often set via JS) */
  table {
    --label-1: "Employee";
    --label-2: "Role";
    --label-3: "Status";
  }

  /* Inject labels */
  td:nth-child(2)::before {
    /* MANDATORY: If using non-text content, provide the accessible name (after the /) which ensures screen readers hear the text alternative. */
    content: var(--label-2) ": ";
  }
  /* MANDATORY: Map the label for each column */
  td:nth-child(3)::before {
    content: var(--label-3) ": ";
  }
}
```
