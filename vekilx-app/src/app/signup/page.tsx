"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const avatars = [
  ...Array.from({ length: 10 }, (_, i) => `/avatars/man_${String(i + 1).padStart(2, "0")}.jpg`),
  ...Array.from({ length: 10 }, (_, i) => `/avatars/woman_${String(i + 1).padStart(2, "0")}.jpg`),
];

export default function SignupPage() {
  const router = useRouter();

  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    const cleanNickname = nickname.trim();

    if (cleanNickname.length < 3 || cleanNickname.length > 20) {
      setMessage("Kullanıcı adın 3-20 karakter arasında olmalı.");
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanNickname)) {
      setMessage("Kullanıcı adında sadece harf, rakam ve _ kullanabilirsin.");
      return;
    }

    if (!selectedAvatar) {
      setMessage("Lütfen bir profil avatarı seç.");
      return;
    }

    if (password.length < 8) {
      setMessage("Şifren en az 8 karakter olmalı.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Şifreler birbiriyle eşleşmiyor.");
      return;
    }

    setLoading(true);

    const supabase = createClient();

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nickname: cleanNickname,
          avatar_url: selectedAvatar,
        },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });

    if (error) {
      setMessage("Kayıt başarısız: " + error.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/");
      router.refresh();
      return;
    }

    setMessage(
      "Hesabın oluşturuldu! E-posta adresine gelen doğrulama bağlantısına tıkla."
    );

    setLoading(false);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-[#101820] px-3 py-6 text-[#F0EDE5] sm:px-5 sm:py-10">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#1D3B30]/50 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#B99A58]/10 blur-[120px]" />

      <div className="relative w-full max-w-2xl">
        <a href="/" className="mb-6 flex items-center justify-center gap-3 sm:mb-8">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D3B879]/50 bg-[#142B24] text-2xl font-black text-[#D3B879] sm:h-12 sm:w-12">
            V
          </span>
          <span className="text-2xl font-black tracking-[0.14em] sm:text-3xl sm:tracking-[0.18em]">
            VEKİLX
          </span>
        </a>

        <form
          onSubmit={handleSignup}
          className="rounded-2xl border border-[#B99A58]/25 bg-[#17231F]/95 p-4 shadow-2xl shadow-black/30 sm:rounded-3xl sm:p-9"
        >
          <p className="text-[11px] font-bold tracking-[0.22em] text-[#D3B879] sm:text-xs sm:tracking-[0.3em]">
            SİYASET CİDDİ, BİZ DEĞİLİZ.
          </p>

          <h1 className="mt-4 text-2xl font-black leading-tight sm:mt-5 sm:text-3xl">
            Cumhuriyete katıl.
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#A8ADA8]">
            Bir hesap oluştur, karakterini seç ve gündeme dahil ol.
            Burada herkesin söyleyecek bir sözü var.
          </p>

          <div className="mt-6 space-y-5 sm:mt-8">
            <div>
              <label className="mb-2 block text-sm font-semibold text-[#D8D8D0]">
                Kullanıcı adın
              </label>
              <input
                required
                minLength={3}
                maxLength={20}
                autoComplete="username"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Örneğin: gizli_vatandas"
                className="min-h-12 w-full rounded-xl border border-white/10 bg-[#101820] px-4 py-3 text-base text-[#F0EDE5] outline-none transition placeholder:text-sm placeholder:text-[#A8ADA8]/50 focus:border-[#B99A58] sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#D8D8D0]">
                E-posta adresin
              </label>
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@mail.com"
                className="min-h-12 w-full rounded-xl border border-white/10 bg-[#101820] px-4 py-3 text-base text-[#F0EDE5] outline-none transition placeholder:text-sm placeholder:text-[#A8ADA8]/50 focus:border-[#B99A58] sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#D8D8D0]">
                Profil avatarını seç
              </label>

              <p className="mb-4 text-xs leading-5 text-[#A8ADA8]">
                Sana en uygun karakteri seç. Profilinde bu avatar görünecek.
              </p>

              <div className="grid grid-cols-4 gap-2.5 min-[420px]:grid-cols-5 sm:gap-3">
                {avatars.map((avatar) => {
                  const isSelected = selectedAvatar === avatar;

                  return (
                    <button
                      key={avatar}
                      type="button"
                      onClick={() => setSelectedAvatar(avatar)}
                      aria-label={`Avatar seç: ${avatar.split("/").pop()}`}
                      aria-pressed={isSelected}
                      className={`relative aspect-square min-w-0 overflow-hidden rounded-xl border-2 transition sm:rounded-2xl ${
                        isSelected
                          ? "border-[#D3B879] ring-2 ring-[#B99A58]/40"
                          : "border-white/10 hover:border-[#B99A58]/60"
                      }`}
                    >
                      <img
                        src={avatar}
                        alt="Profil avatarı"
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />

                      {isSelected && (
                        <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#D3B879] text-xs font-black text-[#142B24] sm:h-6 sm:w-6 sm:text-sm">
                          ✓
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedAvatar && (
                <p className="mt-3 text-sm text-[#D3B879]">
                  Avatarın seçildi. Güzel tercih!
                </p>
              )}
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#D8D8D0]">
                Şifren
              </label>
              <input
                required
                type="password"
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="En az 8 karakter"
                className="min-h-12 w-full rounded-xl border border-white/10 bg-[#101820] px-4 py-3 text-base text-[#F0EDE5] outline-none transition placeholder:text-sm placeholder:text-[#A8ADA8]/50 focus:border-[#B99A58] sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-[#D8D8D0]">
                Şifreni tekrar gir
              </label>
              <input
                required
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Şifreni tekrar yaz"
                className="min-h-12 w-full rounded-xl border border-white/10 bg-[#101820] px-4 py-3 text-base text-[#F0EDE5] outline-none transition placeholder:text-sm placeholder:text-[#A8ADA8]/50 focus:border-[#B99A58] sm:text-sm"
              />
            </div>
          </div>

          {message && (
            <p className="mt-5 break-words rounded-xl border border-[#B99A58]/25 bg-[#142B24] p-3 text-sm leading-6 text-[#D3B879]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-6 min-h-12 w-full rounded-xl border border-[#D3B879]/40 bg-[#B99A58] px-4 py-4 text-sm font-bold text-[#142B24] transition hover:bg-[#D3B879] disabled:cursor-not-allowed disabled:opacity-50 sm:mt-7"
          >
            {loading ? "Hesabın oluşturuluyor..." : "VEKİLX'e Katıl"}
          </button>

          <div className="mt-6 border-t border-white/10 pt-5 text-center text-sm leading-6 text-[#A8ADA8] sm:mt-7 sm:pt-6">
            Zaten hesabın var mı?{" "}
            <a
              href="/login"
              className="font-bold text-[#D3B879] transition hover:text-[#F0EDE5]"
            >
              Giriş yap
            </a>
          </div>
        </form>

        <p className="mt-6 text-center text-xs text-[#A8ADA8]/70 sm:mt-7">
          VEKİLX © 2026 · Siyaset ciddi, biz değiliz.
        </p>
      </div>
    </main>
  );
}
