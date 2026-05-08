import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';


export interface Payment {
  id?: string;
  orderId: string;
  amount: number;
  currency?: string;
  paymentMethod: 'card' | 'mobile_money' | 'bank_transfer' | 'cash';
  paymentIntentId?: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionId?: string;
  paymentDate?: Date;
  notes?: string;
}

export interface PaymentIntent {
  clientSecret: string;
  publishableKey: string;
}

export interface FlutterwaveInit {
  link: string;
  txRef: string;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private apiUrl = `${environment.apiUrl}/api/payments`;

  constructor(private http: HttpClient) { }

  // Initialize payment with Flutterwave
  initializeFlutterwavePayment(payload: any): Observable<FlutterwaveInit> {
    return this.http.post<FlutterwaveInit>(`${this.apiUrl}/flutterwave/init`, payload);
  }

  // Process payment
  processPayment(payment: Payment): Observable<Payment> {
    return this.http.post<Payment>(`${this.apiUrl}`, payment);
  }

  // Get payment by ID
  getPayment(id: string): Observable<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/${id}`);
  }

  // Get payments for order
  getOrderPayments(orderId: string): Observable<Payment[]> {
    return this.http.get<Payment[]>(`${this.apiUrl}/order/${orderId}`);
  }

  // Refund payment
  refundPayment(paymentId: string, amount?: number): Observable<Payment> {
    return this.http.post<Payment>(`${this.apiUrl}/${paymentId}/refund`, { amount });
  }

  // Verify payment with mobile money provider
  verifyMobileMoneyPayment(transactionId: string, phoneNumber: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/verify-mobile-money`, { transactionId, phoneNumber });
  }
}
