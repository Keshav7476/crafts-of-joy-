import { NextRequest, NextResponse } from "next/server";
import { createOrder, isValidSojMediaPath } from "@/lib/store";
import {
  deriveEmailFromId,
  isValidBitsEmail,
  isValidPhone,
  validateBuyerIdMatchesEmail,
} from "@/lib/id-validator";
import { HOSTELS, MESSES, getMessFromHostel } from "@/lib/constants";
import { MessName } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      buyer_name,
      buyer_email,
      buyer_id,
      buyer_phone,
      mess,
      is_self_gift,
      recipient_name,
      recipient_id,
      recipient_hostel,
      recipient_phone,
      pickup_mess,
      items,
      soj_enabled,
      soj_spotify_track_id,
      soj_spotify_title,
      soj_spotify_artist,
      soj_spotify_album_art,
      soj_spotify_url,
      soj_note,
      soj_photo_path,
      soj_audio_path,
    } = body;

    if (!buyer_name || !buyer_email || !buyer_id || !buyer_phone || !mess) {
      return NextResponse.json(
        { error: "Please fill in all buyer details and select a stall." },
        { status: 400 }
      );
    }

    if (!isValidBitsEmail(buyer_email)) {
      return NextResponse.json(
        { error: "Login is restricted to @goa.bits-pilani.ac.in accounts." },
        { status: 400 }
      );
    }

    const buyerIdCheck = validateBuyerIdMatchesEmail(buyer_id, buyer_email);
    if (!buyerIdCheck.valid) {
      return NextResponse.json({ error: "Invalid ID." }, { status: 400 });
    }

    if (!isValidPhone(buyer_phone)) {
      return NextResponse.json(
        { error: "Please enter a valid buyer phone number." },
        { status: 400 }
      );
    }

    if (!MESSES.includes(mess as MessName)) {
      return NextResponse.json({ error: "Invalid mess/stall selected." }, { status: 400 });
    }

    let finalRecipientName = buyer_name.trim();
    let finalRecipientId = buyerIdCheck.normalizedId;
    let finalRecipientEmail = buyerIdCheck.email;
    let finalRecipientHostel = mess;
    let finalRecipientPhone = buyer_phone.trim();
    let assignedMess: MessName = mess as MessName;

    if (!is_self_gift) {
      if (!recipient_name || !recipient_id || !recipient_hostel || !recipient_phone) {
        return NextResponse.json(
          { error: "Please complete all recipient details or select 'Gift to myself'." },
          { status: 400 }
        );
      }

      const recIdCheck = deriveEmailFromId(recipient_id);
      if (!recIdCheck.valid) {
        return NextResponse.json(
          { error: "Invalid recipient ID." },
          { status: 400 }
        );
      }

      if (!HOSTELS.includes(recipient_hostel)) {
        return NextResponse.json(
          { error: "Please select a valid recipient hostel." },
          { status: 400 }
        );
      }

      if (!isValidPhone(recipient_phone)) {
        return NextResponse.json(
          { error: "Please enter a valid recipient phone number." },
          { status: 400 }
        );
      }

      finalRecipientName = recipient_name.trim();
      finalRecipientId = recIdCheck.normalizedId;
      finalRecipientEmail = recIdCheck.email;
      finalRecipientHostel = recipient_hostel;
      finalRecipientPhone = recipient_phone.trim();
      // Auto-assign delivery stall from recipient's hostel, unless buyer manually edited it
      if (pickup_mess && MESSES.includes(pickup_mess as MessName)) {
        assignedMess = pickup_mess as MessName;
      } else {
        assignedMess = getMessFromHostel(recipient_hostel, mess as MessName);
      }
    }

    const wantSoj = Boolean(soj_enabled && !is_self_gift);
    const cleanTrackId = String(soj_spotify_track_id || "").trim();
    const cleanNote = String(soj_note || "").trim().slice(0, 250);
    const cleanPhotoPath = String(soj_photo_path || "").trim();
    const cleanAudioPath = String(soj_audio_path || "").trim();

    if (wantSoj) {
      if (cleanTrackId && !/^[A-Za-z0-9]{22}$/.test(cleanTrackId)) {
        return NextResponse.json(
          { error: "Invalid Spotify track ID." },
          { status: 400 }
        );
      }
      if (cleanPhotoPath && !isValidSojMediaPath(cleanPhotoPath)) {
        return NextResponse.json(
          { error: "Invalid photo attachment reference." },
          { status: 400 }
        );
      }
      if (cleanAudioPath && !isValidSojMediaPath(cleanAudioPath)) {
        return NextResponse.json(
          { error: "Invalid voice note attachment reference." },
          { status: 400 }
        );
      }
      if (!cleanTrackId && !cleanPhotoPath && !cleanAudioPath && !cleanNote) {
        return NextResponse.json(
          {
            error:
              "Please add at least a Spotify song, photo, voice note, or short message for your Scan of Joy.",
          },
          { status: 400 }
        );
      }
    }

    const result = await createOrder({
      buyer_name: buyer_name.trim(),
      buyer_email: buyer_email.trim().toLowerCase(),
      buyer_id: buyerIdCheck.normalizedId,
      buyer_phone: buyer_phone.trim(),
      mess: assignedMess,
      is_self_gift: Boolean(is_self_gift),
      recipient_name: finalRecipientName,
      recipient_id: finalRecipientId,
      recipient_email: finalRecipientEmail,
      recipient_hostel: finalRecipientHostel,
      recipient_phone: finalRecipientPhone,
      items: Array.isArray(items) ? items : [],
      soj_enabled: wantSoj,
      soj_spotify_track_id: wantSoj && cleanTrackId ? cleanTrackId : null,
      soj_spotify_title:
        wantSoj && cleanTrackId ? String(soj_spotify_title || "").trim() || null : null,
      soj_spotify_artist:
        wantSoj && cleanTrackId ? String(soj_spotify_artist || "").trim() || null : null,
      soj_spotify_album_art:
        wantSoj && cleanTrackId
          ? String(soj_spotify_album_art || "").trim() || null
          : null,
      soj_spotify_url:
        wantSoj && cleanTrackId ? String(soj_spotify_url || "").trim() || null : null,
      soj_note: wantSoj && cleanNote ? cleanNote : null,
      soj_photo_path: wantSoj && cleanPhotoPath ? cleanPhotoPath : null,
      soj_audio_path: wantSoj && cleanAudioPath ? cleanAudioPath : null,
    });

    if (!result.ok || !result.order) {
      return NextResponse.json(
        { error: result.error || "Unable to place order." },
        { status: 400 }
      );
    }

    // Never expose otp_code to the buyer response
    const { otp_code: _omit, ...safeOrder } = result.order;
    void _omit;

    return NextResponse.json({ order: safeOrder }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
