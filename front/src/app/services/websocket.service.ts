import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class WebSocketService {
  private socket: Socket | null = null;
  connected = false;
  private connectedSubject = new BehaviorSubject<boolean>(false);

  constructor() {}

  connect(userId: number, userRole: string): void {
    if (this.socket?.connected) return;

    this.socket = io(environment.socketUrl, {
      query: {
        userId: userId.toString(),
        userRole: userRole
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    this.socket.on('connect', () => {
      this.connected = true;
      this.connectedSubject.next(true);
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
      this.connectedSubject.next(false);
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.connected = false;
      this.connectedSubject.next(false);
    }
  }

  emit(event: string, data?: any): void {
    if (this.socket) {
      this.socket.emit(event, data);
    }
  }

  listen(event: string): Observable<any> {
    return new Observable((observer) => {
      if (this.socket) {
        this.socket.on(event, (data) => {
          observer.next(data);
        });
      }
    });
  }

  isConnected(): Observable<boolean> {
    return this.connectedSubject.asObservable();
  }
}

