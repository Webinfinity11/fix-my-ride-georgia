import { openDirectChat } from "@/lib/directChat";

import React from 'react';
import { Button } from '@/components/ui/button';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface SendMessageButtonProps {
  mechanicId: string;
  mechanicName?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "sm" | "default" | "lg";
  className?: string;
}

export const SendMessageButton: React.FC<SendMessageButtonProps> = ({ 
  mechanicId, 
  variant = "default",
  size = "default",
  className = ""
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleSendMessage = async () => {
    if (!user) {
      toast.error("ჩატისთვის საჭიროა ავტორიზაცია");
      navigate("/login");
      return;
    }
    const recipient = mechanicId;
    if (!recipient) return;
    if (user.id === recipient) {
      toast.error("საკუთარ თავთან მიწერა შეუძლებელია");
      return;
    }
    try {
      const roomId = await openDirectChat(user.id, recipient);
      navigate(`/chat?room=${roomId}`);
    } catch {
      toast.error("ჩატის გახსნა ვერ მოხერხდა. სცადეთ ხელახლა");
    }
  };

  return (
    <Button 
      onClick={handleSendMessage}
      variant={variant}
      size={size}
      className={`flex items-center gap-2 ${className}`}
    >
      <MessageCircle className="h-4 w-4" />
      <span>მიწერა</span>
    </Button>
  );
};
