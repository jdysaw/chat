import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";

const userRepository = AppDataSource.getRepository(User);
const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";

/**
 * 用户控制器
 * 处理用户注册、登录等逻辑
 */
export class UserController {
    /**
     * 用户注册
     * @param req 
     * @param res 
     */
    static async register(req: Request, res: Response) {
        const { username, email, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "用户名和密码是必填的" });
        }

        try {
            // 检查用户是否已存在
            const whereConditions: any[] = [{ username }];
            if (email) {
                whereConditions.push({ email });
            }

            const existingUser = await userRepository.findOne({
                where: whereConditions
            });

            if (existingUser) {
                return res.status(409).json({ message: "用户名或邮箱已存在" });
            }

            // 密码加密
            const hashedPassword = await bcrypt.hash(password, 10);

            const user = new User();
            user.username = username;
            if (email) user.email = email;
            user.password = hashedPassword;
            user.status = "online";

            await userRepository.save(user);

            return res.status(201).json({ message: "注册成功" });
        } catch (error) {
            console.error("Registration error:", error);
            return res.status(500).json({ message: "服务器内部错误" });
        }
    }

    /**
     * 用户登录
     * @param req 
     * @param res 
     */
    static async login(req: Request, res: Response) {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ message: "用户名和密码是必填的" });
        }

        try {
            const user = await userRepository.findOne({
                where: { username },
                select: ["id", "username", "email", "password", "avatar", "status"]
            });

            if (!user) {
                return res.status(401).json({ message: "用户名或密码错误" });
            }

            const isPasswordValid = await bcrypt.compare(password, user.password);

            if (!isPasswordValid) {
                return res.status(401).json({ message: "用户名或密码错误" });
            }

            // 生成 JWT
            const token = jwt.sign(
                { userId: user.id, username: user.username },
                JWT_SECRET,
                { expiresIn: "1h" }
            );

            return res.json({
                message: "登录成功",
                token,
                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    avatar: user.avatar,
                    status: user.status
                }
            });
        } catch (error) {
            console.error("Login error:", error);
            return res.status(500).json({ message: "服务器内部错误" });
        }
    }

    /**
     * 获取当前用户信息
     * @param req 
     * @param res 
     */
    static async getProfile(req: Request, res: Response) {
        // userId 由中间件设置
        const userId = (req as any).user.userId;

        try {
            const user = await userRepository.findOneBy({ id: userId });
            if (!user) {
                return res.status(404).json({ message: "用户不存在" });
            }
            return res.json(user);
        } catch (error) {
            return res.status(500).json({ message: "服务器错误" });
        }
    }

    /**
     * 搜索用户
     */
    static async search(req: Request, res: Response) {
        const { username } = req.query;

        if (!username) {
            return res.status(400).json({ message: "请输入用户名" });
        }

        try {
            const user = await userRepository.findOne({
                where: { username: username as string },
                select: ["id", "username", "email", "avatar", "status"]
            });

            if (!user) {
                return res.status(404).json({ message: "用户不存在" });
            }

            return res.json(user);
        } catch (error) {
            return res.status(500).json({ message: "服务器错误" });
        }
    }
}
