import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InstallationService, Installation } from '../../services/installation';
import { CustomerService, Customer } from '../../services/customer';
import { UserService } from '../../services/user';

@Component({
  selector: 'app-installations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './installations.component.html',
  styleUrls: ['./installations.component.css']
})
export class InstallationsComponent implements OnInit {
  installations: Installation[] = [];
  customers: Customer[] = [];
  technicians: any[] = [];
  loading = true;
  showModal = false;
  isEditing = false;

  currentInstallation: Installation = this.initInstallation();

  constructor(
    private installationService: InstallationService,
    private customerService: CustomerService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadInstallations();
    this.loadCustomers();
    this.loadTechnicians();
  }

  initInstallation(): Installation {
    return {
      location: '',
      kitType: '',
      status: 'planned',
      scheduledDate: new Date(),
      customerId: '',
      technicianId: '',
      components: []
    };
  }

  loadCustomers(): void {
    this.customerService.getCustomers().subscribe((data: Customer[]) => this.customers = data);
  }

  loadTechnicians(): void {
    this.userService.getUsers().subscribe((users: any[]) => {
      this.technicians = users.filter((u: any) => u.role === 'technician');
    });
  }

  loadInstallations(): void {
    this.loading = true;
    this.installationService.getInstallations().subscribe({
      next: (data) => {
        this.installations = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading installations:', err);
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentInstallation = this.initInstallation();
    this.showModal = true;
  }

  openEditModal(inst: Installation): void {
    this.isEditing = true;
    this.currentInstallation = { ...inst };
    this.showModal = true;
  }

  saveInstallation(): void {
    if (this.isEditing && this.currentInstallation.id) {
      this.installationService.updateInstallation(this.currentInstallation.id, this.currentInstallation).subscribe(() => {
        this.loadInstallations();
        this.showModal = false;
      });
    } else {
      this.installationService.createInstallation(this.currentInstallation).subscribe(() => {
        this.loadInstallations();
        this.showModal = false;
      });
    }
  }

  deleteInstallation(id: string): void {
    if (confirm('Supprimer ce dossier d\'installation ?')) {
      this.installationService.deleteInstallation(id).subscribe(() => {
        this.loadInstallations();
      });
    }
  }

  getStatusClass(status: string): string {
    switch (status) {
      case 'planned': return 'badge-info';
      case 'in_progress': return 'badge-warning';
      case 'completed': return 'badge-success';
      case 'cancelled': return 'badge-danger';
      default: return '';
    }
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      planned: 'Planifié',
      in_progress: 'En cours',
      completed: 'Terminé',
      cancelled: 'Annulé'
    };
    return labels[status] || status;
  }
}
