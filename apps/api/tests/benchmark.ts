import { DurableObject } from "cloudflare:workers";
import { derive, random } from "../src/security";
export class Hasher extends DurableObject {
  async fetch() {
    const v = derive(crypto.randomUUID(), random());
    return new Response(String(v.split("$").at(-1)!.length / 2));
  }
}
export default {
  fetch(_request: Request, env: { HASHER: DurableObjectNamespace }) {
    return env.HASHER.getByName("benchmark").fetch("https://internal/");
  },
};
