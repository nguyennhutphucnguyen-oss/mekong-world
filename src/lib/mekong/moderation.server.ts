import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { moderationSchema, MODERATION_POLICY, type ModerationResult } from "./moderation";

export async function checkCommunityContent(input: {
  text: string;
  context: string;
  imageUrl?: string;
  imageUrls?: string[];
}): Promise<ModerationResult> {
  try {
    const result = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions: MODERATION_POLICY,
      reasoning: { effort: "low" },
      max_output_tokens: 1600,
      input: [{
        role: "user",
        content: [
          { type: "input_text", text: JSON.stringify({ submitted: input.text, context: input.context }) },
          ...(input.imageUrls ?? (input.imageUrl ? [input.imageUrl] : [])).map(image_url => ({ type: "input_image" as const, image_url, detail: "auto" as const })),
        ],
      }],
      text: { format: {
        type: "json_schema", name: "community_moderation", strict: true,
        schema: { type: "object", additionalProperties: false, required: ["decision", "reason"], properties: {
          decision: { type: "string", enum: ["approve", "reject", "review"] },
          reason: { type: "string" },
        } },
      } },
    });
    if (result.status !== "completed") throw new Error("Incomplete moderation");
    const text = result.output.flatMap((item) => item.type === "message"
      ? item.content.flatMap((part) => part.type === "output_text" ? [part.text] : []) : []).join("");
    return moderationSchema.parse(JSON.parse(text));
  } catch (error) {
    // Never log submitted text, image URLs, provider messages or credentials.
    console.warn("Community AI check unavailable", error instanceof GatewayError
      ? { code: error.code, outcome: error.outcome, ids: error.ids } : { code: "invalid_or_failed_check" });
    return { decision: "review", reason: "AI safety check could not complete. Your content remains unpublished for review." };
  }
}