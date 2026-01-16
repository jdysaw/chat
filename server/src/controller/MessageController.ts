import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { Message } from "../entity/Message";
import { User } from "../entity/User";

const messageRepository = AppDataSource.getRepository(Message);

export class MessageController {
  static async getHistory(req: Request, res: Response) {
    const userId = (req as any).user.userId;
    const friendId = parseInt(req.params.friendId as string);

    if (!friendId) {
      return res.status(400).json({ message: "Invalid friend ID" });
    }

    try {
      const messages = await messageRepository.find({
        where: [
          { sender: { id: userId }, receiver: { id: friendId } },
          { sender: { id: friendId }, receiver: { id: userId } }
        ],
        order: { createdAt: "ASC" },
        relations: ["sender", "receiver"]
      });

      // Map to simpler structure if needed, or return as is
      const formattedMessages = messages.map(msg => ({
        id: msg.id,
        senderId: msg.sender.id,
        receiverId: msg.receiver.id,
        content: msg.content,
        timestamp: msg.createdAt.getTime()
      }));

      return res.json(formattedMessages);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Server error" });
    }
  }
}
