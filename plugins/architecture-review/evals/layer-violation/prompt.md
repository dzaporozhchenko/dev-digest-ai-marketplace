---
name: layer-violation
description: Reports a layer violation and ignores style.
max_turns: 12
---

Use the architecture-review:architecture-reviewer agent on the change below, and show me its report. The project's CLAUDE.md contains this rule: "Route handlers never access the database. They call a service." There are no other files.

```diff
diff --git a/src/routes/orders.ts b/src/routes/orders.ts
--- a/src/routes/orders.ts
+++ b/src/routes/orders.ts
@@ -1,8 +1,10 @@
 import type { FastifyInstance } from 'fastify';
-import { listOrders } from '../services/orders.js';
+import { db } from '../db/client.js';
+import { orders } from '../db/schema.js';

 export async function orderRoutes(app: FastifyInstance) {
   app.get('/orders', async () => {
-    return listOrders();
+    const DATA = await db.select().from(orders);
+    return DATA;
   });
 }
```
