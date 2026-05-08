import { Component, OnInit, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../../services/chat.service';
import { WebSocketService } from '../../../services/websocket.service';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-chat-client',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  templateUrl: './chat-client.component.html',
  styleUrls: ['./chat-client.component.css']
})
export class ChatClientComponent implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  conversationId: number | null = null;
  messages: any[] = [];
  newMessage = '';
  isLoading = false;
  currentUser: any;
  isTyping = false;
  typingTimeout: any;

  constructor(
    private chatService: ChatService,
    public wsService: WebSocketService,
    private authService: AuthService,
    private route: ActivatedRoute
  ) {}

  ngOnInit() {
    this.currentUser = this.authService.getUser();
    this.initializeChat();
    this.setupSocketListeners();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private initializeChat() {
    this.route.params.subscribe((params) => {
      if (params['id']) {
        this.conversationId = params['id'];
        this.loadMessages();
      } else {
        this.createConversation();
      }
    });
  }

  private createConversation() {
    const email = this.currentUser?.email || '';
    this.chatService.createConversation(email).subscribe((conversation: any) => {
      this.conversationId = conversation.id;
      this.connectSocket();
    });
  }

  private loadMessages() {
    if (!this.conversationId) return;

    this.isLoading = true;
    this.chatService.getMessages(this.conversationId).subscribe((messages: any) => {
      this.messages = messages;
      this.isLoading = false;
      this.connectSocket();
    });
  }

  private connectSocket() {
    if (this.conversationId && this.currentUser) {
      this.wsService.connect(this.currentUser.id, 'client');
      this.wsService.emit('join-conversation', this.conversationId);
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

    this.wsService.listen('user-typing').subscribe((data: any) => {
      if (data.userRole === 'admin') {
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

  sendMessage() {
    if (!this.newMessage.trim() || !this.conversationId) return;

    this.wsService.emit('send-message', {
      conversationId: this.conversationId,
      message: this.newMessage
    });

    this.newMessage = '';
    this.wsService.emit('stop-typing', { conversationId: this.conversationId });
  }

  onMessageInput() {
    if (!this.conversationId) return;

    clearTimeout(this.typingTimeout);
    this.wsService.emit('typing', { conversationId: this.conversationId });

    this.typingTimeout = setTimeout(() => {
      this.wsService.emit('stop-typing', { conversationId: this.conversationId });
    }, 3000);
  }

  private scrollToBottom() {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch {
      // ignore
    }
  }

  trackByMessageId(index: number, msg: any) {
    return msg.id;
  }
}

