import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import Chat from '../components/Chat';

const Home: React.FC = () => {
    const [user, setUser] = useState<any>(null);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const response = await client.get('/users/profile');
                setUser(response.data);
            } catch (error) {
                console.error("Failed to fetch profile", error);
                navigate('/login');
            }
        };

        fetchProfile();
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const handleAcceptFriend = async () => {
        // 简单的演示：获取待处理请求并接受第一个
        try {
            const res = await client.get('/friends/requests');
            if (res.data.length > 0) {
                await client.post('/friends/accept', { requestId: res.data[0].id });
                alert(`已接受 ${res.data[0].requester.username} 的好友请求`);
                window.location.reload(); // 简单刷新
            } else {
                alert('没有待处理的好友请求');
            }
        } catch (error) {
            alert('操作失败');
        }
    };

    if (!user) return <div>Loading...</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                    <h1>欢迎, {user.username}!</h1>
                    <span>状态: {user.status}</span>
                </div>
                <div>
                    <button onClick={handleAcceptFriend} style={{ marginRight: '10px', padding: '5px 10px' }}>查看/接受好友请求</button>
                    <button onClick={handleLogout} style={{ padding: '5px 10px', backgroundColor: '#dc3545', color: 'white', border: 'none' }}>退出登录</button>
                </div>
            </div>

            <Chat currentUser={user} />
        </div>
    );
};

export default Home;
