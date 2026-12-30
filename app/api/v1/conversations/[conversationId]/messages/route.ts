import { NextRequest, NextResponse } from "next/server";
import {
  getConversationById,
  getConversationMessages,
  createMessage,
  markMessagesAsRead,
  getUserById,
} from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { parseJsonBody } from "@/lib/validation";

interface RouteParams {
  params: Promise<{ conversationId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { conversationId } = await params;

  // Get conversation
  const conversation = getConversationById(conversationId);

  if (!conversation) {
    return NextResponse.json(
      { error: "Not Found", message: "Konuşma bulunamadı" },
      { status: 404 }
    );
  }

  // Check user is part of conversation
  if (conversation.user1_id !== user.id && conversation.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Bu konuşmaya erişim yetkiniz yok" },
      { status: 403 }
    );
  }

  // Check conversation is active
  if (conversation.status !== "active") {
    return NextResponse.json(
      { error: "Gone", message: "Bu konuşma artık aktif değil" },
      { status: 410 }
    );
  }

  // Parse pagination params
  const url = new URL(request.url);
  const limit = Math.min(parseInt(url.searchParams.get("limit") || "50"), 100);
  const offset = parseInt(url.searchParams.get("offset") || "0");

  // Get messages
  const messages = getConversationMessages(conversationId, limit, offset);

  // Mark messages as read
  markMessagesAsRead(conversationId, user.id);

  // Get partner info
  const partnerId = conversation.user1_id === user.id ? conversation.user2_id : conversation.user1_id;
  const partner = getUserById(partnerId);

  // Format messages
  const formattedMessages = messages.map((msg) => ({
    id: msg.id,
    content: msg.content,
    isFromMe: msg.sender_id === user.id,
    readAt: msg.read_at,
    createdAt: msg.created_at,
  }));

  return NextResponse.json({
    conversationId,
    partner: partner
      ? {
          id: partner.id,
          name: partner.name,
          photoUrl: partner.photo_url,
        }
      : null,
    messages: formattedMessages,
    pagination: {
      limit,
      offset,
      hasMore: messages.length === limit,
    },
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { conversationId } = await params;

  // Parse body
  const { data: body, error: parseError } = await parseJsonBody(request);
  if (parseError) {
    return NextResponse.json(
      { error: "Bad Request", message: parseError },
      { status: 400 }
    );
  }

  const { content } = body;

  if (!content || typeof content !== "string") {
    return NextResponse.json(
      { error: "Bad Request", message: "content alanı gerekli" },
      { status: 400 }
    );
  }

  if (content.trim().length === 0) {
    return NextResponse.json(
      { error: "Bad Request", message: "Mesaj boş olamaz" },
      { status: 400 }
    );
  }

  if (content.length > 1000) {
    return NextResponse.json(
      { error: "Bad Request", message: "Mesaj en fazla 1000 karakter olabilir" },
      { status: 400 }
    );
  }

  // Get conversation
  const conversation = getConversationById(conversationId);

  if (!conversation) {
    return NextResponse.json(
      { error: "Not Found", message: "Konuşma bulunamadı" },
      { status: 404 }
    );
  }

  // Check user is part of conversation
  if (conversation.user1_id !== user.id && conversation.user2_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Bu konuşmaya erişim yetkiniz yok" },
      { status: 403 }
    );
  }

  // Check conversation is active
  if (conversation.status !== "active") {
    return NextResponse.json(
      { error: "Gone", message: "Bu konuşma artık aktif değil" },
      { status: 410 }
    );
  }

  // Create message
  const message = createMessage(conversationId, user.id, content.trim());

  return NextResponse.json({
    success: true,
    message: {
      id: message.id,
      content: message.content,
      isFromMe: true,
      createdAt: message.created_at,
    },
  }, { status: 201 });
}
