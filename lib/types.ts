export type MessName = "A Mess" | "C Mess" | "D Mess";

export type StockLocation = MessName | "Reserve";

export type OrderStatus = "Pending OTP" | "Placed" | "Delivered" | "Cancelled";

export type SojStatus = "none" | "pending" | "approved" | "disapproved";

export interface SpotifyTrackSummary {
  id: string;
  title: string;
  artist: string;
  album?: string;
  albumArt?: string | null;
  url: string;
}

export interface SafeRecipientSoj {
  id: string;
  order_code: string;
  mess: MessName;
  items: OrderItem[];
  created_at: string;
  soj_spotify_track_id?: string | null;
  soj_spotify_title?: string | null;
  soj_spotify_artist?: string | null;
  soj_spotify_album_art?: string | null;
  soj_spotify_url?: string | null;
  soj_photo_url?: string | null;
  soj_audio_url?: string | null;
  soj_note: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  artisan_group: string;
  low_stock_threshold: number;
  image_url?: string | null;
  active: boolean;
}

export interface InventoryItem {
  product_id: string;
  mess: MessName;
  total: number;
  reserved: number;
  updated_at: string;
}

export interface InventoryHistoryEntry {
  id: string;
  product_id: string;
  product_name: string;
  mess: MessName | "Reserve";
  changed_by: string;
  old_value: number;
  new_value: number;
  reason: string;
  created_at: string;
}

export interface OrderItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  order_code: string;
  buyer_name: string;
  buyer_email: string;
  buyer_id: string;
  buyer_phone: string;
  mess: MessName;
  is_self_gift: boolean;
  recipient_name: string;
  recipient_id: string;
  recipient_email: string;
  recipient_hostel: string;
  recipient_phone: string;
  items: OrderItem[];
  subtotal: number;
  status: OrderStatus;
  otp_code: string;
  otp_expires_at: string;
  otp_verified_at?: string | null;
  delivered_at?: string | null;
  cancelled_at?: string | null;
  email_sent_at?: string | null;
  email_batch_id?: string | null;
  soj_enabled?: boolean;
  soj_status?: SojStatus;
  soj_spotify_track_id?: string | null;
  soj_spotify_title?: string | null;
  soj_spotify_artist?: string | null;
  soj_spotify_album_art?: string | null;
  soj_spotify_url?: string | null;
  soj_note?: string | null;
  soj_photo_path?: string | null;
  soj_audio_path?: string | null;
  soj_reviewed_by?: string | null;
  soj_reviewed_at?: string | null;
  created_at: string;
}

export interface EmailLog {
  id: string;
  order_id?: string | null;
  order_code: string;
  recipient_email: string;
  subject: string;
  body: string;
  status: "sent" | "failed";
  error_message?: string | null;
  batch_id?: string | null;
  recipient_count?: number;
  bcc_recipients?: string[];
  mess_label?: string;
  sent_at: string;
}

export interface EmailTemplate {
  subject: string;
  body: string;
}

export interface ProductWithStock extends Product {
  reserve: number;
  stock: Record<
    MessName,
    {
      total: number;
      reserved: number;
      delivered: number;
      not_delivered: number;
      available: number;
    }
  >;
}
