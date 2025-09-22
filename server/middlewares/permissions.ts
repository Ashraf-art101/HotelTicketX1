import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';

export function checkPermission(permissionName: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const hasPermission = await storage.hasPermission(req.user.id, permissionName);
      
      if (!hasPermission) {
        return res.status(403).json({ error: "Insufficient permissions" });
      }

      next();
    } catch (error) {
      console.error("Permission check error:", error);
      res.status(500).json({ error: "Permission check failed" });
    }
  };
}

export function requireRole(roleName: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.isAuthenticated() || !req.user) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user?.roleId) {
        return res.status(403).json({ error: "No role assigned" });
      }

      const role = await storage.getRole(user.roleId);
      if (!role || role.name !== roleName) {
        return res.status(403).json({ error: "Insufficient role permissions" });
      }

      next();
    } catch (error) {
      console.error("Role check error:", error);
      res.status(500).json({ error: "Role check failed" });
    }
  };
}
