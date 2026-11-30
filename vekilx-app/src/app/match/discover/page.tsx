"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type MatchCandidate = {
  candidate_id: string;
  anonymous_code: string;
  compatibility: number;
};

export default function MatchDiscoverPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [candidates, setCandidates] = useState<MatchCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyCandidate, setBusyCandidate] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadCandidates = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const { data: sessionData, error: sessionError } =
      await supabase.auth.getSession();

    if (sessionError || !sessionData.session?.user) {
      router.replace("/login");
      return;
    }

    const { data, error } = await supabase.rpc("vekilx_discover_matches");

    if (error) {
      setErrorMessage(
        "Adaylar şu anda yüklenemedi. Biraz sonra tekrar deneyebilirsin."
      );
      setCandidates([]);
      setLoading(false);
      return;
    }

    const validCandidates = ((data ?? []) as MatchCandidate[]).filter(
      (candidate) =>
        candidate?.candidate_id &&
        candidate?.anonymous_code &&
        Number(candidate?.compatibility) >= 80
    );

    setCandidates(validCandidates);
    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    void loadCandidates();
  }, [loadCandidates]);

  async function sendMatchRequest(candidate: MatchCandidate) {
    setBusyCandidate(candidate.candidate_id);
    setNotice("");
    setErrorMessage("");

    const { error } = await supabase.rpc("vekilx_accept_match", {
      p_candidate_id: candidate.candidate_id,
    });

    if (error) {
      setErrorMessage(
        "Match isteği gönderilemedi. Aday artık uygun olmayabilir; listeyi yenileyip tekrar deneyebilirsin."
      );
      setBusyCandidate(null);
      return;
    }

    setCandidates((current) =>
      current.filter((item) => item.candidate_id !== candidate.candidate_id)
    );
    setNotice(`${candidate.anonymous_code} için Match isteğin gönderildi.`);
    setBusyCandidate(null);
  }

  async function skipCandidate(candidate: MatchCandidate) {
    setBusyCandidate(candidate.candidate_id);
    setNotice("");
    setErrorMessage("");

    const { error } = await supabase.rpc("vekilx_skip_match", {
      p_candidate_id: candidate.candidate_id,
    });

    if (error) {
      setErrorMessage(
        "Bu aday şu anda pas geçilemedi. Listeyi yenileyip tekrar deneyebilirsin."
      );
      setBusyCandidate(null);
      return;
    }

    setCandidates((current) =>
      current.filter((item) => item.candidate_id !== candidate.candidate_id)
    );
    setBusyCandidate(null);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-[0.25em] text-violet-400">
              VEKİLX MATCH
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Sana uygun kişiler
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Görünüşe değil, cevaplarınızdaki uyuma göre tanış.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/match")}
            className="shrink-0 rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-violet-400 hover:text-white"
          >
            Ankete dön
          </button>
        </div>

        <div className="mb-6 rounded-2xl border border-violet-500/20 bg-violet-500/10 p-4 text-sm leading-6 text-violet-100">
          Yalnızca %80 ve üzeri uyuma sahip adaylar gösterilir. Gerçek ad,
          fotoğraf ve iletişim bilgileri bu aşamada paylaşılmaz.
        </div>

        {notice && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            {notice}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-300">
            Sana uygun adaylar aranıyor...
          </div>
        ) : candidates.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 px-6 py-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-2xl">
              ✦
            </div>
            <h2 className="text-xl font-semibold">
              Şu an senin için güncel bir Match yok.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              Yeni ve uygun bir aday olduğunda burada görüntülenecek. Daha sonra
              tekrar kontrol edebilirsin.
            </p>
            <button
              type="button"
              onClick={() => void loadCandidates()}
              className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
            >
              Yeniden kontrol et
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {candidates.map((candidate) => {
              const isBusy = busyCandidate === candidate.candidate_id;

              return (
                <article
                  key={candidate.candidate_id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-xl shadow-black/10 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
                        Anonim profil
                      </p>
                      <h2 className="mt-1 text-2xl font-bold">
                        {candidate.anonymous_code}
                      </h2>
                    </div>
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-right">
                      <p className="text-xs text-emerald-300">Cevap uyumu</p>
                      <p className="text-3xl font-bold tabular-nums text-emerald-200">
                        %{candidate.compatibility}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-400 transition-all"
                      style={{ width: `${candidate.compatibility}%` }}
                    />
                  </div>

                  <p className="mt-4 text-sm leading-6 text-slate-400">
                    Bu aday, karşılıklı cinsiyet tercihleri ve anket cevaplarına
                    göre belirlenen uyum eşiğini karşılıyor.
                  </p>

                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={busyCandidate !== null}
                      onClick={() => void sendMatchRequest(candidate)}
                      className="rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isBusy ? "Gönderiliyor..." : "Match isteği gönder"}
                    </button>
                    <button
                      type="button"
                      disabled={busyCandidate !== null}
                      onClick={() => void skipCandidate(candidate)}
                      className="rounded-xl border border-slate-700 px-4 py-3 font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Pas geç
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
