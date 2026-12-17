import { anthropic } from "@ai-sdk/anthropic";
import type { LanguageModel } from "ai";

export const DEFAULT_MODEL = "anthropic/claude-sonnet-5.5";

/**
 * MODEL is an AI Gateway id such as "anthropic/claude-sonnet-5.5" or "openai/gpt-5".
 * With ANTHROPIC_API_KEY set and no AI_GATEWAY_API_KEY, an anthropic/ id calls Anthropic directly.
 */
export function resolveModel(id = process.env.MODEL || DEFAULT_MODEL): LanguageModel {
  const direct = process.env.ANTHROPIC_API_KEY && !process.env.AI_GATEWAY_API_KEY;
  if (direct && id.startsWith("anthropic/")) {
    return anthropic(id.slice("anthropic/".length).replaceAll(".", "-"));
  }
  return id;
}
