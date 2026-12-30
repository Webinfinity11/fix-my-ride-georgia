
import React, { useState, useRef, useLayoutEffect } from 'react';
import { useRoomMessages } from '@/hooks/useRoomMessages';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Send, Hash, User, Circle, Loader2 } from 'lucide-react';
import { roomTitle } from '@/lib/chatRoom';
import { useChat } from '@/context/ChatContext';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { ChatFileUpload } from './ChatFileUpload';
import { ChatMessage } from './ChatMessage';

export const ChatWindow = () => {
  const { activeRoom, setActiveRoom, onlineUsers } = useChat();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const { messages, sendMessage, loading, hasOlder, loadOlder, loadingOlder, failed,
    retry, disconnected, olderFailed } = useRoomMessages(activeRoom, user?.id);
  const viewport = useRef<HTMLDivElement>(null);
  const latest = messages[messages.length - 1]?.id;
  const follow = useRef(true);

  useLayoutEffect(() => {
    const node = viewport.current;
    if (node && follow.current) node.scrollTop = node.scrollHeight;
  }, [latest, loading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || sending) return;
    setSending(true);
    follow.current = true;
    try {
      if (await sendMessage(messageInput)) setMessageInput('');
    } finally {
      setSending(false);
    }
  };

  const handleFileUploaded = async (fileUrl: string, fileType: 'image' | 'video' | 'file', fileName: string) => {
    let content = '';
    if (fileType === 'image') {
      content = '📷 ფოტო გაიგზავნა';
    } else if (fileType === 'video') {
      content = '🎥 ვიდეო გაიგზავნა';
    } else {
      content = `📎 ${fileName}`;
    }
    
    return sendMessage(content, fileUrl, fileType, fileName);
  };

  const isOtherParticipantOnline = () => {
    if (activeRoom?.type === 'direct' && activeRoom.other_participant) {
      return onlineUsers.includes(activeRoom.other_participant.id);
    }
    return false;
  };

  if (!activeRoom) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-50">
        <div className="text-center px-4">
          <Hash className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-lg font-medium text-gray-900">აირჩიეთ ჩატი საუბრის დასაწყებად</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="border-b p-4 bg-white">
        <div className="flex items-center gap-3">
          {isMobile && (
            <Button variant="ghost" size="icon" aria-label="ჩატების სია" onClick={() => setActiveRoom(null)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          {activeRoom.type === 'channel' ? (
            <Hash className="h-5 w-5 text-gray-500" />
          ) : (
            <User className="h-5 w-5 text-gray-500" />
          )}
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-lg truncate">
              {roomTitle(activeRoom)}
            </h2>
            {activeRoom.description && (
              <p className="text-sm text-gray-500 truncate">{activeRoom.description}</p>
            )}
            {activeRoom.type === 'direct' && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Circle className={`h-2 w-2 ${isOtherParticipantOnline() ? 'fill-green-500 text-green-500' : 'fill-gray-300 text-gray-300'}`} />
                <span>{isOtherParticipantOnline() ? 'ონლაინ' : 'ოფლაინ'}</span>
              </div>
            )}
          </div>
          {activeRoom.type === 'channel' && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Circle className="h-3 w-3 fill-green-500 text-green-500" />
              <span className="hidden sm:inline">{onlineUsers.length} ონლაინ</span>
              <span className="sm:hidden">{onlineUsers.length}</span>
            </div>
          )}
        </div>
      </div>

      {/* Messages */}
      {(disconnected || (failed && !olderFailed)) && (
        <div role="alert" className="text-center text-sm bg-amber-50 p-2">
          {failed ? 'შეტყობინებები ვერ ჩაიტვირთა' : 'პირდაპირი კავშირი შეწყდა'}
          <Button variant="link" onClick={() => void retry()}>განახლება</Button>
        </div>
      )}
      <div ref={viewport} className="flex-1 min-h-0 overflow-y-auto p-4"
        onScroll={({ currentTarget: node }) => {
          follow.current = node.scrollHeight - node.scrollTop - node.clientHeight < 64;
        }}>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-sm text-gray-500">მესიჯების ჩატვირთვა...</span>
          </div>
        ) : (
          <div className="space-y-4">
            {hasOlder && (
              <div className="text-center [overflow-anchor:none]">
                <Button variant="outline" disabled={loadingOlder} onClick={() => void loadOlder()}>
                  {loadingOlder ? 'იტვირთება…' : olderFailed ? 'ხელახლა ცდა' : 'ძველი შეტყობინებები'}
                </Button>
              </div>
            )}
            {messages.length === 0 && !failed ? (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">ჯერ არ არის მესიჯები</p>
                <p className="text-gray-400 text-xs mt-1">დაიწყეთ საუბარი!</p>
              </div>
            ) : (
              messages.map((message) => (
                <ChatMessage
                  key={message.id}
                  message={message}
                  currentUserId={user?.id}
                  isOnline={onlineUsers.includes(message.sender_id)}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Message Input - Only show for authenticated users */}
      {user ? (
        <form onSubmit={handleSendMessage} className="p-4 border-t bg-white">
          <div className="flex gap-2">
            <ChatFileUpload onFileUploaded={handleFileUploaded} />
            <Input
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder="მესიჯის დაწერა..."
              className="flex-1"
              maxLength={1000}
              disabled={sending}
            />
            <Button type="submit" aria-label="გაგზავნა" size="icon" disabled={!messageInput.trim() || sending}>
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
        </form>
      ) : (
        <div className="p-4 border-t bg-gray-50 text-center">
          <p className="text-sm text-gray-600">
            მესიჯის გაგზავნისთვის საჭიროა ავტორიზაცია
          </p>
        </div>
      )}
    </div>
  );
};
