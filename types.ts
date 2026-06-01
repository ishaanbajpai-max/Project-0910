export type Platform = "instagram" | "youtube";

export interface Influencer {
  id: number;
  platform: Platform;
  name: string;
  profileUrl: string;
  handle: string | null;
  followersRaw: string | null;
  followersNumeric: number | null;
  commercialsRaw: string | null;
  commercialsNumeric: number | null;
  avgViews: number | null;
  engagement: number | null;
  genre: string | null;
  subGenre: string | null;
  cpv: string | null;
  syncedAt: string;
}

export interface LiveStats {
  followers: number | null;
  followersFormatted: string | null;
  fullName: string | null;
  biography: string | null;
  profilePicUrl: string | null;
  isVerified: boolean | null;
  postsCount: number | null;
  fetchedAt: string;
  source: "apify" | "cache" | "error";
  error?: string;
  /**
   * Public engagement metrics computed from the creator's recent posts.
   * Currently Instagram only. Undefined when the actor returned no posts
   * (e.g. private account, brand-new account, or the actor didn't include
   * the latestPosts array in its response).
   */
  engagement?: LiveEngagement;
}

export interface LiveEngagement {
  /** Average likes per post in the window. */
  avgLikes: number | null;
  /** Average comments per post in the window. */
  avgComments: number | null;
  /** Average plays/views per Reel (video) in the window. Image-only posters return null. */
  avgReelViews: number | null;
  /**
   * Standard public engagement rate: ((avg_likes + avg_comments) / followers) * 100.
   * Returns a percentage — 2.4 means 2.4%. Null if followers count is missing.
   */
  engagementRate: number | null;
  /** How many posts the calc actually used (creators don't all post 30 times in 30 days). */
  postsAnalyzed: number;
  /** Window we filtered to. */
  windowDays: number;
}
