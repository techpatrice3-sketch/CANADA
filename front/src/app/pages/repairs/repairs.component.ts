import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RepairService, Repair } from '../../services/repair';
import { CustomerService, Customer } from '../../services/customer';

@Component({
  selector: 'app-repairs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './repairs.component.html',
  styleUrls: ['./repairs.component.css']
})
export class RepairsComponent implements OnInit {
  repairs: Repair[] = [];
  customers: Customer[] = [];
  loading = true;
  showModal = false;
  isEditing = false;

  currentRepair: Repair = this.initRepair();

  constructor(
    private repairService: RepairService,
    private customerService: CustomerService
  ) {}

  ngOnInit(): void {
    this.loadRepairs();
    this.loadCustomers();
  }

  initRepair(): Repair {
    return {
      deviceType: '',
      brand: '',
      serialNumber: '',
      reportedIssue: '',
      status: 'received',
      priority: 'normal',
      estimatedCost: 0,
      customerId: ''
    };
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe((data: Customer[]) => {
      this.customers = data;
    });
  }

  loadRepairs(): void {
    this.loading = true;
    this.repairService.getRepairs().subscribe({
      next: (data) => {
        this.repairs = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading repairs:', err);
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentRepair = this.initRepair();
    this.showModal = true;
  }

  openEditModal(repair: Repair): void {
    this.isEditing = true;
    this.currentRepair = { ...repair };
    this.showModal = true;
  }

  saveRepair(): void {
    if (this.isEditing && this.currentRepair.id) {
      this.repairService.updateRepair(this.currentRepair.id, this.currentRepair).subscribe(() => {
        this.loadRepairs();
        this.showModal = false;
      });
    } else {
      this.repairService.createRepair(this.currentRepair).subscribe(() => {
        this.loadRepairs();
        this.showModal = false;
      });
    }
  }

  deleteRepair(id: string): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce dossier de réparation ?')) {
      this.repairService.deleteRepair(id).subscribe(() => {
        this.loadRepairs();
      });
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'received': return 'badge-info';
      case 'in_diagnosis': return 'badge-warning';
      case 'repairing': return 'badge-warning';
      case 'ready': return 'badge-success';
      case 'delivered': return 'badge-success';
      case 'cancelled': return 'badge-danger';
      default: return '';
    }
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      received: 'Reçu',
      in_diagnosis: 'Diagnostic',
      repairing: 'En réparation',
      waiting_for_parts: 'Attente pièces',
      ready: 'Prêt',
      delivered: 'Livré',
      cancelled: 'Annulé'
    };
    return labels[status] || status;
  }
}
