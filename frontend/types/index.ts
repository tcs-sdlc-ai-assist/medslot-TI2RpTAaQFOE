export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: 'Patient' | 'Clinician' | 'Admin' | 'FrontDesk';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone: string;
  role: string;
}

export interface Clinician {
  id: string;
  clinicId: string;
  specialty: string;
  languages: string;
  consultationFee: number;
  bio: string;
  averageRating: number;
  reviewCount: number;
  user?: User;
}

export interface Slot {
  startUtc: string;
  endUtc: string;
  available: boolean;
}

export interface Appointment {
  id: string;
  patientId: string;
  clinicianId: string;
  serviceId: string;
  startUtc: string;
  status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled';
  paymentId?: string;
  clinician?: Clinician;
  service?: ServiceType;
  createdAt: string;
}

export interface ServiceType {
  id: string;
  clinicId: string;
  name: string;
  durationMin: number;
  price: number;
  mode: 'InPerson' | 'Video' | 'Both';
}

export interface Payment {
  id: string;
  appointmentId: string;
  amount: number;
  currency: string;
  status: 'Pending' | 'Succeeded' | 'Failed';
  intentId: string;
}

export interface PaymentIntentRequest {
  appointmentId: string;
  amount: number;
  currency: string;
}

export interface PaymentIntentResponse {
  paymentIntentId: string;
  clientSecret: string;
  status: string;
}

export interface Invoice {
  id: string;
  appointmentId: string;
  amount: number;
  currency: string;
  issuedAt: string;
  pdfUrl?: string;
}

export interface VisitNote {
  id: string;
  appointmentId: string;
  body: string;
  createdBy: string;
  attachments?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  appointmentId: string;
  patientId: string;
  clinicianId: string;
  rating: number;
  comment: string;
  isModerated: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  action: string;
  entity: string;
  entityId: string;
  atUtc: string;
  details?: string;
}

export interface ClinicConfig {
  id: string;
  clinicId: string;
  settings: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ErrorResponse {
  status: number;
  message: string;
}
