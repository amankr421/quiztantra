// Local development adapter. Never import this native runtime into the Worker.
import { createHash } from "node:crypto";
import { basename, resolve } from "node:path";
let runtime,
  busy = false;
async function load(name) {
  if (basename(name) !== name || !name.endsWith(".gguf"))
    throw Error("Invalid model");
  const { getLlama, LlamaCompletion, LlamaText, SpecialTokensText } =
    await import("node-llama-cpp");
  const llama = await getLlama({
    gpu: false,
    build: "never",
    progressLogs: false,
    logger: () => {},
  });
  const model = await llama.loadModel({
    modelPath: resolve(".cache/local-ai", name),
  });
  const ctx = await model.createContext({ contextSize: 6144, threads: 6 });
  return { llama, ctx, LlamaCompletion, LlamaText, SpecialTokensText, model };
}
export async function infer(name, request, signal) {
  const { llama, ctx, LlamaCompletion, LlamaText, SpecialTokensText, model } =
    await (runtime ??= load(name).catch((error) => {
      runtime = undefined;
      throw error;
    }));
  const { system, input, schema } = request;
  const special = (s) => new SpecialTokensText(s);
  const prompt = LlamaText(
    special("<|im_start|>system\n"),
    system,
    special("<|im_end|>\n<|im_start|>user\n"),
    input,
    special("<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"),
  );
  if (prompt.tokenize(model.tokenizer).length > ctx.contextSize - 900)
    throw Error("Input too long");
  const grammar = await llama.createGrammarForJsonSchema(schema);
  const sequence = ctx.getSequence();
  try {
    const completion = new LlamaCompletion({ contextSequence: sequence });
    const raw = await completion.generateCompletion(prompt, {
      grammar,
      temperature: 0.55,
      maxTokens: 820,
      signal,
    });
    return grammar.parse(raw);
  } finally {
    await sequence.dispose();
  }
}
export async function generate(req, res, env) {
  const secret = createHash("sha256")
    .update("ai:" + env.RATE_SECRET)
    .digest("hex");
  if (
    req.method !== "POST" ||
    req.headers.authorization !== "Bearer " + secret ||
    req.headers.origin
  )
    return res.writeHead(403).end();
  if (busy) return res.writeHead(503).end();
  busy = true;
  try {
    const controller = new AbortController();
    res.on("close", () => controller.abort());
    const parts = [];
    let size = 0;
    for await (const chunk of req) {
      if ((size += chunk.length) > 65536) throw Error();
      parts.push(chunk);
    }
    const data = await infer(
      env.AI_MODEL || "Qwen3-4B-Q4_K_M.gguf",
      JSON.parse(Buffer.concat(parts).toString("utf8")),
      AbortSignal.any([controller.signal, AbortSignal.timeout(110000)]),
    );
    res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(data));
  } catch {
    res.writeHead(502).end();
  } finally {
    busy = false;
  }
}
