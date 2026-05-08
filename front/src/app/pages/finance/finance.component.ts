import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FinanceService, Transaction } from '../../services/finance';

@Component({
  selector: 'app-finance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './finance.component.html',
  styleUrls: ['./finance.component.css']
})
export class FinanceComponent implements OnInit {
  transactions: Transaction[] = [];
  loading = true;
  totalIncome = 0;
  totalExpense = 0;
  showModal = false;

  currentTransaction: Transaction = this.initTransaction();

  constructor(private financeService: FinanceService) {}

  ngOnInit(): void {
    this.loadTransactions();
  }

  initTransaction(): Transaction {
    return {
      type: 'income',
      amount: 0,
      description: '',
      category: 'Vente',
      date: new Date()
    };
  }

  loadTransactions(): void {
    this.loading = true;
    this.financeService.getTransactions().subscribe({
      next: (data) => {
        this.transactions = data;
        this.calculateTotals();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading transactions:', err);
        this.loading = false;
      }
    });
  }

  openAddModal(): void {
    this.currentTransaction = this.initTransaction();
    this.showModal = true;
  }

  saveTransaction(): void {
    this.financeService.createTransaction(this.currentTransaction).subscribe(() => {
      this.loadTransactions();
      this.showModal = false;
    });
  }

  calculateTotals(): void {
    this.totalIncome = this.transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + Number(t.amount), 0);
    
    this.totalExpense = this.transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + Number(t.amount), 0);
  }

  get netBalance(): number {
    return this.totalIncome - this.totalExpense;
  }
}
