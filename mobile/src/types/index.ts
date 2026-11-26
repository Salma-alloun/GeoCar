export interface User {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
}

export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  registration_number: string;
  daily_price: number;
  status: 'AVAILABLE' | 'RENTED' | 'MAINTENANCE';
  current_location?: {
    latitude: number;
    longitude: number;
  };
}