import { NextRequest, NextResponse } from "next/server";
import { getPostById, deletePost, getUserById, getPostLikeCount } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

interface RouteParams {
  params: Promise<{ postId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

  const author = getUserById(post.user_id);
  const likeCount = getPostLikeCount(post.id);

  return NextResponse.json({
    id: post.id,
    content: post.content,
    createdAt: post.created_at,
    expiresAt: post.expires_at,
    likeCount,
    author: author
      ? {
          id: author.id,
          name: author.name,
          photoUrl: author.photo_url,
        }
      : null,
    isOwn: post.user_id === user.id,
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

  if (post.user_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Cannot delete other user's post" },
      { status: 403 }
    );
  }

  const deleted = deletePost(postId, user.id);

  if (!deleted) {
    return NextResponse.json(
      { error: "Internal Error", message: "Failed to delete post" },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
