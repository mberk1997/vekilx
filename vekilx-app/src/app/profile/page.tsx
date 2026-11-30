"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const avatars = [
  ...Array.from({ length: 10 }, (_, i) => `/avatars/man_${String(i + 1).padStart(2, "0")}.jpg`),
  ...Array.from({ length: 10 }, (_, i) => `/avatars/woman_${String(i + 1).padStart(2, "0")}.jpg`),
];

type PrivateProfile = {
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  phone_number: string | null;
};

function calculateAge(dateString: string) {
  if (!dateString) return null;
  const birthDate = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDifference = today.getMonth() - birthDate.getMonth();
  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age;
}

export default function ProfilePage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [userId, setUserId] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showRealName, setShowRealName] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const age = useMemo(() => calculateAge(birthDate), [birthDate]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError || !authData.user) {
        router.replace("/login");
        return;
      }

      const user = authData.user;
      if (!active) return;

      setUserId(user.id);
      setEmail(user.email || "");

      const [profileResult, privateResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("nickname, avatar_url, show_real_name")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("profile_private")
          .select("first_name, last_name, birth_date, phone_number")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (!active) return;

      if (profileResult.error) {
        console.error("VEKİLX profil bilgileri okunamadı:", profileResult.error.message);
        setMessageType("error");
        setMessage("Profil bilgileri yüklenemedi: " + profileResult.error.message);
      } else if (profileResult.data) {
        setNickname(profileResult.data.nickname || "Vatandaş");
        setSelectedAvatar(profileResult.data.avatar_url || "");
        setShowRealName(profileResult.data.show_real_name || false);
      }

      if (privateResult.error) {
        console.error("VEKİLX özel profil bilgileri okunamadı:", privateResult.error.message);
        setMessageType("error");
        setMessage("Kişisel bilgiler yüklenemedi: " + privateResult.error.message);
      } else if (privateResult.data) {
        const privateData = privateResult.data as PrivateProfile;
        setFirstName(privateData.first_name || "");
        setLastName(privateData.last_name || "");
        setBirthDate(privateData.birth_date || "");
        setPhoneNumber(privateData.phone_number || "");
      }

      setLoading(false);
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router, supabase]);

  function showFeedback(text: string, type: "success" | "error") {
    setMessage(text);
    setMessageType(type);
  }

  async function saveAvatar() {
    if (!userId || !selectedAvatar) {
      showFeedback("Önce bir avatar seçmelisin.", "error");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase
      .from("profiles")
      .update({ avatar_url: selectedAvatar })
      .eq("id", userId)
      .select("id, avatar_url")
      .maybeSingle();

    if (error || !data || data.avatar_url !== selectedAvatar) {
      showFeedback(
        "Avatar kaydedilemedi: " +
          (error?.message || "Profil kaydı güncellenemedi. Lütfen tekrar dene."),
        "error"
      );
      setSaving(false);
      return;
    }

    showFeedback("Avatarın başarıyla kaydedildi!", "success");
    setSaving(false);
  }

  async function savePersonalInfo() {
    if (!userId) {
      showFeedback("Oturum bilgisi bulunamadı. Lütfen yeniden giriş yap.", "error");
      return;
    }

    const normalizedPhone = phoneNumber.trim();
    const phoneDigits = normalizedPhone.replace(/\D/g, "");

    if (!normalizedPhone) {
      showFeedback("Telefon numarası zorunludur. Lütfen telefon numaranı gir.", "error");
      return;
    }

    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      showFeedback("Telefon numaranı ülke koduyla birlikte kontrol et. 7–15 rakam içermeli.", "error");
      return;
    }

    if (birthDate) {
      const enteredDate = new Date(`${birthDate}T00:00:00`);
      if (Number.isNaN(enteredDate.getTime()) || enteredDate > new Date()) {
        showFeedback("Geçerli bir doğum tarihi girmelisin.", "error");
        return;
      }
      const calculatedAge = calculateAge(birthDate);
      if (calculatedAge === null || calculatedAge > 120) {
        showFeedback("Doğum tarihini kontrol eder misin?", "error");
        return;
      }
    }

    setSaving(true);
    setMessage("");

    const { error: privateError } = await supabase
      .from("profile_private")
      .upsert(
        {
          user_id: userId,
          first_name: firstName.trim() || null,
          last_name: lastName.trim() || null,
          birth_date: birthDate || null,
          phone_number: normalizedPhone,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

    if (privateError) {
      showFeedback(
        "Kişisel bilgiler kaydedilemedi: " +
          [
            privateError.message,
            privateError.code ? `Kod: ${privateError.code}` : "",
            privateError.details ? `Detay: ${privateError.details}` : "",
            privateError.hint ? `İpucu: ${privateError.hint}` : "",
          ]
            .filter(Boolean)
            .join(" | "),
        "error"
      );
      setSaving(false);
      return;
    }

    const publicDisplayName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const { data: updatedProfile, error: profileError } = await supabase
      .from("profiles")
      .update({
        show_real_name: showRealName,
        public_display_name: showRealName ? publicDisplayName || null : null,
      })
      .eq("id", userId)
      .select("id")
      .maybeSingle();

    if (profileError || !updatedProfile) {
      showFeedback(
        "Görünürlük tercihi kaydedilemedi: " +
          (profileError?.message || "Profil kaydı güncellenemedi."),
        "error"
      );
      setSaving(false);
      return;
    }

    showFeedback("Kişisel bilgilerin ve gizlilik tercihin kaydedildi.", "success");
    setSaving(false);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#101820] px-4 text-center text-[#D3B879]">
        Profilin yükleniyor...
      </main>
    );
  }

  const inputClassName =
    "mt-2 min-h-12 w-full min-w-0 rounded-xl border border-white/10 bg-[#101820] px-4 py-3 text-base text-[#F0EDE5] outline-none transition placeholder:text-[#A8ADA8]/50 focus:border-[#B99A58] sm:text-sm";

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#101820] px-3 py-4 pb-8 text-[#F0EDE5] sm:px-5 sm:py-10">
      <div className="mx-auto w-full max-w-3xl">
        <button
          onClick={() => router.push("/")}
          className="mb-5 inline-flex min-h-11 touch-manipulation items-center rounded-lg pr-3 text-sm font-semibold text-[#D3B879] hover:text-[#F0EDE5] sm:mb-8"
        >
          ← Ana sayfaya dön
        </button>

        <section className="min-w-0 overflow-hidden rounded-2xl border border-[#B99A58]/25 bg-[#17231F] p-3 shadow-xl sm:rounded-3xl sm:p-8 md:p-9">
          <p className="text-[11px] font-bold tracking-[0.22em] text-[#D3B879] sm:text-xs">
            VATANDAŞ PROFİLİ VE HESAP MERKEZİ
          </p>
          <h1 className="mt-3 text-2xl font-black sm:mt-4 sm:text-3xl">
            Profilim
          </h1>
          <p className="mt-2 break-all text-sm text-[#A8ADA8]">@{nickname || "Vatandaş"}</p>

          <div className="mt-6 min-w-0 rounded-2xl border border-white/5 bg-[#101820]/60 p-3 sm:mt-7 sm:p-5">
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-[#B99A58] bg-[#142B24] sm:h-28 sm:w-28">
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
              <div className="min-w-0 text-center sm:text-left">
                <h2 className="text-lg font-bold">Profil avatarın</h2>
                <p className="mt-1 text-sm leading-6 text-[#A8ADA8]">
                  VEKİLX'te seni temsil edecek avatarı seç. İstediğin zaman değiştirebilirsin.
                </p>
              </div>
            </div>

            <h3 className="mb-3 mt-6 text-sm font-bold">Avatar koleksiyonu</h3>
            <div className="grid grid-cols-3 gap-2 min-[380px]:grid-cols-4 sm:grid-cols-5 sm:gap-3">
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
                    className={`relative aspect-square min-w-0 touch-manipulation overflow-hidden rounded-xl border-2 transition sm:rounded-2xl ${
                      isSelected
                        ? "border-[#D3B879] ring-2 ring-[#B99A58]/40"
                        : "border-white/10 hover:border-[#B99A58]/60"
                    }`}
                  >
                    <img
                      src={avatar}
                      alt="Avatar seçeneği"
                      loading="lazy"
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

            <button
              onClick={saveAvatar}
              disabled={saving || !selectedAvatar}
              className="mt-5 min-h-12 w-full touch-manipulation rounded-xl bg-[#B99A58] px-4 py-3 text-sm font-bold text-[#142B24] transition hover:bg-[#D3B879] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Kaydediliyor..." : "Avatarımı Kaydet"}
            </button>
          </div>

          <div className="mt-6 min-w-0 rounded-2xl border border-white/5 bg-[#101820]/60 p-3 sm:mt-7 sm:p-6">
            <div>
              <p className="text-[11px] font-bold tracking-[0.18em] text-[#D3B879]">KİŞİSEL BİLGİLER</p>
              <h2 className="mt-2 text-xl font-bold">Hesap bilgilerin</h2>
              <p className="mt-2 text-xs leading-5 text-[#A8ADA8]">
                Bu bölümdeki bilgiler gizlidir. Adını ve soyadını paylaşmayı ayrıca seçebilirsin.
              </p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block min-w-0 text-sm font-semibold">
                Ad <span className="font-normal text-[#A8ADA8]">(isteğe bağlı)</span>
                <input
                  type="text"
                  autoComplete="given-name"
                  maxLength={80}
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                  placeholder="Adın"
                  className={inputClassName}
                />
              </label>

              <label className="block min-w-0 text-sm font-semibold">
                Soyad <span className="font-normal text-[#A8ADA8]">(isteğe bağlı)</span>
                <input
                  type="text"
                  autoComplete="family-name"
                  maxLength={80}
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                  placeholder="Soyadın"
                  className={inputClassName}
                />
              </label>

              <label className="block min-w-0 text-sm font-semibold">
                Doğum tarihi
                <input
                  type="date"
                  autoComplete="bday"
                  max={new Date().toISOString().slice(0, 10)}
                  value={birthDate}
                  onChange={(event) => setBirthDate(event.target.value)}
                  className={inputClassName}
                />
                <span className="mt-2 block text-xs font-normal text-[#A8ADA8]">
                  Doğum tarihin diğer vatandaşlara gösterilmez.
                </span>
              </label>

              <div className="min-w-0">
                <span className="text-sm font-semibold">Yaş</span>
                <div className="mt-2 flex min-h-12 items-center rounded-xl border border-white/10 bg-[#17231F] px-4 py-3 text-sm text-[#D3B879]">
                  {age === null ? "Doğum tarihi girildiğinde hesaplanır" : `${age} yaş`}
                </div>
                <span className="mt-2 block text-xs text-[#A8ADA8]">Otomatik hesaplanır.</span>
              </div>

              <label className="block min-w-0 text-sm font-semibold sm:col-span-2">
                Telefon numarası <span className="font-normal text-[#D3B879]">(zorunlu)</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  maxLength={30}
                  required
                  value={phoneNumber}
                  onChange={(event) => setPhoneNumber(event.target.value)}
                  placeholder="Telefon numaran"
                  className={inputClassName}
                />
                <span className="mt-2 block text-xs font-normal text-[#A8ADA8]">
                  Telefon numaran zorunludur; yalnızca hesabında saklanır, diğer vatandaşlara gösterilmez. İleride SMS doğrulaması ve hesap güvenliği için kullanılacaktır.
                </span>
              </label>
            </div>

            <div className="mt-6 rounded-xl border border-[#B99A58]/20 bg-[#142B24]/60 p-4">
              <label className="flex min-h-11 cursor-pointer touch-manipulation items-center justify-between gap-4">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">Adım ve soyadım profilimde görünsün</span>
                  <span className="mt-1 block text-xs leading-5 text-[#A8ADA8]">
                    Açarsan adın ve soyadın diğer vatandaşlara gösterilebilir. Kapalıyken gizli kalır.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={showRealName}
                  onChange={(event) => setShowRealName(event.target.checked)}
                  className="h-5 w-5 shrink-0 accent-[#B99A58]"
                />
              </label>
              {showRealName && !firstName.trim() && !lastName.trim() && (
                <p className="mt-3 text-xs text-amber-300">
                  Görünür adın olması için önce adını veya soyadını girmelisin.
                </p>
              )}
            </div>

            <button
              onClick={savePersonalInfo}
              disabled={saving}
              className="mt-5 min-h-12 w-full touch-manipulation rounded-xl bg-[#B99A58] px-4 py-3 text-sm font-bold text-[#142B24] transition hover:bg-[#D3B879] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Kaydediliyor..." : "Kişisel Bilgilerimi Kaydet"}
            </button>
          </div>

          <div className="mt-6 min-w-0 rounded-2xl border border-white/5 bg-[#101820]/60 p-3 sm:p-6">
            <p className="text-[11px] font-bold tracking-[0.18em] text-[#D3B879]">HESAP GÜVENLİĞİ</p>
            <h2 className="mt-2 text-xl font-bold">E-posta adresin</h2>
            <p className="mt-2 text-xs leading-5 text-[#A8ADA8]">
              Hesabında kayıtlı e-posta adresi. E-posta değiştirme ve yeni adrese doğrulama gönderme adımını ayrıca ekleyeceğiz.
            </p>
            <div className="mt-4 rounded-xl border border-white/10 bg-[#17231F] px-4 py-3">
              <p className="break-all text-sm text-[#F0EDE5]">{email || "E-posta bilgisi alınamadı"}</p>
            </div>
            <p className="mt-3 text-xs text-[#A8ADA8]">
              Kullanıcı adın (@{nickname || "Vatandaş"}) gerçek adından bağımsızdır ve değişmeden kalır.
            </p>
          </div>

          {message && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${
                messageType === "success"
                  ? "border-[#B99A58]/25 bg-[#142B24] text-[#D3B879]"
                  : "border-red-500/30 bg-red-950/30 text-red-200"
              }`}
            >
              {message}
            </div>
          )}
        </section>

        <p className="mx-auto mt-5 max-w-2xl px-2 text-center text-[11px] leading-5 text-[#A8ADA8]/70">
          VEKİLX kişisel bilgilerini korumaya önem verir. Yalnızca paylaşmayı seçtiğin bilgiler profilinde gösterilir.
        </p>
      </div>
    </main>
  );
}
