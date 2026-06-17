export type GenerateMode = "next" | "inbetween" | "extend";

export interface GeneratePayload {
  mode: GenerateMode;
  prompt: string;
  references: string[];
  mask?: string;
  size?: string;
}

export async function generateFrame(
  payload: GeneratePayload,
): Promise<string> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore parse error
    }
    throw new Error(message);
  }
  const data = (await res.json()) as { image: string };
  return data.image;
}

export async function checkHealth(): Promise<{ ok: boolean; hasKey: boolean }> {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) return { ok: false, hasKey: false };
    return await res.json();
  } catch {
    return { ok: false, hasKey: false };
  }
}
