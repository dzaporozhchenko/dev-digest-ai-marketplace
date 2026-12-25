---
name: react-derived-state
description: Finds state that should be computed during render.
max_turns: 12
---

Use the engineering-paved-path:react-best-practices skill to review this React component. What is the most important problem, and how should it be fixed? Answer in at most 150 words.

```tsx
function Cart({ items }: { items: { id: string; price: number }[] }) {
  const [total, setTotal] = useState(0);
  useEffect(() => {
    setTotal(items.reduce((sum, item) => sum + item.price, 0));
  }, [items]);
  return <output>{total}</output>;
}
```
