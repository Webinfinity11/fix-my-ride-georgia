import { Helmet } from 'react-helmet-async';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { ChatWindow } from '@/components/chat/ChatWindow';
import { ChatProvider, useChat } from '@/context/ChatContext';
import Layout from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';

const ChatContent = () => {
  const { activeRoom } = useChat();
  const mobile = useIsMobile();
  return (
    <div className="h-[calc(100dvh-170px)] md:h-[calc(100dvh-116px)] flex bg-gray-50">
      {(!mobile || !activeRoom) && (
        <div className="w-full md:w-80 border-r border-gray-200 bg-white shadow-sm">
          <ChatSidebar />
        </div>
      )}
      {(!mobile || activeRoom) && (
        <div className="flex-1 min-w-0 bg-white">
          <ChatWindow key={activeRoom?.id} />
        </div>
      )}
    </div>
  );
};

export default function Chat() {
  const { user, initialized, session } = useAuth();
  return (
    <Layout hideListingButton>
      <Helmet>
        <title>შეტყობინებები | FixUp</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {initialized && (!session || user) && (
        <ChatProvider key={user?.id ?? 'guest'}>
          <ChatContent />
        </ChatProvider>
      )}
    </Layout>
  );
}
