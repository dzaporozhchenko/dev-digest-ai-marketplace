---
name: mermaid-diagram
description: Writes readable Mermaid diagrams that render on GitHub. Use when a document, plan, spec or pull request needs a flowchart, sequence, state or entity-relationship diagram, or when a Mermaid block fails to render. Not for charts of numeric data.
---

# Mermaid diagrams

Draw a diagram when relationships or order are hard to follow in text. For a simple list of steps, write the list.

## Choose a type

| Question | Type |
| :- | :- |
| What are the steps and decisions? | `flowchart` |
| Who calls whom, in what order? | `sequenceDiagram` |
| Which states exist, and what changes them? | `stateDiagram-v2` |
| How is data related? | `erDiagram` |

## Make it readable

- One diagram answers one question. Split it at about 12 nodes.
- Use `TD` for steps and `LR` for pipelines.
- Use the names from the code or the spec.
- Label an arrow when its meaning isn't obvious, and every branch of a decision.
- Don't set colors: they often break in dark mode.
- Say in the text what the diagram shows, for readers who can't see it.

## Avoid syntax errors

- Quote labels with punctuation: `A["GET /users/{id}"]`.
- Don't use lowercase `end` as a node id or an unquoted label.
- Node ids contain only letters, digits and underscores. Put the readable name in the label.
- Use `<br>` for a line break in a label.
- Avoid semicolons in message text.

## Examples

```mermaid
flowchart TD
    request["POST /orders"] --> valid{"Valid?"}
    valid -->|no| rejected["400"]
    valid -->|yes| saved["Save order"]
    saved --> queued["Queue email"]
```

```mermaid
sequenceDiagram
    participant U as User
    participant A as API
    participant P as Payments
    U->>A: Pay
    A->>P: Charge
    alt approved
        P-->>A: Receipt
        A-->>U: Paid
    else declined
        P-->>A: Reason
        A-->>U: Try another card
    end
```

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Published: publish
    Published --> Archived: archive
    Archived --> [*]
```

```mermaid
erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_LINE : contains
```

Cardinality: `||` exactly one, `|o` zero or one, `|{` one or more, `o{` zero or more.

## Before finishing

Check every arrow against the code or the spec, and check that each node is connected. If a renderer is available, render the diagram.

Syntax reference: [mermaid.js.org](https://mermaid.js.org/intro/)
