import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessagingService, Conversation, Message } from '../../services/messaging';
import { AuthService } from '../../services/auth';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-messages',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.css']
})
export class MessagesComponent implements OnInit, OnDestroy {
  conversations: Conversation[] = [];
  selectedConversation: Conversation | null = null;
  messages: Message[] = [];

  newMessage = '';
  conversationSubject = '';
  showNewConversationForm = false;

  loading = true;
  sendingMessage = false;

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  isAdmin = false;
  currentUser: any = null;
  private subscriptions = new Subscription();
  private pollInterval: Subscription | null = null;

  constructor(
    private messagingService: MessagingService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getUser();
    this.isAdmin = this.currentUser?.role === 'admin' || this.currentUser?.role === 'support';
    this.loadConversations();
    this.startPolling();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    if (this.pollInterval) this.pollInterval.unsubscribe();
  }

  loadConversations(): void {
    if (this.isAdmin) {
      this.messagingService.getAllConversations().subscribe({
        next: (data) => {
          this.conversations = data;
          this.loading = false;
          if (data.length > 0 && !this.selectedConversation) {
            this.selectConversation(data[0]);
          }
        },
        error: (err) => {
          console.error('Error loading admin conversations:', err);
          this.loading = false;
        }
      });
      return;
    }

    const customerId = localStorage.getItem('customerId') || 'guest_user';

    this.messagingService.getConversations(customerId).subscribe({
      next: (data) => {
        this.conversations = data;
        this.loading = false;
        if (data.length > 0 && !this.selectedConversation) {
          this.selectConversation(data[0]);
        }
      },
      error: (err) => {
        console.error('Error loading conversations:', err);
        this.loading = false;
      }
    });
  }

  selectConversation(conversation: Conversation): void {
    this.selectedConversation = conversation;
    this.loadMessages(conversation.id!);
  }

  loadMessages(conversationId: string): void {
    this.messagingService.getMessages(conversationId).subscribe({
      next: (data) => {
        this.messages = data;
        this.scrollToBottom();
      },
      error: (err) => console.error('Error loading messages:', err)
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.selectedConversation) {
      return;
    }

    this.sendingMessage = true;
    const senderRole = this.isAdmin ? 'admin' : 'customer';
    const message: Omit<Message, 'id' | 'createdAt'> = {
      conversationId: this.selectedConversation.id!,
      senderId: senderRole === 'admin' ? 'admin_' + Date.now() : 'customer_' + Date.now(),
      senderName: this.currentUser?.fullName || localStorage.getItem('customerName') || 'Client',
      senderRole,
      content: this.newMessage
    };

    this.messagingService.sendMessage(message).subscribe({
      next: (sentMessage) => {
        this.messages.push(sentMessage);
        this.newMessage = '';
        this.sendingMessage = false;
        this.scrollToBottom();
      },
      error: (err) => {
        console.error('Error sending message:', err);
        this.sendingMessage = false;
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  createNewConversation(): void {
    if (!this.conversationSubject.trim()) {
      alert('Veuillez entrer un sujet');
      return;
    }

    const customerId = localStorage.getItem('customerId') || 'guest_user';
    const conversation: Omit<Conversation, 'id' | 'messages' | 'createdAt' | 'updatedAt'> = {
      customerId,
      customerName: localStorage.getItem('customerName') || 'Client',
      subject: this.conversationSubject,
      status: 'open',
      unreadCount: 0
    };

    this.messagingService.createConversation(conversation).subscribe({
      next: (newConversation) => {
        this.conversations.unshift(newConversation);
        this.selectedConversation = newConversation;
        this.conversationSubject = '';
        this.showNewConversationForm = false;
        this.messages = [];
      },
      error: (err) => console.error('Error creating conversation:', err)
    });
  }

  closeConversation(): void {
    if (!this.selectedConversation || !confirm('Fermer cette conversation?')) {
      return;
    }

    this.messagingService.closeConversation(this.selectedConversation.id!).subscribe({
      next: (updated) => {
        this.selectedConversation!.status = 'closed';
      },
      error: (err) => console.error('Error closing conversation:', err)
    });
  }

  private startPolling(): void {
    // Poll for new messages every 5 seconds
    this.pollInterval = interval(5000).subscribe(() => {
      if (this.selectedConversation) {
        this.loadMessages(this.selectedConversation.id!);
      }
    });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const container = this.messagesContainer?.nativeElement;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }, 100);
  }
}
