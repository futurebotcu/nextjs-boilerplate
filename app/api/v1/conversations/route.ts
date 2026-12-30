import { NextRequest, NextResponse } from "next/server";
import { getUserConversations, getUserById, getConversationMessages } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;

  // Get user's conversations
  const conversations = getUserConversations(user.id);

  // Enrich with partner info and last message
  const enrichedConversations = conversations.map((conv) => {
    const partnerId = conv.user1_id === user.id ? conv.user2_id : conv.user1_id;
    const partner = getUserById(partnerId);

    // Get last message
    const messages = getConversationMessages(conv.id, 1);
    const lastMessage = messages[0] || null;

    return {
      id: conv.id,
      matchId: conv.match_id,
      status: conv.status,
      createdAt: conv.created_at,
      partner: partner
        ? {
            id: partner.id,
            name: partner.name,
            photoUrl: partner.photo_url,
          }
        : null,
      lastMessage: lastMessage
        ? {
            content: lastMessage.content.length > 50
              ? lastMessage.content.substring(0, 50) + "..."
              : lastMessage.content,
            sentAt: lastMessage.created_at,
            isFromMe: lastMessage.sender_id === user.id,
            isRead: !!lastMessage.read_at,
          }
        : null,
    };
  });

  return NextResponse.json({
    conversations: enrichedConversations,
    count: enrichedConversations.length,
  });
}
