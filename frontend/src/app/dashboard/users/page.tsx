"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ShoppingCart, Wrench } from "lucide-react";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";
import Badge from "@/components/ui/Badge";
import type { User, UserListResponse, UserRole } from "@/lib/types";

const roleOptions: { value: UserRole; label: string; icon: React.ReactNode }[] = [
  { value: "buyer", label: "Buyer", icon: <ShoppingCart className="h-3.5 w-3.5" /> },
  { value: "solver", label: "Solver", icon: <Wrench className="h-3.5 w-3.5" /> },
  { value: "admin", label: "Admin", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
];

const roleBadgeVariant: Record<UserRole, "purple" | "info" | "success"> = {
  admin: "purple",
  buyer: "info",
  solver: "success",
};

export default function UsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [changingRole, setChangingRole] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await api.get<UserListResponse>("/users?limit=100");
      setUsers(data.users);
      setTotal(data.total);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setChangingRole(userId);
    try {
      await api.patch(`/users/${userId}/role`, { role: newRole });
      await fetchUsers();
    } catch {
      // ignore
    } finally {
      setChangingRole(null);
    }
  };

  if (user?.role !== "admin") return null;

  return (
    <div>
      <PageHeader
        title="User Management"
        description={`${total} total users`}
      />

      {loading ? (
        <Spinner />
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {users.map((u) => (
              <motion.div
                key={u.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <Card>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-600">
                        {u.full_name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{u.full_name}</p>
                        <p className="text-sm text-gray-500">{u.email}</p>
                      </div>
                      <Badge variant={roleBadgeVariant[u.role]}>
                        {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                      </Badge>
                    </div>

                    {u.id !== user.id && u.role !== "admin" && (
                      <div className="flex items-center gap-2">
                        {roleOptions
                          .filter((r) => r.value !== u.role)
                          .map((r) => (
                            <Button
                              key={r.value}
                              variant="secondary"
                              size="sm"
                              loading={changingRole === u.id}
                              onClick={() => handleRoleChange(u.id, r.value)}
                            >
                              {r.icon}
                              Make {r.label}
                            </Button>
                          ))}
                      </div>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
