import { useEffect, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  TRIBUTO_APP_SLUG,
  TRIBUTO_LOGIN_URL,
  TRIBUTO_PORTAL_URL,
  TRIBUTO_PRICING_URL,
  type TributoAuthSession,
  cleanUrlToken,
  clearStoredSession,
  extractTokenFromSearch,
  getStoredSession,
  isLocalDevelopmentHost,
  parseTokenPayload,
  saveSession,
  verifyTributoToken,
} from "@/lib/tributo-auth";

export function TributoAuthGuardian({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<TributoAuthSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [manualToken, setManualToken] = useState("");
  const [verifyingManual, setVerifyingManual] = useState(false);

  useEffect(() => {
    let active = true;

    async function init() {
      const urlToken = extractTokenFromSearch();
      if (urlToken) {
        const claims = parseTokenPayload(urlToken);
        const scopeOk = !claims?.scope || claims.scope === TRIBUTO_APP_SLUG;
        const formatOk =
          Boolean(claims) &&
          claims?.iss === "tributoapp" &&
          typeof claims?.exp === "number" &&
          claims.exp > Date.now() &&
          scopeOk;

        if (formatOk && claims) {
          if (active) {
            setSession({
              valid: true,
              user: {
                userId: claims.userId,
                email: claims.email,
                plan: claims.plan,
                tier: claims.tier,
              },
              authenticatedAt: new Date().toISOString(),
              token: urlToken,
            });
            setIsLoading(false);
            setError(null);
          }

          verifyTributoToken(urlToken)
            .then((res) => {
              if (!active) return;
              if (res.success && res.session) {
                const saved = saveSession(res.session.user, urlToken);
                setSession(saved);
                cleanUrlToken();
              } else {
                clearStoredSession();
                setSession(null);
                setError(res.error || "Suscripción de Bitácora Institucional inactiva o enlace inválido.");
                cleanUrlToken();
              }
            })
            .catch(() => {});
          return;
        }

        if (active) {
          cleanUrlToken();
          setError("El enlace de acceso expiró o corresponde a otra aplicación.");
          setIsLoading(false);
        }
        return;
      }

      const stored = getStoredSession();
      if (stored?.valid) {
        if (active) {
          setSession(stored);
          setIsLoading(false);
        }
        return;
      }

      if (isLocalDevelopmentHost()) {
        if (active) {
          setSession({
            valid: true,
            isLocalDev: true,
            user: { email: "local@tributoapp.me", plan: "dev" },
            authenticatedAt: new Date().toISOString(),
          });
          setIsLoading(false);
        }
        return;
      }

      if (active) setIsLoading(false);
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    setVerifyingManual(true);
    setError(null);
    const res = await verifyTributoToken(manualToken.trim());
    if (res.success && res.session) {
      setSession(saveSession(res.session.user, manualToken.trim()));
      setManualToken("");
      setShowManual(false);
    } else {
      setError(res.error || "Token inválido o sin suscripción activa.");
    }
    setVerifyingManual(false);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#06211a] p-4 text-slate-100">
        <div className="w-full max-w-md rounded-2xl border border-emerald-900/60 bg-slate-950/85 p-8 text-center shadow-2xl">
          <Loader2 className="mx-auto mb-4 size-9 animate-spin text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Verificando suscripción Bitácora</h2>
          <p className="mt-1 text-xs text-slate-400">
            Validando acceso seguro con tu cuenta de TributoApp S.A.S....
          </p>
        </div>
      </div>
    );
  }

  if (!session?.valid) {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#06211a] text-slate-100">
        <header className="border-b border-emerald-900/50 bg-slate-950/70 px-6 py-4">
          <div className="mx-auto flex max-w-5xl items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="font-bold text-white">TributoApp</span>
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                Bitácora Institucional · Word APA 7
              </span>
            </div>
            <a
              href="https://www.tributoapp.me/soluciones/bitacora-auditoria"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline"
            >
              <span>Ver planes y precios</span>
              <ExternalLink className="size-3" />
            </a>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
            <div className="bg-gradient-to-r from-[#06211a] via-[#064e3b] to-[#047857] p-7 text-white">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-200">
                <Lock className="size-3.5" />
                <span>Acceso Privado · Suscripción Bitácora Institucional</span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight">
                Bitácora de Auditoría &amp; Control Institucional
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-emerald-100/90">
                Ingresa desde tu cuenta de <strong className="text-white">TributoApp</strong> con suscripción activa de Bitácora o Suite Total para gestionar expedientes y generar informes Word APA 7.
              </p>
            </div>

            <div className="space-y-5 p-7">
              {error && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  href={TRIBUTO_LOGIN_URL}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-800"
                >
                  <span>Entrar con mi Cuenta TributoApp</span>
                  <ArrowRight className="size-4" />
                </a>
                <a
                  href={TRIBUTO_PRICING_URL}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-100"
                >
                  <span>Ver Planes y Precios</span>
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              <div className="border-t border-slate-100 pt-3 text-center">
                {!showManual ? (
                  <button
                    type="button"
                    onClick={() => setShowManual(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-emerald-700"
                  >
                    <KeyRound className="size-3.5" />
                    <span>Ingresar token de acceso manualmente</span>
                  </button>
                ) : (
                  <form onSubmit={handleManualVerify} className="flex gap-2">
                    <input
                      type="text"
                      value={manualToken}
                      onChange={(e) => setManualToken(e.target.value)}
                      placeholder="Pega tu token firmado de TributoApp..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                    <button
                      type="submit"
                      disabled={verifyingManual}
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                    >
                      {verifyingManual ? "..." : "Validar"}
                    </button>
                  </form>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 bg-slate-50 px-6 py-3 text-[11px] text-slate-500">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              <span>Ecosistema Oficial TributoApp S.A.S. · Colombia</span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      {!session.isLocalDev && session.user?.email && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/20 bg-[#06211a] px-4 py-1.5 text-[11px] text-emerald-100 print:hidden">
          <div className="flex items-center gap-2">
            <UserCheck className="size-3.5 text-emerald-400" />
            <span className="font-semibold text-white">{session.user.email}</span>
            <span className="rounded bg-emerald-600/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200 uppercase">
              {session.user.tier || session.user.plan || "Activa"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a href={TRIBUTO_PORTAL_URL} className="text-emerald-300 hover:underline">
              Volver a TributoApp
            </a>
            <button
              type="button"
              onClick={() => {
                clearStoredSession();
                setSession(null);
              }}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-rose-300"
            >
              <LogOut className="size-3" />
              <span>Salir</span>
            </button>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
