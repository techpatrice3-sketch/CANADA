import { Component, OnInit } from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { environment } from '../../../environments/environment';
import { Category, CategoryService } from '../../services/category';
import { Product, ProductService } from '../../services/product';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inventory.component.html',
  styleUrls: ['./inventory.component.css'],
})
export class InventoryComponent implements OnInit {
  products: Product[] = [];
  categories: Category[] = [];

  searchQuery = '';
  selectedCategoryId = '';
  selectedStatus: string = '';

  get filteredProducts(): Product[] {
    const q = (this.searchQuery || '').toLowerCase();

    return this.products.filter((p) => {
      const matchesQuery =
        !q ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      const matchesCategory =
        !this.selectedCategoryId || p.categoryId === this.selectedCategoryId;
      const matchesStatus = !this.selectedStatus || p.status === this.selectedStatus;

      return matchesQuery && matchesCategory && matchesStatus;
    });
  }

  get finishedProducts(): Product[] {
    // Retourne les produits avec stock faible (<=5) ou rupture
    const threshold = this.selectedCategoryId ? 0 : 5;
    return this.products
      .filter((p) => p.stockQuantity <= threshold)
      .sort((a, b) => a.stockQuantity - b.stockQuantity); // Trier par stock croissant (les vides en premier)
  }

  loading = true;
  showModal = false;
  isEditing = false;

  // Form Model
  currentProduct: Product = this.initProduct();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    this.loadProducts();
    this.loadCategories();
  }

  initProduct(): Product {
    return {
      name: '',
      description: '',
      price: 0,
      stockQuantity: 0,
      status: 'available',
      categoryId: '',
      photo: '',
    };
  }

  // Méthode pour capturer l'image sélectionnée et la convertir en Base64
  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Compression en JPEG (qualité 0.7) pour réduire drastiquement la taille du payload
          this.currentProduct.photo = canvas.toDataURL('image/jpeg', 0.7);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe((data: Category[]) => {
      this.categories = data;
    });
  }

  loadProducts(): void {
    this.loading = true;
    this.productService.getProducts().subscribe({
      next: (data) => {
        this.products = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading products:', err);
        this.loading = false;
      },
    });
  }

  // Résout l'URL de l'image pour l'affichage
  getProductImage(photo: string): string {
    if (!photo) return '';
    // Si c'est du base64 (en cours d'ajout), on l'affiche directement
    if (photo.startsWith('data:image')) return photo;
    // Sinon, on pointe vers le dossier public du backend
    // On suppose que le backend renvoie un chemin relatif type 'public/uploads/nom.jpg'
    const baseUrl = environment.apiUrl;
    return photo.startsWith('/') ? `${baseUrl}${photo}` : `${baseUrl}/${photo}`;
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentProduct = this.initProduct();
    this.showModal = true;
  }

  openEditModal(product: Product): void {
    this.isEditing = true;
    this.currentProduct = { ...product };
    this.showModal = true;
  }

  saveProduct(): void {
    // Validation : On vérifie si une image a été insérée
    if (!this.currentProduct.photo) {
      alert("L'insertion d'une image est obligatoire pour enregistrer un produit !");
      return;
    }

    if (this.isEditing && this.currentProduct.id) {
      this.productService
        .updateProduct(this.currentProduct.id, this.currentProduct)
        .subscribe(() => {
          this.loadProducts();
          this.showModal = false;
        });
    } else {
      this.productService.createProduct(this.currentProduct).subscribe(() => {
        this.loadProducts();
        this.showModal = false;
      });
    }
  }

  deleteProduct(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) {
      this.productService.deleteProduct(id).subscribe(() => {
        this.loadProducts();
      });
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'available':
        return 'available';
      case 'out_of_stock':
        return 'out';
      case 'on_order':
        return 'low';
      default:
        return '';
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'available':
        return 'En stock';
      case 'out_of_stock':
        return 'Rupture';
      case 'on_order':
        return 'Sur commande';
      default:
        return status;
    }
  }
}

