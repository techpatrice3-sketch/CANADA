import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, CreateUserRequest, User } from '../../services/user';

@Component({
  selector: 'app-technicians',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './technicians.component.html',
  styleUrls: ['./technicians.component.css']
})
export class TechniciansComponent implements OnInit {
  technicians: User[] = [];
  searchQuery = '';
  loading = true;
  showModal = false;
  isEditing = false;

  currentTechnician: CreateUserRequest = {
    username: '',
    password: '',
    email: '',
    fullName: '',
    role: 'technician'
  };

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadTechnicians();
  }

  loadTechnicians(): void {
    this.loading = true;
    this.userService.getUsers().subscribe({
      next: (users) => {
        this.technicians = users.filter(user => user.role === 'technician');
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading technicians:', err);
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.isEditing = false;
    this.currentTechnician = {
      username: '',
      password: '',
      email: '',
      fullName: '',
      role: 'technician'
    };
    this.showModal = true;
  }

  saveTechnician(): void {
    if (!this.currentTechnician.username || !this.currentTechnician.password || !this.currentTechnician.email || !this.currentTechnician.fullName) {
      return;
    }

    this.userService.createUser(this.currentTechnician).subscribe({
      next: () => {
        this.loadTechnicians();
        this.showModal = false;
      },
      error: (err) => {
        console.error('Error saving technician:', err);
      }
    });
  }

  get filteredTechnicians(): User[] {
    const q = this.searchQuery.toLowerCase();
    return this.technicians.filter((user) =>
      (user.fullName || '').toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q)
    );
  }
}
