import React, { useEffect, useState, useRef } from 'react';
import io, { Socket } from 'socket.io-client';
import client from '../api/client';

interface User {
  id: number;
  username: string;
  avatar?: string;
  status: string;
}

interface Message {
  senderId: number;
  receiverId: number;
  content: string;
  timestamp: number;
}

interface ChatProps {
  currentUser: User;
}

const Chat: React.FC<ChatProps> = ({ currentUser }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [friends, setFriends] = useState<User[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');

  // 搜索相关状态
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<User | null>(null);
  const [searchError, setSearchError] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ... (Socket logic remains same)
  useEffect(() => {
    const newSocket = io('https://d79c6d70d35b51bc-120-32-148-241.serveousercontent.com');
    setSocket(newSocket);

    newSocket.emit('join', currentUser.id);

    newSocket.on('receiveMessage', (message: Message) => {
      setMessages((prev) => [...prev, message]);
    });

    newSocket.on('forceDisconnect', (reason: string) => {
      alert(reason);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    });

    newSocket.on('userStatusUpdate', ({ userId, status }: { userId: number, status: string }) => {
      setFriends(prev => prev.map(f =>
        f.id === userId ? { ...f, status } : f
      ));
    });

    loadFriends();

    return () => {
      newSocket.disconnect();
    };
  }, [currentUser]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedFriend]);

  useEffect(() => {
    if (selectedFriend) {
      loadMessages(selectedFriend.id);
    }
  }, [selectedFriend]);

  const loadMessages = async (friendId: number) => {
    try {
      const res = await client.get(`/messages/history/${friendId}`);
      setMessages(res.data);
    } catch (error) {
      console.error("Failed to load messages", error);
    }
  };

  const loadFriends = async () => {
    try {
      const res = await client.get('/friends/list');
      setFriends(res.data);
    } catch (error) {
      console.error("Failed to load friends", error);
    }
  };

  const handleSearchUser = async () => {
    if (!searchQuery.trim()) return;
    setSearchError('');
    setSearchResult(null);
    try {
      const res = await client.get(`/users/search?username=${searchQuery}`);
      setSearchResult(res.data);
    } catch (error: any) {
      setSearchError(error.response?.data?.message || '搜索失败');
    }
  };

  const handleAddFriend = async () => {
    if (!searchResult) return;
    try {
      await client.post('/friends/request', { targetUsername: searchResult.username });
      alert('好友请求已发送');
      setShowSearchModal(false);
      setSearchResult(null);
      setSearchQuery('');
    } catch (error: any) {
      alert(error.response?.data?.message || '添加失败');
    }
  };

  const handleSendMessage = () => {
    if (!socket || !selectedFriend || !inputMessage.trim()) return;

    const message: Message = {
      senderId: currentUser.id,
      receiverId: selectedFriend.id,
      content: inputMessage,
      timestamp: Date.now()
    };

    socket.emit('sendMessage', message);
    setMessages((prev) => [...prev, message]);
    setInputMessage('');
  };

  const currentMessages = messages.filter(
    m => (m.senderId === currentUser.id && m.receiverId === selectedFriend?.id) ||
      (m.senderId === selectedFriend?.id && m.receiverId === currentUser.id)
  );

  return (
    <div style={{ display: 'flex', height: '600px', border: '1px solid #ddd', borderRadius: '8px', backgroundColor: 'white', overflow: 'hidden' }}>
      {/* 左侧好友列表 */}
      <div style={{ width: '280px', borderRight: '1px solid #ddd', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '15px', borderBottom: '1px solid #eee', background: '#f8f9fa' }}>
          <button
            onClick={() => setShowSearchModal(true)}
            style={{ width: '100%', padding: '8px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}
          >
            + 添加好友
          </button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {friends.map(friend => (
            <div
              key={friend.id}
              onClick={() => setSelectedFriend(friend)}
              style={{
                padding: '15px',
                cursor: 'pointer',
                borderBottom: '1px solid #f0f0f0',
                background: selectedFriend?.id === friend.id ? '#e9ecef' : 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}
            >
              <span style={{ fontWeight: 500 }}>{friend.username}</span>
              <span style={{
                fontSize: '12px',
                color: friend.status === 'online' ? '#28a745' : '#ccc'
              }}>
                ● {friend.status === 'online' ? '在线' : '离线'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 右侧聊天区域 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedFriend ? (
          <>
            <div style={{ padding: '15px', borderBottom: '1px solid #ddd', background: '#f8f9fa', fontWeight: 'bold' }}>
              {selectedFriend.username}
            </div>
            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', background: '#fff' }}>
              {currentMessages.map((msg, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: msg.senderId === currentUser.id ? 'flex-end' : 'flex-start',
                    marginBottom: '15px'
                  }}
                >
                  <div style={{
                    padding: '10px 15px',
                    borderRadius: '12px',
                    maxWidth: '70%',
                    background: msg.senderId === currentUser.id ? '#007bff' : '#f1f0f0',
                    color: msg.senderId === currentUser.id ? 'white' : '#333',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
                  }}>
                    {msg.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            <div style={{ padding: '15px', borderTop: '1px solid #ddd', display: 'flex' }}>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="输入消息..."
                style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ddd', marginRight: '10px' }}
              />
              <button
                onClick={handleSendMessage}
                style={{ padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}
              >
                发送
              </button>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', flexDirection: 'column' }}>
            <div style={{ fontSize: '48px', marginBottom: '10px' }}>👋</div>
            <p>选择一个好友开始聊天</p>
          </div>
        )}
      </div>

      {/* 搜索好友弹窗 */}
      {showSearchModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{ background: 'white', padding: '25px', borderRadius: '8px', width: '400px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
            <h3 style={{ marginTop: 0 }}>添加好友</h3>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="输入用户名搜索"
                style={{ flex: 1, padding: '8px' }}
              />
              <button onClick={handleSearchUser} style={{ padding: '8px 15px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '4px' }}>搜索</button>
            </div>

            {searchError && <p style={{ color: 'red' }}>{searchError}</p>}

            {searchResult && (
              <div style={{ border: '1px solid #eee', padding: '15px', borderRadius: '4px', marginTop: '10px', background: '#f8f9fa' }}>
                <p><strong>用户名:</strong> {searchResult.username}</p>
                <p><strong>状态:</strong> {searchResult.status}</p>
                <button
                  onClick={handleAddFriend}
                  style={{ width: '100%', padding: '8px', marginTop: '10px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}
                >
                  发送好友请求
                </button>
              </div>
            )}

            <button
              onClick={() => { setShowSearchModal(false); setSearchResult(null); setSearchQuery(''); }}
              style={{ marginTop: '20px', width: '100%', padding: '8px', background: 'transparent', border: '1px solid #ccc', borderRadius: '4px' }}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Chat;
