# Components and composition

Default to Server Components. Put browser interaction in small Client Components, with serializable minimal props. Never send credentials, full backend records or unauthorized fields through props or rendered HTML.

## Reuse boundaries

Build shared primitives when repeated behavior and semantics justify them. Keep feature-specific orchestration near the feature. Do not create a universal component with many unrelated booleans or duplicate competing Button, Dialog and FormField implementations.

Prefer composition, explicit variants and clear responsibilities. A visual primitive must not secretly fetch data, change authorization or read global identity. A feature component should expose meaningful inputs and outputs.

Use native elements and preserve accessible names, keyboard behavior, focus, disabled and pending states. A custom control needs equivalent semantics and interaction, not only matching appearance.

The shared `Button` MUST show only its animated loading indicator while pending; do not display loading text inside the button. Keep `loadingLabel` as the button's accessible name during loading so assistive technology still announces the current action. Apply this consistently to every page and action using the shared button.

## Notifications

Use the shared `ToastProvider` and `useToast` for all success, error and warning notifications
across Admin, including forms, sheets, dialogs and server-backed pages. Show each operation outcome
once and use a success toast only after confirmation. Do not duplicate these notifications in
inline alerts, banners or modal content. Field labels, field-specific validation, empty states
and information needed to review or complete a task remain part of the interface.

## Rendering cost

Avoid broad use client boundaries, deeply nested global providers and copying large data arrays into local state. Lazy-load genuinely optional heavy interactions; do not defer critical content without reason.

Keep markup stable during loading to reduce layout shifts. Review empty, error, long-content and responsive states alongside the happy path.

Current styling is CSS Modules and global CSS. No component library is installed in the starting manifest. Reuse existing patterns before proposing a dependency.
