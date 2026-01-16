import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Friend, FriendStatus } from "../entity/Friend";
import { User } from "../entity/User";

const friendRepository = AppDataSource.getRepository(Friend);
const userRepository = AppDataSource.getRepository(User);

export class FriendController {
    /**
     * 发送好友请求
     */
    static async sendRequest(req: Request, res: Response) {
        const userId = (req as any).user.userId;
        const { targetUsername } = req.body;

        try {
            const recipient = await userRepository.findOneBy({ username: targetUsername });
            if (!recipient) {
                return res.status(404).json({ message: "用户不存在" });
            }

            if (recipient.id === userId) {
                return res.status(400).json({ message: "不能添加自己为好友" });
            }

            const requester = await userRepository.findOneBy({ id: userId });
            if (!requester) return res.status(404).json({ message: "用户不存在" });

            // 检查是否已经是好友或已发送请求
            const existingFriendship = await friendRepository.findOne({
                where: [
                    { requester: { id: userId }, recipient: { id: recipient.id } },
                    { requester: { id: recipient.id }, recipient: { id: userId } }
                ]
            });

            if (existingFriendship) {
                if (existingFriendship.status === FriendStatus.ACCEPTED) {
                    return res.status(400).json({ message: "已经是好友了" });
                }
                return res.status(400).json({ message: "请求已发送或待处理" });
            }

            const friend = new Friend();
            friend.requester = requester;
            friend.recipient = recipient;
            friend.status = FriendStatus.PENDING;

            await friendRepository.save(friend);

            return res.json({ message: "好友请求已发送" });
        } catch (error) {
            console.error(error);
            return res.status(500).json({ message: "服务器错误" });
        }
    }

    /**
     * 接受好友请求
     */
    static async acceptRequest(req: Request, res: Response) {
        const userId = (req as any).user.userId;
        const { requestId } = req.body;

        try {
            const friendship = await friendRepository.findOne({
                where: { id: requestId },
                relations: ["recipient", "requester"]
            });

            if (!friendship) {
                return res.status(404).json({ message: "请求不存在" });
            }

            if (friendship.recipient.id !== userId) {
                return res.status(403).json({ message: "无权处理此请求" });
            }

            friendship.status = FriendStatus.ACCEPTED;
            await friendRepository.save(friendship);

            return res.json({ message: "已添加好友" });
        } catch (error) {
            return res.status(500).json({ message: "服务器错误" });
        }
    }

    /**
     * 获取好友列表
     */
    static async listFriends(req: Request, res: Response) {
        const userId = (req as any).user.userId;

        try {
            const friendships = await friendRepository.find({
                where: [
                    { requester: { id: userId }, status: FriendStatus.ACCEPTED },
                    { recipient: { id: userId }, status: FriendStatus.ACCEPTED }
                ],
                relations: ["requester", "recipient"]
            });

            const friends = friendships.map(f => {
                if (f.requester.id === userId) return f.recipient;
                return f.requester;
            });

            return res.json(friends);
        } catch (error) {
            return res.status(500).json({ message: "服务器错误" });
        }
    }

    /**
     * 获取待处理的请求
     */
    static async listRequests(req: Request, res: Response) {
        const userId = (req as any).user.userId;

        try {
            const requests = await friendRepository.find({
                where: { recipient: { id: userId }, status: FriendStatus.PENDING },
                relations: ["requester"]
            });

            return res.json(requests);
        } catch (error) {
            return res.status(500).json({ message: "服务器错误" });
        }
    }
}
