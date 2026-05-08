import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { ChatClientComponent } from './chat-client/chat-client.component';
import { ChatAdminComponent } from './chat-admin/chat-admin.component';

@NgModule({
  imports: [CommonModule, ChatClientComponent, ChatAdminComponent],
  exports: [ChatClientComponent, ChatAdminComponent]
})
export class ChatModule {}

