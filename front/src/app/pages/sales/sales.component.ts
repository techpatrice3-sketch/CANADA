import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProductService, Product } from '../../services/product';
import { OrderService, OrderData } from '../../services/order';
import { PdfService } from '../../services/pdf';
import { environment } from '../../../environments/environment';



interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './sales.component.html',
  styleUrls: ['./sales.component.css']
})
export class SalesComponent implements OnInit {
  products: Product[] = [];
  cart: CartItem[] = [];
  searchQuery: string = '';
  paymentMethod: string = 'cash';
  discount: number = 0;
  tax: number = 0;
  isCartCollapsed: boolean = false;

  constructor(
    private productService: ProductService,
    private orderService: OrderService,
    private pdfService: PdfService
  ) { }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productService.getProducts().subscribe(data => {
      this.products = data;
    });
  }

  getProductImage(photo: string): string {
    if (!photo) return '';
    if (photo.startsWith('data:image')) return photo;
    // On pointe vers le serveur backend qui sert le dossier public
    const baseUrl = environment.apiUrl;
    return photo.startsWith('/') ? `${baseUrl}${photo}` : `${baseUrl}/${photo}`;
  }

  get filteredProducts() {
    return this.products.filter(p =>
      p.name.toLowerCase().includes(this.searchQuery.toLowerCase())
    );
  }

  addToCart(product: Product): void {
    if (product.stockQuantity <= 0) {
      alert('Stock insuffisant !');
      return;
    }
    const existing = this.cart.find(item => item.product.id === product.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ product, quantity: 1 });
    }
  }

  removeFromCart(index: number): void {
    this.cart.splice(index, 1);
  }

  updateQuantity(index: number, delta: number): void {
    const item = this.cart[index];
    item.quantity += delta;
    if (item.quantity <= 0) {
      this.removeFromCart(index);
    }
  }

  get subtotal(): number {
    return this.cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }

  get total(): number {
    // Convertir en nombre pour éviter les erreurs si le champ est vide
    const disc = Number(this.discount) || 0;
    const tx = Number(this.tax) || 0;
    return this.subtotal - disc + tx;
  }

  clearCart(): void {
    this.cart = [];
  }

  toggleCart(): void {
    this.isCartCollapsed = !this.isCartCollapsed;
  }

  checkout(): void {
    if (this.cart.length === 0) return;

    const orderData: OrderData = {
      items: this.cart.map(item => ({
        productId: item.product.id!,
        quantity: item.quantity,
        unitPrice: item.product.price
      })),
      paymentMethod: this.paymentMethod,
      discount: Number(this.discount) || 0,
      tax: Number(this.tax) || 0,
      subtotal: this.subtotal,
      totalAmount: this.total,
      paidAmount: this.total // Add this line
    };

    this.orderService.createOrder(orderData).subscribe({
      next: (res) => {
        alert('Vente enregistrée avec succès !');

        // Generate PDF
        this.pdfService.generateReceipt({
          ...orderData,
          orderNumber: res.orderNumber,
          items: this.cart.map(item => ({
            productName: item.product.name,
            quantity: item.quantity,
            unitPrice: item.product.price
          }))
        });

        this.clearCart();
        this.loadProducts(); // Refresh stock
      },
      error: (err) => {
        console.error('Checkout error:', err);
        alert('Erreur lors de la vente.');
      }
    });
  }
}
