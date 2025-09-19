"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (username === "admin" && password === "123456") {
      localStorage.setItem("auth", "1");
      router.replace("/");
    } else {
      setError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-gray-900 to-black">
      <div className="bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="bg-blue-600 w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center">
            <span className="text-white text-2xl">🚗</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">ระบบติดตามยานพาหนะ</h1>
          <p className="text-gray-300">Vehicle Tracking System</p>
        </div>

        <form className="space-y-6" onSubmit={onSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">ชื่อผู้ใช้ / Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 border border-gray-600 bg-gray-700 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-400"
              placeholder="กรอกชื่อผู้ใช้"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">รหัสผ่าน / Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 border border-gray-600 bg-gray-700 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 placeholder-gray-400"
              placeholder="กรอกรหัสผ่าน"
              required
            />
          </div>
          {error && <p className="text-red-400 text-sm bg-red-900/20 border border-red-700 rounded p-2">{error}</p>}
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors">
            เข้าสู่ระบบ / Login
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-400">
          <p>Demo: ใช้ username: <span className="text-blue-400 font-mono">admin</span>, password: <span className="text-blue-400 font-mono">123456</span></p>
        </div>
      </div>
    </div>
  );
}


