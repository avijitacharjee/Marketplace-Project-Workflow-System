"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Save, CheckCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [skills, setSkills] = useState(user?.skills || "");
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolio_url || "");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    try {
      await api.patch("/users/me/profile", {
        full_name: fullName,
        bio: bio || null,
        skills: skills || null,
        portfolio_url: portfolioUrl || null,
      });
      await refreshUser();
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="My Profile"
        description="Manage your solver profile visible to buyers"
      />

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            id="fullName"
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <div className="space-y-1">
            <label htmlFor="bio" className="block text-sm font-medium text-gray-700">
              Bio
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              placeholder="Tell buyers about yourself..."
            />
          </div>
          <Input
            id="skills"
            label="Skills"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="React, Python, Node.js, ..."
          />
          <Input
            id="portfolioUrl"
            label="Portfolio URL"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            placeholder="https://your-portfolio.com"
          />

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" loading={loading}>
              <Save className="h-4 w-4" />
              Save Profile
            </Button>
            {saved && (
              <motion.span
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-1 text-sm text-success"
              >
                <CheckCircle className="h-4 w-4" />
                Saved
              </motion.span>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
