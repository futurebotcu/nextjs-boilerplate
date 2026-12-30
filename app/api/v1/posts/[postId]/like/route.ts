import { NextRequest, NextResponse } from "next/server";
import {
  getPostById,
  getPostLike,
  createPostLike,
  getUserById,
  createMatch,
  checkMutualLike,
} from "@/lib/db";
import { requireActiveUser, generateId } from "@/lib/auth";

interface RouteParams {
  params: Promise<{ postId: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { postId } = await params;

  const post = getPostById(postId);

  if (!post) {
    return NextResponse.json(
      { error: "Not Found", message: "Post not found" },
      { status: 404 }
    );
  }

  // Check if post is in user's mode
  if (post.mode !== user.mode) {
    return NextResponse.json(
      { error: "Forbidden", message: "Post not accessible in your mode" },
      { status: 403 }
    );
  }

  // Check if expired
  if (new Date(post.expires_at) < new Date()) {
    return NextResponse.json(
      { error: "Gone", message: "Post has expired" },
      { status: 410 }
    );
  }

  // Cannot like own post
  if (post.user_id === user.id) {
    return NextResponse.json(
      { error: "Bad Request", message: "Cannot like your own post" },
      { status: 400 }
    );
  }

  // Check if already liked
  const existingLike = getPostLike(postId, user.id);
  if (existingLike) {
    return NextResponse.json(
      { error: "Conflict", message: "Already liked this post" },
      { status: 409 }
    );
  }

  // Create like
  createPostLike({
    id: generateId(),
    post_id: postId,
    user_id: user.id,
    created_at: new Date().toISOString(),
  });

  // Check for mutual like (match)
  let matchCreated = false;
  let matchId: string | undefined;

  if (checkMutualLike(user.id, post.user_id, user.mode)) {
    // Create match
    matchId = generateId();
    try {
      createMatch({
        id: matchId,
        user1_id: user.id < post.user_id ? user.id : post.user_id,
        user2_id: user.id < post.user_id ? post.user_id : user.id,
        mode: user.mode,
        created_at: new Date().toISOString(),
      });
      matchCreated = true;
    } catch {
      // Match might already exist
      matchCreated = false;
    }
  }

  const postAuthor = getUserById(post.user_id);

  return NextResponse.json({
    success: true,
    matchCreated,
    match: matchCreated
      ? {
          id: matchId,
          user: postAuthor
            ? {
                id: postAuthor.id,
                name: postAuthor.name,
                photoUrl: postAuthor.photo_url,
              }
            : null,
        }
      : undefined,
  });
}
