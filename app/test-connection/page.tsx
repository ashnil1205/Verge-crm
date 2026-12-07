
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function TestConnection() {
  const [status, setStatus] = useState("Checking connection...");

  useEffect(() => {
    async function checkConnection() {
      const { error } = await supabase.auth.getSession();

      if (error) {
        setStatus("Connection failed: " + error.message);
      } else {
        setStatus("Supabase connected successfully!");
      }
    }

    checkConnection();
  }, []);

  return (
    <main className="min-h-screen bg-[#080808] text-white flex items-center justify-center">
      <div className="rounded-2xl border border-[#333] bg-[#141414] p-10 text-center">
        <h1 className="text-2xl font-bold">
          VERGE<span className="text-[#D8FF43]">.</span>
        </h1>

        <p className="mt-6 text-[#D8FF43]">
          {status}
        </p>
      </div>
    </main>
  );
}
