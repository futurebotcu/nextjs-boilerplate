import { NextRequest, NextResponse } from "next/server";
import {
  createPost,
  getPostsByMode,
  getDailyLimits,
  incrementPostCount,
  getUserById,
} from "@/lib/db";
import { requireActiveUser, generateId } from "@/lib/auth";
import { validatePostInput, parseJsonBody, getTodayDateString } from "@/lib/validation";

const MAX_POSTS_PER_DAY = 1;

export async function GET(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const url = new URL(request.url);

  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);
  const offset = parseInt(url.searchParams.get("offset") || "0");

  // Get posts for user's mode
  const posts = getPostsByMode(user.mode, limit, offset);

  // Enrich with author info
  const enrichedPosts = posts.map((post) => {
    const author = getUserById(post.user_id);
    return {
      id: post.id,
      content: post.content,
      createdAt: post.created_at,
      expiresAt: post.expires_at,
      author: author
        ? {
            id: author.id,
            name: author.name,
            photoUrl: author.photo_url,
          }
        : null,
      isOwn: post.user_id === user.id,
    };
  });

  return NextResponse.json({
    posts: enrichedPosts,
    pagination: {
      limit,
      offset,
      hasMore: posts.length === limit,
    },
  });
}

export async function POST(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const today = getTodayDateString();

  // Check daily limit
  const dailyLimits = getDailyLimits(user.id, today);
  if (dailyLimits.post_count >= MAX_POSTS_PER_DAY) {
    // Calculate next post time (midnight tomorrow)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);

    return NextResponse.json(
      {
        error: "Rate Limit Exceeded",
        message: "Daily post limit reached",
        limit: MAX_POSTS_PER_DAY,
        nextPostAt: tomorrow.toISOString(),
      },
      { status: 429 }
    );
  }

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  // Validate input
  const validation = validatePostInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Validation Error", errors: validation.errors },
      { status: 400 }
    );
  }

  const { content } = validation.data!;

  // Create post
  const post = createPost({
    id: generateId(),
    user_id: user.id,
    content,
    mode: user.mode,
  });

  // Increment daily count
  incrementPostCount(user.id, today);

  return NextResponse.json(
    {
      id: post.id,
      content: post.content,
      createdAt: post.created_at,
      expiresAt: post.expires_at,
      remainingToday: MAX_POSTS_PER_DAY - (dailyLimits.post_count + 1),
    },
    { status: 201 }
  );
}
