import type { FullRecipeInsertDTO } from "@norish/shared/contracts/dto/recipe";
import type { VideoProcessorContext } from "../types";

import { videoLogger as log } from "@norish/shared-server/logger";

import { InstagramProcessor } from "./instagram";

/**
 * TikTok video processor.
 * Mirrors Instagram behavior: tries the caption/description first (recipes are
 * often written out in full there), and only falls back to downloading audio
 * and transcribing it via AI when the description doesn't yield a recipe.
 */
export class TikTokProcessor extends InstagramProcessor {
  override readonly name = "TikTokProcessor";

  override async process(context: VideoProcessorContext): Promise<FullRecipeInsertDTO> {
    log.info({ url: context.url }, "Processing TikTok post (using Instagram logic)");

    return super.process(context);
  }
}
