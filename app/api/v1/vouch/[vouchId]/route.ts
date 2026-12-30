import { NextRequest, NextResponse } from "next/server";
import { getVouchById, revokeVouch, getUserById } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";

interface RouteParams {
  params: Promise<{ vouchId: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { vouchId } = await params;

  const vouch = getVouchById(vouchId);

  if (!vouch) {
    return NextResponse.json(
      { error: "Not Found", message: "Referans bulunamadı" },
      { status: 404 }
    );
  }

  // Check user is involved in this vouch
  if (vouch.voucher_id !== user.id && vouch.vouchee_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Bu referansa erişim yetkiniz yok" },
      { status: 403 }
    );
  }

  const voucher = getUserById(vouch.voucher_id);
  const vouchee = getUserById(vouch.vouchee_id);

  return NextResponse.json({
    id: vouch.id,
    status: vouch.status,
    voucher: voucher
      ? {
          id: voucher.id,
          name: voucher.name,
          photoUrl: voucher.photo_url,
        }
      : null,
    vouchee: vouchee
      ? {
          id: vouchee.id,
          name: vouchee.name,
          photoUrl: vouchee.photo_url,
        }
      : null,
    scoresAtTime: {
      voucher: vouch.voucher_score_at_time,
      vouchee: vouch.vouchee_score_at_time,
    },
    createdAt: vouch.created_at,
    expiresAt: vouch.expires_at,
    revokedAt: vouch.revoked_at,
    revokeReason: vouch.revoke_reason,
    isVoucher: vouch.voucher_id === user.id,
    canRevoke: vouch.voucher_id === user.id && vouch.status === "active",
  });
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const authResult = requireActiveUser(request);
  if ("error" in authResult) {
    return authResult.error;
  }

  const user = authResult.user;
  const { vouchId } = await params;

  const vouch = getVouchById(vouchId);

  if (!vouch) {
    return NextResponse.json(
      { error: "Not Found", message: "Referans bulunamadı" },
      { status: 404 }
    );
  }

  // Only voucher can revoke
  if (vouch.voucher_id !== user.id) {
    return NextResponse.json(
      { error: "Forbidden", message: "Sadece referans veren kişi iptal edebilir" },
      { status: 403 }
    );
  }

  if (vouch.status !== "active") {
    return NextResponse.json(
      { error: "Bad Request", message: `Bu referans zaten ${vouch.status === "expired" ? "süresi dolmuş" : "iptal edilmiş"}` },
      { status: 400 }
    );
  }

  const success = revokeVouch(vouchId, "Referans veren tarafından iptal edildi");

  if (!success) {
    return NextResponse.json(
      { error: "Internal Error", message: "Referans iptal edilemedi" },
      { status: 500 }
    );
  }

  const vouchee = getUserById(vouch.vouchee_id);

  return NextResponse.json({
    success: true,
    message: `${vouchee?.name || "Kullanıcı"} için verilen referans iptal edildi`,
  });
}
