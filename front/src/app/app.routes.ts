import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { InventoryComponent } from './pages/inventory/inventory.component';
import { SalesComponent } from './pages/sales/sales.component';
import { RepairsComponent } from './pages/repairs/repairs.component';
import { InstallationsComponent } from './pages/installations/installations.component';
import { CustomersComponent } from './pages/customers/customers.component';
import { TechniciansComponent } from './pages/technicians/technicians.component';
import { FinanceComponent } from './pages/finance/finance.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { LoginComponent } from './pages/login/login.component';
import { CategoriesComponent } from './pages/categories/categories.component';
import { ShopComponent } from './pages/shop/shop.component';
import { CartComponent } from './pages/cart/cart.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { MessagesComponent } from './pages/messages/messages.component';
import { ClientMessagesComponent } from './pages/client-messages/client-messages.component';
import { ContactComponent } from './pages/contact/contact.component';
import { RoleGuard } from './services/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  // Admin Routes
  { path: 'dashboard', component: DashboardComponent },
  { path: 'inventory', component: InventoryComponent },
  { path: 'categories', component: CategoriesComponent, canActivate: [RoleGuard], data: { role: 'admin' } },
  { path: 'sales', component: SalesComponent },
  { path: 'repairs', component: RepairsComponent },
  { path: 'installations', component: InstallationsComponent },
  { path: 'customers', component: CustomersComponent },
  { path: 'technicians', component: TechniciansComponent },
  { path: 'finance', component: FinanceComponent },
  { path: 'settings', component: SettingsComponent },
  // Client Routes
  { path: 'shop', component: ShopComponent },
  { path: 'cart', component: CartComponent },
  { path: 'checkout', component: CheckoutComponent },
  { path: 'messages', component: MessagesComponent },
  { path: 'client-messages', component: ClientMessagesComponent },
  { path: 'contact', component: ContactComponent },
  // Auth
  { path: 'login', component: LoginComponent },
];
