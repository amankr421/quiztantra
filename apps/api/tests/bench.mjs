import { runtime } from "./runtime.mjs";
import assert from "node:assert/strict";
const mf = await runtime("apps/api/tests/benchmark.ts");
try {
  await mf.ready;
  for (let n = 0; n < 6; n++) {
    const start = performance.now();
    const response = await mf.dispatchFetch("http://localhost/");
    assert.equal(await response.text(), "32");
    console.log(
      "Local workerd DO elapsed ms",
      Math.round(performance.now() - start),
    );
  }
} finally {
  await mf.dispose();
}
