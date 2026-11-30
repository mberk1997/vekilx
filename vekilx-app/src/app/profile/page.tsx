
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const avatars = [
  ...Array.from({ length: 10 }, (_, i) => `/avatars/man_${String(i + 1).padStart(2, "0")}.jpg`),
  ...Array.from({ length: 10 }, (_, i) => `/avatars/woman_${String(i + 1).padStart(2, "0")}.jpg`),
];

export default function ProfilePage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [userId, setUserId] = useState<string | null>(null);
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      setUserId(authData.user.id);

      const { data, error } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (error) {
        setMessage("Profil bilgisi yüklenemedi: " + error.message);
      } else if (data?.avatar_url) {
        setSelectedAvatar(data.avatar_url);
      }

      setLoading(false);
    }

    loadProfile();
  }, [router, supabase]);

  async function saveAvatar() {
    if (!userId || !selectedAvatar) {
      setMessage("Önce bir avatar seçmelisin.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("profiles")
      .update({ avatar_url: selectedAvatar })
      .eq("id", userId);

    if (error) {
      setMessage("Avatar kaydedilemedi: " + error.message);
    } else {
      setMessage("Avatarın başarıyla güncellendi!");
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] text-[#D3B879]">
        Profilin yükleniyor...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#101820] px-5 py-10 text-[#F0EDE5]">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => router.push("/")}
          className="mb-8 text-sm font-semibold text-[#D3B879] hover:text-[#F0EDE5]"
        >
          ← Ana sayfaya dön
        </button>

        <section className="rounded-3xl border border-[#B99A58]/25 bg-[#17231F] p-6 sm:p-9">
          <p className="text-xs font-bold tracking-[0.25em] text-[#D3B879]">
            VATANDAŞ PROFİLİ
          </p>

          <h1 className="mt-4 text-3xl font-black">
            Profil avatarını değiştir
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#A8ADA8]">
            İstediğin karakteri seçebilirsin. Avatarını dilediğin zaman
            yeniden değiştirebilirsin.
          </p>

          <div className="mt-8 flex flex-col items-center">
            <div className="h-32 w-32 overflow-hidden rounded-full border-4 border-[#B99A58] bg-[#142B24]">
              {selectedAvatar ? (
                <img
                  src={selectedAvatar}
                  alt="Seçili profil avatarı"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-4xl font-black text-[#D3B879]">
                  V
                </div>
              )}
            </div>

            <p className="mt-3 text-sm font-semibold text-[#D3B879]">
              Seçili avatarın
            </p>
          </div>

          <h2 className="mb-4 mt-9 text-sm font-bold">
            Avatar koleksiyonu
          </h2>

          <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
            {avatars.map((avatar) => {
              const isSelected = selectedAvatar === avatar;

              return (
                <button
                  key={avatar}
                  type="button"
                  onClick={() => {
                    setSelectedAvatar(avatar);
                    setMessage("");
                  }}
                  aria-label={`Avatar seç: ${avatar.split("/").pop()}`}
                  aria-pressed={isSelected}
                  className={`relative aspect-square overflow-hidden rounded-2xl border-2 transition ${
                    isSelected
                      ? "border-[#D3B879] ring-2 ring-[#B99A58]/40"
                      : "border-white/10 hover:border-[#B99A58]/60"
                  }`}
                >
                  <img
                    src={avatar}
                    alt="Avatar seçeneği"
                    className="h-full w-full object-cover"
                  />

                  {isSelected && (
                    <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#D3B879] text-sm font-black text-[#142B24]">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {message && (
            <p className="mt-6 rounded-xl border border-[#B99A58]/25 bg-[#142B24] p-4 text-sm leading-6 text-[#D3B879]">
              {message}
            </p>
          )}

          <button
            onClick={saveAvatar}
            disabled={saving || !selectedAvatar}
            className="mt-7 w-full rounded-xl bg-[#B99A58] py-4 text-sm font-bold text-[#142B24] transition hover:bg-[#D3B879] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Kaydediliyor..." : "Avatarımı Kaydet"}
          </button>
        </section>
      </div>
    </main>
  );
}
