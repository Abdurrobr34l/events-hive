export interface CreateBookingData {
  event_id: number;
  tickets_booked: number;
}

export interface BookingRecord extends CreateBookingData {
  id: number;
  total_price: string;
  status: "confirmed" | "cancelled";
  created_at: Date;
  updated_at: Date;
}
