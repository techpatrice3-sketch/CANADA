import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth';

@Injectable({
    providedIn: 'root'
})
export class RoleGuard implements CanActivate {
    constructor(private authService: AuthService, private router: Router) { }

    canActivate(route: ActivatedRouteSnapshot): boolean {
        const expectedRole = route.data['role'];
        const user = this.authService.getUser();

        if (!this.authService.isLoggedIn() || (expectedRole && user?.role !== expectedRole)) {
            alert("Accès refusé : vous n'avez pas les permissions nécessaires.");
            this.router.navigate(['/dashboard']);
            return false;
        }
        return true;
    }
}