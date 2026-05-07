import React, { useEffect, useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { apiClient } from "@/lib/apiClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import axios from "axios";

type DeveloperItem = {
  _id: string;
  name: string;
  username: string;
  createdAt?: string;
};

const AdminDevelopers: React.FC = () => {
  const [developers, setDevelopers] = useState<DeveloperItem[]>([]);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const load = async () => {
    const res = await apiClient.get("/admin/developers");
    setDevelopers(res.data?.data || []);
  };

  useEffect(() => {
    void load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/admin/developers", { name, username, password });
      setName("");
      setUsername("");
      setPassword("");
      await load();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to create developer");
      } else {
        setError(err instanceof Error ? err.message : "Failed to create developer");
      }
    }
  };

  const remove = async (item: DeveloperItem) => {
    const ok = window.confirm(`Delete developer "${item.name}" (@${item.username})?`);
    if (!ok) return;
    setError("");
    setDeletingId(item._id);
    try {
      await apiClient.delete(`/admin/developers/${item._id}`);
      await load();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to delete developer");
      } else {
        setError(err instanceof Error ? err.message : "Failed to delete developer");
      }
    } finally {
      setDeletingId("");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Developers</h1>
        <form onSubmit={create} className="grid md:grid-cols-4 gap-3 bg-white p-4 rounded border">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" required />
          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" required />
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
          <Button type="submit">Create Developer</Button>
        </form>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <div className="bg-white border rounded">
          {developers.map((item) => (
            <div key={item._id} className="px-4 py-3 border-b last:border-b-0 flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-gray-600">@{item.username}</p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-xs text-gray-500">{item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : ""}</p>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => void remove(item)}
                  disabled={deletingId === item._id}
                >
                  {deletingId === item._id ? "Deleting..." : "Delete"}
                </Button>
              </div>
            </div>
          ))}
          {developers.length === 0 ? <p className="p-4 text-sm text-gray-500">No developers found.</p> : null}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDevelopers;
