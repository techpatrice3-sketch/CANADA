import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService, CartItem } from '../../services/cart';
import { PaymentService } from '../../services/payment';
import { OrderService } from '../../services/order';
import { CustomerAuthService } from '../../services/customer-auth';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.css']
})
export class CheckoutComponent implements OnInit {
  cartItems: CartItem[] = [];
  cartTotal = 0;

  // Checkout form
  customerName = '';
  customerEmail = '';
  customerPhone = '';
  shippingAddress = '';
  city = '';
  zipCode = '';

  // Payment options
  paymentMethod: 'card' | 'mobile_money' | 'bank_transfer' | 'cash' = 'mobile_money';
  mobileMoneyPhone = '';
  
  // Pricing
  subtotal = 0;
  tax = 0;
  shipping = 5000;
  total = 0;

  processing = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private cartService: CartService,
    private paymentService: PaymentService,
    private orderService: OrderService,
    private customerAuth: CustomerAuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
      this.calculateTotals();
    });

    this.cartService.cartTotal$.subscribe(total => {
      this.cartTotal = total;
      this.calculateTotals();
    });
  }

  calculateTotals(): void {
    this.subtotal = this.cartTotal;
    this.tax = Math.round(this.subtotal * 0.18);
    this.total = this.subtotal + this.tax + this.shipping;
  }

  validateForm(): string | null {
    if (!this.customerName.trim()) return 'Le nom est requis';
    if (!this.customerEmail.trim()) return 'L\'email est requis';
    if (!this.customerPhone.trim()) return 'Le téléphone est requis';
    if (!this.shippingAddress.trim()) return 'L\'adresse de livraison est requise';
    if (!this.city.trim()) return 'La ville est requise';
    if (!this.zipCode.trim()) return 'Le code postal est requis';
    
    if (this.paymentMethod === 'mobile_money' && !this.mobileMoneyPhone.trim()) {
      return 'Le numéro de téléphone Mobile Money est requis';
    }

    return null;
  }

  async processCheckout(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';

    const error = this.validateForm();
    if (error) {
      this.errorMessage = error;
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'Votre panier est vide';
      return;
    }

    this.processing = true;

    const customerPayload = {
      name: this.customerName,
      email: this.customerEmail,
      phone: this.customerPhone
    };

    this.customerAuth.quickRegister(customerPayload).subscribe({
      next: (authResponse) => {
        const customerId = authResponse.customer?.id;
        if (!customerId) {
          this.errorMessage = 'Impossible d’identifier le client.';
          this.processing = false;
          return;
        }

        const orderPayload: any = {
          customerId,
          customer: {
            name: this.customerName,
            email: this.customerEmail,
            phone: this.customerPhone,
            address: this.shippingAddress,
            city: this.city
          },
          items: this.cartItems.map(item => ({
            productId: item.product.id!,
            quantity: item.quantity,
            unitPrice: item.product.price
          })),
          paymentMethod: this.paymentMethod,
          discount: 0,
          tax: this.tax,
          subtotal: this.subtotal,
          totalAmount: this.total,
          paidAmount: this.paymentMethod === 'cash' ? this.total : 0,
          deliveryAddress: this.shippingAddress
        };

        this.orderService.createOrder(orderPayload).subscribe({
          next: (createdOrder) => {
            const payment: any = {
              orderId: createdOrder.id!,
              amount: this.total,
              paymentMethod: this.paymentMethod,
              status: this.paymentMethod === 'cash' ? 'completed' : 'pending',
              notes: `Paiement pour la commande ${createdOrder.orderNumber || createdOrder.id}`
            };

            if (this.paymentMethod === 'card') {
              this.paymentService.initializeFlutterwavePayment({
                amount: this.total,
                currency: 'XOF',
                orderId: createdOrder.id!,
                customer: {
                  name: this.customerName,
                  email: this.customerEmail,
                  phone: this.customerPhone
                }
              }).subscribe({
                next: (result) => {
                  if (result && result.link) {
                    window.location.href = result.link;
                  } else {
                    this.errorMessage = 'Impossible de démarrer le paiement Flutterwave.';
                    this.processing = false;
                  }
                },
                error: () => {
                  this.errorMessage = 'Erreur lors de l’appel à Flutterwave.';
                  this.processing = false;
                }
              });
              return;
            }

            if (this.paymentMethod === 'mobile_money') {
              this.paymentService.verifyMobileMoneyPayment(this.mobileMoneyPhone, this.mobileMoneyPhone).subscribe({
                next: (result) => {
                  if (result.success) {
                    this.paymentService.processPayment(payment).subscribe({
                      next: () => this.completePayment(createdOrder.id!, this.total),
                      error: () => {
                        this.errorMessage = 'Erreur lors de l’enregistrement du paiement Mobile Money.';
                        this.processing = false;
                      }
                    });
                  } else {
                    this.errorMessage = 'Erreur de paiement Mobile Money. Veuillez réessayer.';
                    this.processing = false;
                  }
                },
                error: () => {
                  this.errorMessage = 'Impossible de vérifier le paiement Mobile Money.';
                  this.processing = false;
                }
              });
              return;
            }

            if (this.paymentMethod === 'cash') {
              this.paymentService.processPayment(payment).subscribe({
                next: () => this.completePayment(createdOrder.id!, this.total),
                error: () => {
                  this.errorMessage = 'Erreur lors de l’enregistrement du paiement en espèces.';
                  this.processing = false;
                }
              });
              return;
            }

            this.successMessage = '✅ Commande enregistrée. Veuillez finaliser le paiement.';
            this.cartService.clearCart();
            this.processing = false;
            setTimeout(() => this.router.navigate(['/orders']), 2000);
          },
          error: () => {
            this.errorMessage = 'Erreur lors de la création de la commande.';
            this.processing = false;
          }
        });
      },
      error: () => {
        this.errorMessage = 'Erreur lors de l’enregistrement du client.';
        this.processing = false;
      }
    });
  }

  private completePayment(orderId: string, amount: number): void {
    this.orderService.updateOrder(orderId, {
      status: 'paid',
      paidAmount: amount
    }).subscribe({
      next: () => {
        this.successMessage = '✅ Commande confirmée! Merci pour votre achat.';
        this.cartService.clearCart();
        this.processing = false;

        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 2000);
      },
      error: () => {
        this.errorMessage = 'Erreur lors de la confirmation de la commande.';
        this.processing = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/cart']);
  }
}
