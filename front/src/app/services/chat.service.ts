import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = `${environment.apiUrl}/api/chat`;

  constructor(private http: HttpClient) {}

  createConversation(email: string) {
    return this.http.post(`${this.apiUrl}/conversations/create`, { email });
  }

  getConversation(id: number) {
    return this.http.get(`${this.apiUrl}/conversations/${id}`);
  }

  getMessages(conversationId: number) {
    return this.http.get(`${this.apiUrl}/conversations/${conversationId}/messages`);
  }

  getConversations() {
    return this.http.get(`${this.apiUrl}/conversations`);
  }

  assignAdmin(conversationId: number) {
    return this.http.post(`${this.apiUrl}/conversations/${conversationId}/assign`, {});
  }

  closeConversation(conversationId: number) {
    return this.http.post(`${this.apiUrl}/conversations/${conversationId}/close`, {});
  }

  getUnreadCount() {
    return this.http.get(`${this.apiUrl}/unread-count`);
  }
}

