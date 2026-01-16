import "reflect-metadata";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { AppDataSource } from "./data-source";
import userRoutes from "./routes/userRoutes";
import friendRoutes from "./routes/friendRoutes";
import messageRoutes from "./routes/messageRoutes";
import { Message } from "./entity/Message";
import { User } from "./entity/User";

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.use("/api/users", userRoutes);
app.use("/api/friends", friendRoutes);
app.use("/api/messages", messageRoutes);

// 创建 HTTP 服务器
const httpServer = createServer(app);

// 初始化 Socket.io
const io = new Server(httpServer, {
    cors: {
        origin: "*", // 允许所有跨域，生产环境需限制
        methods: ["GET", "POST"]
    }
});

// 存储 userId -> socketId 的映射，用于实现单点登录和状态推送
const onlineUsers = new Map<number, string>();

// Socket.io 事件处理
io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("join", async (userId) => {
        // 强制单点登录：如果该用户已在其他地方登录，断开旧连接
        const previousSocketId = onlineUsers.get(userId);
        if (previousSocketId && previousSocketId !== socket.id) {
            io.to(previousSocketId).emit("forceDisconnect", "您已在其他设备登录");
            io.sockets.sockets.get(previousSocketId)?.disconnect(true);
        }

        // 更新在线状态
        onlineUsers.set(userId, socket.id);
        socket.join(userId.toString());
        console.log(`User ${userId} joined their room`);

        // 更新数据库状态为 online
        const userRepo = AppDataSource.getRepository(User);
        await userRepo.update(userId, { status: "online" });

        // 广播状态更新给所有好友（这里简化为广播给所有人，实际应查询好友列表）
        socket.broadcast.emit("userStatusUpdate", { userId, status: "online" });
    });

    socket.on("sendMessage", async (messageData) => {
        // messageData: { senderId, receiverId, content }
        console.log("Message received:", messageData);

        try {
            // 持久化存储
            const messageRepo = AppDataSource.getRepository(Message);
            const userRepo = AppDataSource.getRepository(User);

            const sender = await userRepo.findOneBy({ id: messageData.senderId });
            const receiver = await userRepo.findOneBy({ id: messageData.receiverId });

            if (sender && receiver) {
                const newMessage = new Message();
                newMessage.sender = sender;
                newMessage.receiver = receiver;
                newMessage.content = messageData.content;

                const savedMessage = await messageRepo.save(newMessage);

                // 添加 timestamp
                const fullMessage = {
                    ...messageData,
                    id: savedMessage.id,
                    timestamp: savedMessage.createdAt.getTime()
                };

                // 发送给接收者
                io.to(messageData.receiverId.toString()).emit("receiveMessage", fullMessage);
                // 也可以发送回发送者确认（或者前端自己处理）
            }
        } catch (error) {
            console.error("Error saving message:", error);
        }
    });

    socket.on("disconnect", async () => {
        console.log("User disconnected:", socket.id);

        // 查找并移除离线用户
        let disconnectedUserId: number | undefined;
        for (const [userId, socketId] of onlineUsers.entries()) {
            if (socketId === socket.id) {
                disconnectedUserId = userId;
                onlineUsers.delete(userId);
                break;
            }
        }

        if (disconnectedUserId) {
            // 更新数据库状态为 offline
            const userRepo = AppDataSource.getRepository(User);
            await userRepo.update(disconnectedUserId, { status: "offline" });

            // 广播离线状态
            socket.broadcast.emit("userStatusUpdate", { userId: disconnectedUserId, status: "offline" });
        }
    });
});

// 启动数据库并运行服务器
AppDataSource.initialize()
    .then(() => {
        console.log("Database connected!");
        httpServer.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => console.log("Database connection error:", error));
