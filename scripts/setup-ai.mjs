import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { mkdir, rename, unlink } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
const name = "Qwen3-4B-Q4_K_M.gguf";
const dir = ".cache/local-ai",
  path = dir + "/" + name;
async function verify(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  if (
    hash.digest("hex") !==
    "f6f851777709861056efcdad3af01da38b31223a3ba26e61a4f8bf3a2195813a"
  )
    throw Error("Unexpected model checksum. Check the file before retrying.");
}
await mkdir(dir, { recursive: true });
if (existsSync(path)) await verify(path);
else {
  const tmp = path + "." + randomUUID() + ".part";
  console.log("Downloading the 2.5 GB local model from Hugging Face…");
  const response = await fetch(
    "https://huggingface.co/unsloth/Qwen3-4B-GGUF/resolve/main/" + name,
  );
  if (!response.ok || !response.body)
    throw Error("Model download failed: " + response.status);
  try {
    await pipeline(response.body, createWriteStream(tmp, { flags: "wx" }));
    await verify(tmp);
    await rename(tmp, path);
  } finally {
    if (existsSync(tmp)) await unlink(tmp);
  }
}
console.log("Verified " + name);
