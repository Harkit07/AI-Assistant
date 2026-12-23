const BASE = "https://integrate.api.nvidia.com/v1";

export class LLMError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export async function nvidia(path, body, signal) {
  const key =
    process.env.OPENAI_API_KEY?.trim() || process.env.NVIDIA_API_KEY?.trim();
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) {
    console.error(res.status, await res.text()); // log it, don't show it to users
    throw res.status === 429
      ? new LLMError("RATE_LIMIT", "The AI service is busy.")
      : new LLMError("PROVIDER_ERROR", "The AI service failed. Please try again.");
  }
  return res;
}

export async function streamChat({ messages, tools, signal, onToken }) {
  const res = await nvidia(
    "/chat/completions",
    {
      model: "nvidia/nemotron-3.5-super-vl-120b-a12b",
      messages,
      temperature: 0.6,
      top_p: 0.7,
      max_tokens: 800,
      reasoning_effort: "low",
      stream: true,
      stream_options: { include_usage: true },
      ...(tools && { tools }),
    },
    signal,
  );

  let content = "";
  let buffer = "";
  let usage = null;
  let finished = false;
  const calls = [];
  const decoder = new TextDecoder();

  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") {
        finished = true;
        continue;
      }
      const event = JSON.parse(data);
      if (event.error)
        throw new LLMError("PROVIDER_ERROR", "The AI stream failed.");
      if (event.usage) usage = event.usage;
      const choice = event.choices?.[0];
      if (choice?.finish_reason) finished = true;
      if (choice?.delta?.content) {
        content += choice.delta.content;
        onToken?.(choice.delta.content);
      }
      for (const t of choice?.delta?.tool_calls ?? []) {
        const c = (calls[t.index] ??= {
          id: "",
          type: "function",
          function: { name: "", arguments: "" },
        });
        if (t.id) c.id = t.id;
        c.function.name += t.function?.name ?? "";
        c.function.arguments += t.function?.arguments ?? "";
      }
    }
  }
  if (!finished) throw new LLMError("PROVIDER_ERROR", "The reply was cut off.");
  return { content, toolCalls: calls.filter(Boolean), usage };
}
