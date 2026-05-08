import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ChatService } from '../../../services/chat.service';
import { WebSocketService } from '../../../services/websocket.service';
import { AuthService } from '../../../services/auth.service';
import { NgFor, NgIf, DatePipe, CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat-admin',
  standalone: true,
  imports: [NgIf, NgFor, FormsModule, CommonModule, DatePipe],
  templateUrl: './chat-admin.component.html',
  styleUrls: ['./chat-admin.component.css']
})
export class ChatAdminComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  conversations: any[] = [];
  selectedConversation: any = null;
  messages: any[] = [];
  newMessage = '';
  isLoading = false;
  currentUser: any;
  isTyping = false;
  typingTimeout: any;
  unreadCount = 0;

  constructor(
    private chatService: ChatService,
    public wsService: WebSocketService,
    private authService: AuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getUser();
    this.loadConversations();
    this.setupSocketListeners();
    this.checkUnreadCount();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private loadConversations() {
    this.chatService.getConversations().subscribe((conversations: any) => {
      this.conversations = conversations;

      const id = this.route.snapshot.params['id'];
      if (id) {
        this.selectConversation(id);
      }
    });
  }

  selectConversation(conversationId: number) {
    this.selectedConversation = this.conversations.find((c: any) => c.id === conversationId);

    if (this.selectedConversation) {
      this.isLoading = true;
      this.chatService.getMessages(conversationId).subscribe((messages: any) => {
        this.messages = messages;
        this.isLoading = false;
        this.connectSocket();
        this.assignAdminToConversation();
      });
    }
  }

  private connectSocket() {
    if (this.selectedConversation && this.currentUser) {
      this.wsService.connect(this.currentUser.id, 'admin');
      this.wsService.emit('join-conversation', this.selectedConversation.id);
    }
  }

  private assignAdminToConversation() {
    if (!this.selectedConversation.adminId) {
      this.wsService.emit('assign-admin', {
        conversationId: this.selectedConversation.id
      });
    }
  }

  private setupSocketListeners() {
    (this.wsService.listen('load-messages') as any).subscribe((data: any[]) => {
      this.messages = data;
    });

    this.wsService.listen('receive-message').subscribe((msg: any) => {
      this.messages.push(msg);
      this.scrollToBottom();
    });

    this.wsService.listen('new-message-notification').subscribe(() => {
      this.loadConversations();
      this.checkUnreadCount();
    });

    this.wsService.listen('user-typing').subscribe((data: any) => {
      if (data.userRole === 'client') {
        this.isTyping = true;
      }
    });

    this.wsService.listen('user-stopped-typing').subscribe(() => {
      this.isTyping = false;
    });

    this.wsService.listen('error').subscribe((error: any) => {
      console.error('Socket error:', error);
    });
  }

  private checkUnreadCount() {
    this.chatService.getUnreadCount().subscribe((data: any) => {
      this.unreadCount = data.count;
    });
  }

  sendMessage() {
    if (!this.newMessage.trim() || !this.selectedConversation) return;

    this.wsService.emit('send-message', {
      conversationId: this.selectedConversation.id,
      message: this.newMessage
    });

    this.newMessage = '';
    this.wsService.emit('stop-typing', {
      conversationId: this.selectedConversation.id
    });
  }

  onMessageInput() {
    if (!this.selectedConversation) return;

    clearTimeout(this.typingTimeout);
    this.wsService.emit('typing', { conversationId: this.selectedConversation.id });

    this.typingTimeout = setTimeout(() => {
      this.wsService.emit('stop-typing', {
        conversationId: this.selectedConversation.id
      });
    }, 3000);
  }

  closeConversation() {
    if (!this.selectedConversation) return;

    this.chatService.closeConversation(this.selectedConversation.id).subscribe(() => {
      this.loadConversations();
      this.selectedConversation = null;
      this.messages = [];
    });
  }

  private scrollToBottom() {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch {
      // ignore
    }
  }

  trackByConversationId(index: number, conv: any) {
    return conv.id;
  }

  trackByMessageId(index: number, msg: any) {
    return msg.id;
  }
}

